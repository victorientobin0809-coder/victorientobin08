/* Rest'eco — Gamification (fonctions « pures », sans affichage, faciles à tester)
 * XP, niveaux, statistiques du bilan, badges à paliers.
 */
(function (root) {
  'use strict';

  var XP = {
    COOK: 50,          // recette cuisinée
    ORIGINAL: 20,      // bonus si originalité 4 ou 5
    PER_FRIDGE: 10,    // par ingrédient du frigo utilisé (anti-gaspi)
    NEW_ORIGIN: 30,    // première recette d'une nouvelle origine
    CHALLENGE: 100,    // défi de la semaine réussi
    DAILY_CAP: 3       // nombre de « J'ai cuisiné ça ! » par jour qui rapportent de l'XP
  };

  var LEVELS = [
    { name: 'Commis', min: 0, e: '🥄' },
    { name: 'Apprenti', min: 150, e: '🔪' },
    { name: 'Cuisinier', min: 400, e: '🍳' },
    { name: 'Chef de partie', min: 800, e: '🥘' },
    { name: 'Sous-chef', min: 1400, e: '👨‍🍳' },
    { name: 'Chef', min: 2200, e: '🎖️' },
    { name: 'Chef étoilé', min: 3500, e: '⭐' }
  ];

  function dayKey(d) {
    d = d ? new Date(d) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /** Niveau correspondant à un total d'XP. */
  function levelFor(xp) {
    xp = Math.max(0, Number(xp) || 0);
    var i = 0;
    while (i < LEVELS.length - 1 && xp >= LEVELS[i + 1].min) i++;
    var cur = LEVELS[i], next = LEVELS[i + 1] || null;
    return {
      index: i,
      name: cur.name,
      e: cur.e,
      min: cur.min,
      next: next,
      xp: xp,
      toNext: next ? next.min - xp : 0,
      progress: next ? (xp - cur.min) / (next.min - cur.min) : 1
    };
  }

  /** Nombre de plats ayant déjà rapporté de l'XP le jour donné. */
  function xpCooksOnDay(cookLog, day) {
    return cookLog.filter(function (c) { return c.xpEligible && dayKey(c.date) === day; }).length;
  }

  /**
   * XP gagnée pour un plat cuisiné.
   * @param recipe          recette
   * @param fridgeUsed      nombre d'ingrédients du frigo utilisés
   * @param isNewOrigin     première recette de cette origine ?
   * @param cooksToday      plats ayant déjà rapporté de l'XP aujourd'hui
   */
  function cookXP(recipe, fridgeUsed, isNewOrigin, cooksToday) {
    if (cooksToday >= XP.DAILY_CAP) return { total: 0, parts: [], capped: true };
    var parts = [{ label: 'Plat fait maison', xp: XP.COOK }];
    if (recipe.originality >= 4) parts.push({ label: 'Recette audacieuse', xp: XP.ORIGINAL });
    if (fridgeUsed > 0) parts.push({ label: fridgeUsed + ' ingrédient' + (fridgeUsed > 1 ? 's' : '') + ' du frigo sauvé' + (fridgeUsed > 1 ? 's' : ''), xp: XP.PER_FRIDGE * fridgeUsed });
    if (isNewOrigin) parts.push({ label: 'Nouvelle origine : ' + recipe.origin, xp: XP.NEW_ORIGIN });
    return { total: parts.reduce(function (s, p) { return s + p.xp; }, 0), parts: parts, capped: false };
  }

  /** Économie d'un plat par rapport à un menu fast-food. */
  function savedFor(cost, persons, fastFoodPrice) {
    return Math.max(0, (Number(fastFoodPrice) || 0) - (Number(cost) || 0)) * (Number(persons) || 1);
  }

  /** Statistiques du bilan à partir du journal des plats cuisinés. */
  function stats(cookLog, recipesById, fastFoodPrice, today) {
    var origins = {}, days = {}, orig5 = 0, saved = 0;
    cookLog.forEach(function (c) {
      var r = recipesById[c.id];
      if (!r) return;
      origins[r.origin] = true;
      days[dayKey(c.date)] = true;
      if (r.originality === 5) orig5++;
      saved += savedFor(r.costPerPortion, c.persons, fastFoodPrice);
    });
    var dayList = Object.keys(days).sort();
    // meilleure série de jours consécutifs
    var best = 0, run = 0, prev = null;
    dayList.forEach(function (d) {
      var t = new Date(d + 'T12:00:00').getTime();
      run = (prev !== null && Math.round((t - prev) / 864e5) === 1) ? run + 1 : 1;
      best = Math.max(best, run);
      prev = t;
    });
    // série en cours (aujourd'hui ou hier inclus)
    var current = 0;
    var cursor = new Date((today || dayKey()) + 'T12:00:00');
    if (!days[dayKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
    while (days[dayKey(cursor)]) { current++; cursor.setDate(cursor.getDate() - 1); }
    return {
      meals: cookLog.length,
      saved: Math.round(saved * 100) / 100,
      origins: Object.keys(origins),
      originCount: Object.keys(origins).length,
      streak: current,
      bestStreak: best,
      orig5: orig5
    };
  }

  /* ---------- Badges à paliers (bronze, argent, or) ---------- */
  var TIERS = ['bronze', 'argent', 'or'];
  var TIER_LABELS = { bronze: 'Bronze', argent: 'Argent', or: 'Or' };

  var BADGES = [
    { id: 'premier', name: 'Premier plat maison', e: '🍳', metric: 'meals', tiers: [1], unit: 'plat', desc: 'Cuisine ta toute première recette.' },
    { id: 'repas', name: 'Anti-fast-food', e: '🍔', metric: 'meals', tiers: [5, 20, 50], unit: 'repas maison', desc: 'Des repas faits maison plutôt qu\'au fast-food.' },
    { id: 'euros', name: 'Tirelire', e: '💰', metric: 'saved', tiers: [20, 100, 300], unit: '€ économisés', desc: 'L\'argent gardé dans ta poche.' },
    { id: 'origines', name: 'Tour du monde', e: '🌍', metric: 'originCount', tiers: [3, 8, 15], unit: 'origines', desc: 'Des cuisines de pays et régions différents.' },
    { id: 'serie', name: 'En feu', e: '🔥', metric: 'bestStreak', tiers: [3, 7, 14], unit: 'jours d\'affilée', desc: 'Cuisine plusieurs jours de suite.' },
    { id: 'audace', name: 'Audacieux', e: '🎲', metric: 'orig5', tiers: [1, 5, 15], unit: 'recettes d\'originalité 5', desc: 'Ose les recettes les plus inattendues.' },
    { id: 'semaine', name: 'Semaine parfaite', e: '🏆', metric: 'perfectWeeks', tiers: [1, 3, 8], unit: 'semaines parfaites', desc: 'Réussis les 3 défis d\'une même semaine.' }
  ];

  /** Palier atteint pour chaque badge (0 = pas encore). */
  function badgeStatus(st) {
    return BADGES.map(function (b) {
      var value = Number(st[b.metric]) || 0;
      var level = 0;
      b.tiers.forEach(function (t, i) { if (value >= t) level = i + 1; });
      var single = b.tiers.length === 1;
      return {
        badge: b,
        value: value,
        level: level,
        tier: level ? (single ? 'or' : TIERS[level - 1]) : null,
        next: b.tiers[level] || null,
        progress: b.tiers[level] ? Math.min(1, value / b.tiers[level]) : 1
      };
    });
  }

  /** Badges ou paliers nouvellement débloqués par rapport à ceux déjà vus. */
  function newBadges(status, seen) {
    return status.filter(function (s) { return s.level > (seen[s.badge.id] || 0); });
  }

  /* ---------- Défis de la semaine ---------- */
  // Chaque défi : test sur un plat (match) ou calcul sur toute la semaine (value)
  var CHALLENGES = [
    { id: 'cook3', e: '🍽', title: 'Cuisine 3 plats faits maison cette semaine', target: 3, value: function (es) { return es.length; } },
    { id: 'cook5', e: '🏃', title: 'Enchaîne 5 plats faits maison cette semaine', target: 5, value: function (es) { return es.length; } },
    { id: 'orig5', e: '🎲', title: 'Teste une recette d\'originalité 5', target: 1, match: function (e, r) { return r.originality === 5; } },
    { id: 'orig4x2', e: '✨', title: 'Cuisine 2 recettes d\'originalité 4 ou plus', target: 2, match: function (e, r) { return r.originality >= 4; } },
    { id: 'fridge4', e: '🧺', title: 'Utilise au moins 4 ingrédients de ton frigo dans une seule recette', target: 1, match: function (e) { return (e.fromFridge || []).length >= 4; } },
    { id: 'fridge10', e: '♻️', title: 'Sauve 10 ingrédients de ton frigo cette semaine', target: 10, value: function (es) { return es.reduce(function (s, e) { return s + (e.fromFridge || []).length; }, 0); } },
    { id: 'vege', e: '🥕', title: 'Cuisine un plat végétarien', target: 1, match: function (e, r) { return r.diets.indexOf('vegetarien') !== -1; } },
    { id: 'vegan', e: '🌱', title: 'Cuisine un plat vegan', target: 1, match: function (e, r) { return r.diets.indexOf('vegan') !== -1; } },
    { id: 'neworigin', e: '🧭', title: 'Explore une nouvelle origine', target: 1, match: function (e) { return !!e.newOrigin; } },
    { id: 'monde2', e: '🌍', title: 'Cuisine 2 recettes du monde', target: 2, match: function (e, r) { return r.universe === 'monde'; } },
    { id: 'street', e: '🍔', title: 'Remplace un fast-food par une street food maison', target: 1, match: function (e, r) { return r.universe === 'street'; } },
    { id: 'healthy', e: '🥗', title: 'Cuisine une recette healthy et créative', target: 1, match: function (e, r) { return r.universe === 'healthy'; } },
    { id: 'france', e: '🥖', title: 'Revisite un classique français', target: 1, match: function (e, r) { return r.universe === 'france'; } },
    { id: 'quick', e: '⚡', title: 'Cuisine un plat prêt en 20 minutes maximum', target: 1, match: function (e, r) { return r.totalTime <= 20; } },
    { id: 'nocook', e: '🧊', title: 'Prépare une recette sans cuisson', target: 1, match: function (e, r) { return r.equipment.length === 0; } },
    { id: 'oven', e: '♨️', title: 'Allume le four pour une recette', target: 1, match: function (e, r) { return r.equipment.indexOf('four') !== -1; } },
    { id: 'chef', e: '😎', title: 'Relève une recette de niveau moyen ou chef', target: 1, match: function (e, r) { return r.difficulty >= 2; } },
    { id: 'family', e: '👨‍👩‍👧', title: 'Cuisine pour 4 personnes ou plus', target: 1, match: function (e) { return (e.persons || 0) >= 4; } },
    { id: 'origins2', e: '✈️', title: 'Goûte 2 origines différentes', target: 2, value: function (es, byId) { var o = {}; es.forEach(function (e) { o[byId[e.id].origin] = 1; }); return Object.keys(o).length; } },
    { id: 'cheap', e: '🪙', title: 'Cuisine un plat à 1,50 € ou moins par personne', target: 1, match: function (e, r) { return r.costPerPortion <= 1.5; } },
    { id: 'days3', e: '📅', title: 'Cuisine 3 jours différents', target: 3, value: function (es) { var d = {}; es.forEach(function (e) { d[dayKey(e.date)] = 1; }); return Object.keys(d).length; } }
  ];

  /** Lundi de la semaine d'une date (clé « AAAA-MM-JJ »). */
  function weekKey(d) {
    d = d ? new Date(d) : new Date();
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
    var shift = (x.getDay() + 6) % 7; // lundi = 0
    x.setDate(x.getDate() - shift);
    return dayKey(x);
  }

  /** Générateur pseudo-aléatoire stable à partir d'un texte. */
  function seeded(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    var a = h >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Les 3 défis d'une semaine : même tirage pour toute la semaine. */
  function pickChallenges(week) {
    var rnd = seeded('resteco-' + week);
    var ids = CHALLENGES.map(function (c) { return c.id; });
    for (var i = ids.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = ids[i]; ids[i] = ids[j]; ids[j] = t;
    }
    // évite deux défis presque identiques la même semaine
    var out = [], families = { cook3: 'cook', cook5: 'cook', orig5: 'orig', orig4x2: 'orig', vege: 'veg', vegan: 'veg', neworigin: 'ori', origins2: 'ori' };
    ids.forEach(function (id) {
      if (out.length >= 3) return;
      var f = families[id];
      if (f && out.some(function (o) { return families[o] === f; })) return;
      out.push(id);
    });
    return out;
  }

  function challengeById(id) { return CHALLENGES.filter(function (c) { return c.id === id; })[0]; }

  /** Progression d'un défi sur les plats de la semaine (qui ont rapporté de l'XP). */
  function challengeProgress(id, cookLog, week, byId) {
    var c = challengeById(id);
    var es = cookLog.filter(function (e) { return e.xpEligible && weekKey(e.date) === week && byId[e.id]; });
    var value = c.value ? c.value(es, byId) : es.filter(function (e) { return c.match(e, byId[e.id]); }).length;
    return { challenge: c, value: Math.min(value, c.target), target: c.target, done: value >= c.target };
  }

  /* ---------- Passeport et collection ---------- */
  function passport(recipes, cookLog, byId) {
    var origins = {};
    recipes.forEach(function (r) {
      if (!origins[r.origin]) origins[r.origin] = { origin: r.origin, flag: r.flag, recipes: 0, first: null };
      origins[r.origin].recipes++;
    });
    cookLog.forEach(function (c) {
      var r = byId[c.id];
      if (r && origins[r.origin] && (!origins[r.origin].first || c.date < origins[r.origin].first)) origins[r.origin].first = c.date;
    });
    var list = Object.keys(origins).map(function (k) { return origins[k]; })
      .sort(function (a, b) { return a.origin.localeCompare(b.origin, 'fr'); });
    return { list: list, unlocked: list.filter(function (o) { return o.first; }).length, total: list.length };
  }

  function collection(recipes, universes, cookLog) {
    var cooked = {};
    cookLog.forEach(function (c) { cooked[c.id] = (cooked[c.id] || 0) + 1; });
    var per = universes.map(function (u) {
      var rs = recipes.filter(function (r) { return r.universe === u.id; });
      var got = rs.filter(function (r) { return cooked[r.id]; }).length;
      return { universe: u, total: rs.length, got: got, pct: rs.length ? Math.round(got / rs.length * 100) : 0 };
    });
    var got = recipes.filter(function (r) { return cooked[r.id]; }).length;
    return { cooked: cooked, got: got, total: recipes.length, pct: Math.round(got / recipes.length * 100), perUniverse: per };
  }

  root.RestecoGame = {
    CHALLENGES: CHALLENGES,
    weekKey: weekKey,
    seeded: seeded,
    pickChallenges: pickChallenges,
    challengeById: challengeById,
    challengeProgress: challengeProgress,
    passport: passport,
    collection: collection,
    XP: XP,
    LEVELS: LEVELS,
    BADGES: BADGES,
    TIER_LABELS: TIER_LABELS,
    dayKey: dayKey,
    levelFor: levelFor,
    xpCooksOnDay: xpCooksOnDay,
    cookXP: cookXP,
    savedFor: savedFor,
    stats: stats,
    badgeStatus: badgeStatus,
    newBadges: newBadges
  };
})(typeof window !== 'undefined' ? window : globalThis);
