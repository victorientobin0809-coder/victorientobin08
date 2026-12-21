/* Rest'eco — Algorithme de correspondance
 * - normalisation du texte (accents, majuscules, ponctuation)
 * - recherche / autocomplétion avec synonymes
 * - score d'une recette selon le frigo
 * - filtres, tri et suggestions quand il n'y a aucun résultat
 */
(function (root) {
  'use strict';

  var WEIGHT_MAIN = 3;
  var WEIGHT_OPTIONAL = 1;
  var MAX_MISSING_MAIN = 2;

  function normalize(str) {
    return String(str || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  // ---------- Index de recherche ----------
  var termIndex = null; // [{ term, id, label }]
  var exactMap = null;  // terme normalisé -> id

  function buildIndex(ingredients) {
    termIndex = [];
    exactMap = {};
    ingredients.forEach(function (ing) {
      var terms = [ing.name].concat(ing.syn);
      terms.forEach(function (t, i) {
        var n = normalize(t);
        if (!n) return;
        termIndex.push({ term: n, id: ing.id, label: i === 0 ? null : t });
        if (!exactMap[n]) exactMap[n] = ing.id;
        // pluriel simple : « tomates » -> « tomate »
        if (n.length > 3 && n.slice(-1) === 's' && !exactMap[n.slice(0, -1)]) exactMap[n.slice(0, -1)] = ing.id;
        if (!exactMap[n + 's']) exactMap[n + 's'] = ing.id;
      });
    });
  }

  function ensureIndex() {
    if (!termIndex) buildIndex(root.RestecoIngredients.list);
  }

  /** Retrouve l'id d'un ingrédient à partir d'un texte libre (ou null). */
  function resolve(text) {
    ensureIndex();
    var n = normalize(text);
    return exactMap[n] || null;
  }

  /** Autocomplétion : renvoie [{ ingredient, via }] triés par pertinence. */
  function search(query, limit) {
    ensureIndex();
    var q = normalize(query);
    if (!q) return [];
    var best = {}; // id -> { rank, via }
    termIndex.forEach(function (entry) {
      var rank = -1;
      if (entry.term === q) rank = 0;
      else if (entry.term.indexOf(q) === 0) rank = 1;
      else if ((' ' + entry.term).indexOf(' ' + q) !== -1) rank = 2;
      else if (q.length >= 3 && entry.term.indexOf(q) !== -1) rank = 3;
      if (rank === -1) return;
      if (entry.label) rank += 0.5; // le nom principal passe avant les synonymes
      var cur = best[entry.id];
      if (!cur || rank < cur.rank) best[entry.id] = { rank: rank, via: entry.label };
    });
    var byId = root.RestecoIngredients.byId;
    return Object.keys(best)
      .map(function (id) { return { ingredient: byId[id], via: best[id].via, rank: best[id].rank }; })
      .sort(function (a, b) { return a.rank - b.rank || a.ingredient.name.localeCompare(b.ingredient.name, 'fr'); })
      .slice(0, limit || 8);
  }

  // ---------- Analyse d'une recette ----------
  /**
   * @param recipe  recette normalisée
   * @param fridge  Set des ids présents dans le frigo
   * @param basics  Set des ids « basiques toujours dispo »
   */
  function analyze(recipe, fridge, basics) {
    var total = 0, got = 0;
    var have = [], missingMain = [], missingOptional = [], fromFridge = [];
    recipe.ingredients.forEach(function (line) {
      var w = line.optional ? WEIGHT_OPTIONAL : WEIGHT_MAIN;
      total += w;
      var inFridge = fridge.has(line.id);
      var owned = inFridge || basics.has(line.id);
      if (owned) {
        got += w;
        have.push(line.id);
        if (inFridge && !basics.has(line.id)) fromFridge.push(line.id);
      } else if (line.optional) {
        missingOptional.push(line.id);
      } else {
        missingMain.push(line.id);
      }
    });
    return {
      score: total ? got / total : 0,
      have: have,
      missingMain: missingMain,
      missingOptional: missingOptional,
      fromFridge: fromFridge
    };
  }

  // ---------- Filtres ----------
  function defaultFilters() {
    return {
      diets: [],
      time: 'any',          // 'any' | 15 | 30 | 60
      difficulty: [],       // [] = toutes ; sinon [1,2,3]
      originality: 1,       // originalité minimale
      persons: 2,
      equipment: ['plaques', 'four', 'micro_ondes', 'sans_cuisson']
    };
  }

  function passesFilters(recipe, f) {
    if (!f) return true;
    var i;
    for (i = 0; i < (f.diets || []).length; i++) {
      if (recipe.diets.indexOf(f.diets[i]) === -1) return false;
    }
    if (f.time !== 'any' && f.time != null && recipe.totalTime > Number(f.time)) return false;
    if (f.difficulty && f.difficulty.length && f.difficulty.indexOf(recipe.difficulty) === -1) return false;
    if ((f.originality || 1) > recipe.originality) return false;
    // Équipement : une recette sans cuisson est toujours faisable ;
    // les autres demandent que tout leur équipement soit coché.
    var eq = f.equipment || [];
    for (i = 0; i < recipe.equipment.length; i++) {
      if (eq.indexOf(recipe.equipment[i]) === -1) return false;
    }
    return true;
  }

  function compare(a, b) {
    return (b.analysis.score - a.analysis.score) ||
      (b.recipe.originality - a.recipe.originality) ||
      (a.analysis.missingMain.length - b.analysis.missingMain.length) ||
      a.recipe.name.localeCompare(b.recipe.name, 'fr');
  }

  /**
   * Renvoie les recettes réalisables (≤ 2 ingrédients principaux manquants),
   * filtrées et triées.
   */
  function match(recipes, fridge, basics, filters) {
    var out = [];
    recipes.forEach(function (r) {
      if (!passesFilters(r, filters)) return;
      var a = analyze(r, fridge, basics);
      if (a.missingMain.length > MAX_MISSING_MAIN) return;
      out.push({ recipe: r, analysis: a });
    });
    return out.sort(compare);
  }

  // ---------- Suggestions quand il n'y a rien ----------
  var FILTER_RELAX = [
    { key: 'diets', label: 'tes régimes alimentaires', reset: function (f) { f.diets = []; } },
    { key: 'time', label: 'le temps de préparation', reset: function (f) { f.time = 'any'; } },
    { key: 'difficulty', label: 'la difficulté', reset: function (f) { f.difficulty = []; } },
    { key: 'originality', label: 'le niveau d\'originalité', reset: function (f) { f.originality = 1; } },
    { key: 'equipment', label: 'l\'équipement', reset: function (f) { f.equipment = defaultFilters().equipment; } }
  ];

  function isFilterActive(key, f) {
    var d = defaultFilters();
    if (key === 'diets' || key === 'difficulty') return (f[key] || []).length > 0;
    if (key === 'equipment') return (f.equipment || []).length < d.equipment.length;
    return String(f[key]) !== String(d[key]);
  }

  function suggest(recipes, fridge, basics, filters) {
    var result = { relax: [], ingredients: [] };
    // 1. quel filtre assouplir ?
    FILTER_RELAX.forEach(function (fr) {
      if (!isFilterActive(fr.key, filters)) return;
      var copy = JSON.parse(JSON.stringify(filters));
      fr.reset(copy);
      var n = match(recipes, fridge, basics, copy).length;
      if (n > 0) result.relax.push({ key: fr.key, label: fr.label, count: n });
    });
    result.relax.sort(function (a, b) { return b.count - a.count; });
    if (!result.relax.length && FILTER_RELAX.some(function (fr) { return isFilterActive(fr.key, filters); })) {
      var all = defaultFilters(); all.persons = filters.persons;
      var nAll = match(recipes, fridge, basics, all).length;
      if (nAll > 0) result.relax.push({ key: 'all', label: 'tous tes filtres', count: nAll });
    }

    // 2. quel ingrédient débloquerait le plus de recettes ?
    var candidates = {};
    recipes.forEach(function (r) {
      if (!passesFilters(r, filters)) return;
      var a = analyze(r, fridge, basics);
      if (a.missingMain.length === MAX_MISSING_MAIN + 1) {
        a.missingMain.forEach(function (id) { candidates[id] = (candidates[id] || 0) + 1; });
      }
    });
    result.ingredients = Object.keys(candidates)
      .map(function (id) {
        var f2 = new Set(fridge); f2.add(id);
        return { id: id, count: match(recipes, f2, basics, filters).length };
      })
      .filter(function (c) { return c.count > 0; })
      .sort(function (a, b) { return b.count - a.count; })
      .slice(0, 3);
    return result;
  }

  // ---------- Quantités ----------
  var FRACTIONS = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

  function roundNice(x, unit) {
    if (unit === 'g' || unit === 'ml') {
      if (x >= 100) return Math.round(x / 10) * 10;
      if (x >= 20) return Math.round(x / 5) * 5;
      return Math.max(1, Math.round(x));
    }
    return Math.round(x * 4) / 4; // au quart près
  }

  function formatNumber(x) {
    var whole = Math.floor(x);
    var frac = Math.round((x - whole) * 100) / 100;
    if (frac === 0) return String(whole);
    if (FRACTIONS[frac]) return (whole ? whole + ' ' : '') + FRACTIONS[frac];
    return String(x).replace('.', ',');
  }

  var PLURALS = { gousse: 'gousses', tranche: 'tranches', 'poignée': 'poignées', botte: 'bottes', 'pincée': 'pincées' };

  /** Quantité affichable pour n personnes (base 2 personnes). */
  function formatQty(line, persons) {
    if (line.qty == null) return 'selon ton goût';
    var x = roundNice(line.qty * (persons || 2) / 2, line.unit);
    var num = formatNumber(x);
    if (!line.unit) return num;
    var unit = line.unit;
    if (x > 1 && PLURALS[unit]) unit = PLURALS[unit];
    return num + ' ' + unit;
  }

  root.RestecoMatching = {
    WEIGHT_MAIN: WEIGHT_MAIN,
    WEIGHT_OPTIONAL: WEIGHT_OPTIONAL,
    MAX_MISSING_MAIN: MAX_MISSING_MAIN,
    normalize: normalize,
    buildIndex: buildIndex,
    resolve: resolve,
    search: search,
    analyze: analyze,
    defaultFilters: defaultFilters,
    passesFilters: passesFilters,
    isFilterActive: isFilterActive,
    match: match,
    suggest: suggest,
    formatQty: formatQty
  };
})(typeof window !== 'undefined' ? window : globalThis);
