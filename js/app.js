/* Rest'eco — Application (stockage, navigation, affichage) */
(function () {
  'use strict';

  var ING = window.RestecoIngredients;
  var REC = window.RestecoRecipes;
  var M = window.RestecoMatching;

  /* =========================================================
     1. STOCKAGE (localStorage, avec version et gestion d'erreur)
     ========================================================= */
  var STORAGE_KEY = 'resteco:data';
  var DATA_VERSION = 1;
  var storageWarned = false;

  function defaults() {
    return {
      version: DATA_VERSION,
      onboarded: false,
      fridge: [],
      basicsEnabled: true,
      basics: ING.defaultBasics.slice(),
      filters: M.defaultFilters(),
      favorites: [],
      history: [],      // [{ id, date }] recettes consultées (20 max)
      cooked: [],       // [{ id, date, persons }]
      shopping: [],     // [{ id, checked }]
      settings: { fastFoodPrice: 12 }
    };
  }

  /** Met à niveau des données enregistrées par une ancienne version. */
  function migrate(data) {
    if (!data || typeof data !== 'object') return defaults();
    var v = Number(data.version) || 0;
    if (v < 1) { data = Object.assign(defaults(), data); data.version = 1; }
    return data;
  }

  /** Complète les champs manquants et retire les valeurs invalides. */
  function sanitize(data) {
    var d = defaults();
    Object.keys(d).forEach(function (k) {
      if (data[k] === undefined || data[k] === null || typeof data[k] !== typeof d[k] || Array.isArray(d[k]) !== Array.isArray(data[k])) data[k] = d[k];
    });
    data.filters = Object.assign(M.defaultFilters(), data.filters);
    data.settings = Object.assign(d.settings, data.settings);
    data.fridge = data.fridge.filter(function (id) { return ING.byId[id]; });
    data.basics = data.basics.filter(function (id) { return ING.byId[id]; });
    data.favorites = data.favorites.filter(function (id) { return REC.byId[id]; });
    return data;
  }

  function load() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults();
      return sanitize(migrate(JSON.parse(raw)));
    } catch (e) {
      // Données illisibles ou stockage bloqué : on repart proprement.
      return defaults();
    }
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      if (!storageWarned) {
        storageWarned = true;
        toast('Impossible de sauvegarder sur cet appareil : tes données ne seront pas gardées.');
      }
    }
  }

  var state = load();

  /* =========================================================
     2. ÉTAT DE L'INTERFACE ET OUTILS
     ========================================================= */
  var ui = {
    tab: 'frigo',
    cat: 'legumes',
    sheetId: null,
    sheetPersons: 2,
    stepsDone: {},
    cookIndex: 0,
    lastFocus: [],
    favTab: 'favoris',
    bilanTab: 'resume'
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function plural(n, one, many) { return n + ' ' + (n > 1 ? (many || one + 's') : one); }
  function euros(x) { return (Math.round(x * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; }
  function todayKey(d) {
    d = d ? new Date(d) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function formatDate(iso) {
    try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
  }
  function universe(id) { return REC.universes.filter(function (u) { return u.id === id; })[0]; }
  function ingName(id) { return ING.byId[id] ? ING.byId[id].name : id; }
  function ingEmoji(id) { return ING.byId[id] ? ING.byId[id].e : '•'; }
  function reducedMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function fridgeSet() { return new Set(state.fridge); }
  function basicsSet() { return new Set(state.basicsEnabled ? state.basics : []); }

  /* ---------- Toasts ---------- */
  function toast(msg, kind) {
    var box = $('#toasts');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 320);
    }, 2600);
  }

  /* ---------- Fenêtres (overlays) ---------- */
  function openOverlay(el) {
    ui.lastFocus.push(document.activeElement);
    el.hidden = false;
    document.body.classList.add('no-scroll');
    var f = el.querySelector('[data-autofocus]') || el.querySelector('button, [href], input, select, textarea');
    if (f) setTimeout(function () { f.focus(); }, 30);
  }
  function closeOverlay(el) {
    el.hidden = true;
    el.innerHTML = '';
    if (!$all('.overlay').some(function (o) { return !o.hidden; })) document.body.classList.remove('no-scroll');
    var back = ui.lastFocus.pop();
    if (back && document.body.contains(back)) back.focus();
  }
  function topOverlay() {
    var order = ['#modal', '#cook', '#settings', '#sheet', '#onboarding'];
    for (var i = 0; i < order.length; i++) { var el = $(order[i]); if (el && !el.hidden) return el; }
    return null;
  }

  /** Petite fenêtre de confirmation. */
  function confirmBox(opts) {
    var m = $('#modal');
    m.innerHTML = '<div class="modal">' +
      '<h2 id="modal-title">' + esc(opts.title) + '</h2>' +
      '<p>' + esc(opts.text) + '</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-modal="ok">' + esc(opts.ok || 'Confirmer') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-modal="cancel" data-autofocus>' + esc(opts.cancel || 'Annuler') + '</button>' +
      '</div></div>';
    openOverlay(m);
    m.onclick = function (e) {
      var b = e.target.closest('[data-modal]');
      if (e.target === m || (b && b.getAttribute('data-modal') === 'cancel')) { m.onclick = null; closeOverlay(m); }
      else if (b && b.getAttribute('data-modal') === 'ok') { m.onclick = null; closeOverlay(m); opts.onOk(); }
    };
  }

  /* =========================================================
     3. NAVIGATION
     ========================================================= */
  function setTab(tab, opts) {
    ui.tab = tab;
    $all('.tab').forEach(function (b) {
      if (b.getAttribute('data-tab') === tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    $all('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + tab; });
    render();
    if (!opts || !opts.keepScroll) window.scrollTo(0, 0);
    if (opts && opts.focus) $('#main').focus();
  }

  function render() {
    renderHeader();
    if (ui.tab === 'frigo') renderFrigo();
    else if (ui.tab === 'recettes') renderRecettes();
    else if (ui.tab === 'favoris') renderFavoris();
    else if (ui.tab === 'bilan') renderBilan();
    updateTabBadges();
  }

  function renderHeader() { /* complété au lot 4 (niveau) */ }

  function updateTabBadges() {
    var favTab = $('.tab[data-tab="favoris"]');
    var n = state.shopping.filter(function (s) { return !s.checked; }).length;
    var badge = favTab.querySelector('.tab-badge');
    if (n > 0) {
      if (!badge) { badge = document.createElement('span'); badge.className = 'tab-badge'; favTab.appendChild(badge); }
      badge.textContent = n;
      badge.setAttribute('aria-label', n + ' article(s) dans la liste de courses');
    } else if (badge) badge.remove();
  }

  /* =========================================================
     4. MON FRIGO
     ========================================================= */
  function renderFrigo() {
    var view = $('#view-frigo');
    var count = state.fridge.length;
    var nbRecipes = count ? M.match(REC.list, fridgeSet(), basicsSet(), state.filters).length : 0;

    view.innerHTML =
      '<div class="view-head"><h1 id="title-frigo">Mon frigo</h1>' +
      '<p>Dis-moi ce qu\'il te reste, je m\'occupe du reste.</p></div>' +
      '<div class="frigo-layout"><div>' +
      // Recherche
      '<div class="section" style="margin-top:0">' +
      '<label class="field-label" for="ing-search">Ajouter un ingrédient</label>' +
      '<div class="search-box">' +
      '<span class="search-icon" aria-hidden="true">🔎</span>' +
      '<input id="ing-search" class="input" type="text" autocomplete="off" spellcheck="false" ' +
      'placeholder="Ex. : courgette, spaghetti, crème fraîche…" role="combobox" aria-autocomplete="list" ' +
      'aria-expanded="false" aria-controls="ing-suggestions">' +
      '<ul id="ing-suggestions" class="suggestions" role="listbox" aria-label="Suggestions d\'ingrédients" hidden></ul>' +
      '</div></div>' +
      // Contenu du frigo
      '<div class="section"><div class="fridge-box">' +
      '<div class="fridge-head"><h2>Dans mon frigo <span class="count-pill">' + count + '</span></h2>' +
      (count ? '<button type="button" class="btn btn-ghost btn-small" data-action="clear-fridge">🧽 Vider le frigo</button>' : '') +
      '</div>' +
      (count ? '<div class="chips" id="fridge-chips">' + state.fridge.map(function (id) {
        return '<span class="chip" data-chip="' + id + '"><span aria-hidden="true">' + ingEmoji(id) + '</span>' + esc(ingName(id)) +
          '<button type="button" class="chip-x" data-action="remove-ing" data-id="' + id + '" aria-label="Retirer ' + esc(ingName(id)) + '">✕</button></span>';
      }).join('') + '</div>'
        : '<p class="muted" style="margin:0">Ton frigo est vide pour l\'instant 🥲<br>Cherche un ingrédient ou pioche dans les catégories ci-dessous.</p>') +
      '</div>' +
      (count ? '<div class="cta-sticky"><button type="button" class="btn btn-primary btn-block" data-action="goto" data-tab="recettes">' +
        '🍳 Voir mes recettes' + (nbRecipes ? ' (' + nbRecipes + ')' : '') + '</button></div>' : '') +
      '</div>' +
      // Basiques
      renderBasicsSection() +
      '</div><div>' +
      // Ajout rapide par catégorie
      '<div class="section"><h2>Ajout rapide</h2>' +
      '<div class="cat-tabs" role="group" aria-label="Catégories d\'ingrédients">' +
      ING.categories.map(function (c) {
        return '<button type="button" class="cat-tab" data-action="cat" data-cat="' + c.id + '" aria-pressed="' + (ui.cat === c.id) + '">' +
          '<span aria-hidden="true">' + c.e + '</span> ' + esc(c.name) + '</button>';
      }).join('') + '</div>' +
      '<div class="ing-grid" id="ing-grid">' + renderIngGrid() + '</div></div>' +
      '</div></div>';

    bindAutocomplete($('#ing-search'), $('#ing-suggestions'), function (id) { addIngredient(id, true); }, fridgeSet);
    bindBasicsAutocomplete();
  }

  function renderIngGrid() {
    var f = fridgeSet();
    return ING.list.filter(function (i) { return i.cat === ui.cat; }).map(function (i) {
      var on = f.has(i.id);
      return '<button type="button" class="ing-btn" data-action="toggle-ing" data-id="' + i.id + '" aria-pressed="' + on + '">' +
        '<span class="ing-emoji" aria-hidden="true">' + i.e + '</span>' + esc(i.name) + '</button>';
    }).join('');
  }

  function renderBasicsSection() {
    return '<div class="section"><div class="card">' +
      '<div class="toggle-row"><div><h2 style="margin:0;font-size:1.1rem" id="basics-title">Basiques toujours dispo</h2>' +
      '<p class="muted small" style="margin:0">Jamais comptés comme manquants.</p></div>' +
      '<label class="switch"><input type="checkbox" data-action="toggle-basics" aria-labelledby="basics-title" ' + (state.basicsEnabled ? 'checked' : '') + '><span class="slider"></span></label></div>' +
      (state.basicsEnabled ?
        '<div class="chips" style="margin-top:10px">' + state.basics.map(function (id) {
          return '<span class="chip chip-basic"><span aria-hidden="true">' + ingEmoji(id) + '</span>' + esc(ingName(id)) +
            '<button type="button" class="chip-x" data-action="remove-basic" data-id="' + id + '" aria-label="Retirer ' + esc(ingName(id)) + ' des basiques">✕</button></span>';
        }).join('') + '</div>' +
        '<div class="search-box" style="margin-top:12px">' +
        '<label class="sr-only" for="basic-search">Ajouter un basique</label>' +
        '<span class="search-icon" aria-hidden="true">➕</span>' +
        '<input id="basic-search" class="input" type="text" autocomplete="off" placeholder="Ajouter un basique (ex. : ail, moutarde)" ' +
        'role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="basic-suggestions">' +
        '<ul id="basic-suggestions" class="suggestions" role="listbox" aria-label="Suggestions de basiques" hidden></ul></div>'
        : '') +
      '</div></div>';
  }

  function addIngredient(id, fromSearch) {
    if (!ING.byId[id]) return;
    if (state.fridge.indexOf(id) !== -1) {
      toast(ingName(id) + ' est déjà dans ton frigo 👍');
      return;
    }
    state.fridge.push(id);
    save();
    var input = $('#ing-search');
    var hadFocus = fromSearch && input && document.activeElement === input;
    renderFrigo();
    var chip = $('[data-chip="' + id + '"]');
    if (chip) chip.classList.add('pop');
    if (hadFocus) $('#ing-search').focus();
    announce(ingName(id) + ' ajouté au frigo');
  }

  function removeIngredient(id) {
    state.fridge = state.fridge.filter(function (x) { return x !== id; });
    save();
    renderFrigo();
    announce(ingName(id) + ' retiré du frigo');
  }

  // Message lu par les lecteurs d'écran sans toast visible
  function announce(msg) {
    var live = $('#sr-live');
    if (!live) {
      live = document.createElement('div');
      live.id = 'sr-live'; live.className = 'sr-only'; live.setAttribute('aria-live', 'polite');
      document.body.appendChild(live);
    }
    live.textContent = '';
    setTimeout(function () { live.textContent = msg; }, 50);
  }

  /* ---------- Autocomplétion réutilisable ---------- */
  function bindAutocomplete(input, list, onPick, ownedFn) {
    if (!input) return;
    var results = [], active = -1;

    function close() {
      list.hidden = true; list.innerHTML = ''; active = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function paint() {
      var q = input.value.trim();
      if (!q) { close(); return; }
      results = M.search(q, 8);
      var owned = ownedFn ? ownedFn() : new Set();
      if (!results.length) {
        list.innerHTML = '<li class="sugg-empty" role="option" aria-disabled="true">Aucun ingrédient trouvé pour « ' + esc(q) + ' » 🤔</li>';
      } else {
        list.innerHTML = results.map(function (r, i) {
          return '<li role="option" id="' + list.id + '-' + i + '" data-index="' + i + '" aria-selected="' + (i === active) + '">' +
            '<span class="sugg-emoji" aria-hidden="true">' + r.ingredient.e + '</span>' +
            '<span><strong>' + esc(r.ingredient.name) + '</strong>' +
            (r.via ? '<br><span class="sugg-via">(' + esc(r.via) + ')</span>' : '') + '</span>' +
            (owned.has(r.ingredient.id) ? '<span class="sugg-owned">✓ déjà là</span>' : '') + '</li>';
        }).join('');
      }
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      if (active >= 0) input.setAttribute('aria-activedescendant', list.id + '-' + active);
      else input.removeAttribute('aria-activedescendant');
    }
    function pick(i) {
      var r = results[i];
      if (!r) return;
      input.value = '';
      close();
      onPick(r.ingredient.id);
    }
    input.addEventListener('input', function () { active = -1; paint(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (results.length) { active = (active + 1) % results.length; paint(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (results.length) { active = (active - 1 + results.length) % results.length; paint(); } }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (!input.value.trim()) return;
        if (active >= 0) pick(active);
        else if (results.length) pick(0);
        else toast('Je ne connais pas encore cet ingrédient 😕');
      } else if (e.key === 'Escape') { if (!list.hidden) { e.stopPropagation(); close(); } }
    });
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) {
      var li = e.target.closest('li[data-index]');
      if (li) pick(Number(li.getAttribute('data-index')));
    });
    input.addEventListener('blur', function () { setTimeout(close, 150); });
  }

  /* =========================================================
     5. RECETTES (liste)
     ========================================================= */
  function originalityDots(n) {
    return '<span class="orig-dots" aria-label="Originalité ' + n + ' sur 5" title="Originalité ' + n + '/5">' +
      '●'.repeat(n) + '<span style="opacity:.25">' + '●'.repeat(5 - n) + '</span></span>';
  }

  function visual(recipe, cls) {
    var u = universe(recipe.universe);
    return '<div class="visual ' + (cls || '') + '" style="--c1:' + u.color + ';--c2:' + u.color2 + '">' +
      '<span class="visual-flag">' + recipe.flag + ' ' + esc(recipe.origin) + '</span>' +
      '<span class="visual-emoji" aria-hidden="true">' + recipe.emoji + '</span></div>';
  }

  function matchLabel(a) {
    var n = a.missingMain.length;
    if (n === 0) return { cls: 'full', text: 'Tu as tout !' };
    return { cls: 'miss', text: 'Il te manque ' + plural(n, 'ingrédient') };
  }

  function recipeCard(item) {
    var r = item.recipe, a = item.analysis;
    var badge = a ? matchLabel(a) : null;
    return '<article class="recipe-card">' +
      '<div style="position:relative">' + visual(r) +
      (badge ? '<span class="match-badge ' + badge.cls + '">' + (badge.cls === 'full' ? '✓ ' : '') + badge.text + '</span>' : '') +
      '</div>' +
      favToggle(r.id) +
      '<div class="recipe-body">' +
      '<h3>' + esc(r.name) + '</h3>' +
      '<p class="recipe-tagline">' + esc(r.tagline) + '</p>' +
      '<div class="meta"><span>⏱ ' + r.totalTime + ' min</span><span>👩‍🍳 ' + REC.difficulties[r.difficulty] + '</span>' +
      '<span>' + originalityDots(r.originality) + '</span><span>💶 ' + euros(r.costPerPortion) + '/pers.</span></div>' +
      cardExtra(r) +
      '</div>' +
      '<button type="button" class="card-link" data-action="open-recipe" data-id="' + r.id + '" aria-label="Voir la recette ' + esc(r.name) +
      (badge ? ' — ' + badge.text : '') + '"></button>' +
      '</article>';
  }

  function favToggle() { return ''; }   // complété au lot 3
  function cardExtra() { return ''; }   // complété au lot 6 (mode démo)

  function renderRecettes() {
    var view = $('#view-recettes');
    view.innerHTML = '<div class="view-head"><h1 id="title-recettes">Recettes</h1>' +
      '<p id="recipes-sub"></p></div>' +
      renderRecipesToolbar() +
      '<div id="recipes-results"></div>';
    renderResults();
  }

  function renderResults() {
    var box = $('#recipes-results');
    if (!box) return;
    var fridge = fridgeSet(), basics = basicsSet();
    $('#recipes-sub').textContent = state.fridge.length ? 'Avec les ' + plural(state.fridge.length, 'ingrédient') + ' de ton frigo.' : 'Remplis ton frigo pour voir ce que tu peux cuisiner.';
    updateFilterCount();

    if (!state.fridge.length) {
      box.innerHTML = '<div class="empty"><span class="empty-emoji" aria-hidden="true">🧺</span>' +
        '<h2>Ton frigo est vide… pour l\'instant !</h2>' +
        '<p>Ajoute au moins un ou deux ingrédients et je te trouve des idées qui changent.</p>' +
        '<button type="button" class="btn btn-primary" data-action="goto" data-tab="frigo">Remplir mon frigo</button></div>';
      return;
    }

    var results = M.match(REC.list, fridge, basics, state.filters);
    if (!results.length) {
      var s = M.suggest(REC.list, fridge, basics, state.filters);
      box.innerHTML = '<div class="empty"><span class="empty-emoji" aria-hidden="true">🫶</span>' +
        '<h2>Pas encore de recette pile pour toi</h2>' +
        '<p>Ce n\'est pas grave du tout ! Voici ce qui pourrait débloquer la situation :</p>' +
        '<ul class="suggest-list">' +
        s.relax.map(function (x) {
          return '<li><span>Assouplis <strong>' + esc(x.label) + '</strong> → ' + plural(x.count, 'recette') + '</span>' +
            '<button type="button" class="btn btn-secondary btn-small" data-action="relax" data-key="' + x.key + '">Assouplir</button></li>';
        }).join('') +
        s.ingredients.map(function (x) {
          return '<li><span>Ajoute <strong>' + ingEmoji(x.id) + ' ' + esc(ingName(x.id)) + '</strong> → ' + plural(x.count, 'recette') + '</span>' +
            '<button type="button" class="btn btn-secondary btn-small" data-action="add-suggested" data-id="' + x.id + '">Ajouter</button></li>';
        }).join('') +
        (!s.relax.length && !s.ingredients.length ? '<li>Ajoute quelques ingrédients de base (œufs, oignon, pâtes, riz…) : ils débloquent beaucoup de recettes.</li>' : '') +
        '</ul></div>';
      return;
    }

    var full = results.filter(function (x) { return !x.analysis.missingMain.length; }).length;
    box.innerHTML = '<p class="result-count" role="status">' + plural(results.length, 'recette trouvée', 'recettes trouvées') +
      (full ? ' · ' + full + ' avec tout sous la main' : '') + '</p>' +
      '<div class="recipe-grid">' + results.map(recipeCard).join('') + '</div>';
  }

  /* ---------- Filtres ---------- */
  var TIME_OPTIONS = [{ v: 15, l: '< 15 min' }, { v: 30, l: '< 30 min' }, { v: 60, l: '< 1 h' }, { v: 'any', l: 'Peu importe' }];
  var ORIG_LABELS = ['', 'Classique revisité', 'Un brin audacieux', 'Surprenant', 'Osé', 'Totalement inattendu'];

  function activeFilterCount() {
    var f = state.filters, n = 0;
    ['diets', 'time', 'difficulty', 'originality', 'equipment'].forEach(function (k) { if (M.isFilterActive(k, f)) n++; });
    return n;
  }
  function updateFilterCount() {
    var el = $('#filter-count');
    if (!el) return;
    var n = activeFilterCount();
    el.textContent = n ? n : '';
    el.hidden = !n;
  }

  function optBox(type, name, value, label, checked) {
    return '<label class="opt"><input type="' + type + '" name="' + name + '" value="' + value + '" data-action="filter" ' + (checked ? 'checked' : '') + '>' +
      '<span>' + label + '</span></label>';
  }

  function renderRecipesToolbar() {
    var f = state.filters;
    return '<div class="recipes-toolbar">' + surpriseButton() +
      '<button type="button" class="btn btn-secondary" data-action="toggle-filters" aria-expanded="' + !!ui.filtersOpen + '" aria-controls="filters-panel">' +
      '⚙️ Filtres <span class="count-pill" id="filter-count" hidden></span> <span aria-hidden="true">' + (ui.filtersOpen ? '▲' : '▼') + '</span></button></div>' +
      '<div id="filters-panel" class="filters card"' + (ui.filtersOpen ? '' : ' hidden') + '>' +
      '<fieldset><legend>Régime</legend><div class="opts">' +
      REC.diets.map(function (d) { return optBox('checkbox', 'diets', d.id, d.e + ' ' + d.name, f.diets.indexOf(d.id) !== -1); }).join('') +
      '</div></fieldset>' +
      '<fieldset><legend>Temps total</legend><div class="opts">' +
      TIME_OPTIONS.map(function (t) { return optBox('radio', 'time', t.v, t.l, String(f.time) === String(t.v)); }).join('') +
      '</div></fieldset>' +
      '<fieldset><legend>Difficulté <span class="muted small">(aucune cochée = toutes)</span></legend><div class="opts">' +
      [1, 2, 3].map(function (d) { return optBox('checkbox', 'difficulty', d, ['', '🙂 ', '😎 ', '👨‍🍳 '][d] + REC.difficulties[d], f.difficulty.indexOf(d) !== -1); }).join('') +
      '</div></fieldset>' +
      '<fieldset><legend><label for="f-orig">Niveau d\'originalité minimum</label></legend>' +
      '<input id="f-orig" class="range" type="range" min="1" max="5" step="1" value="' + f.originality + '" data-action="filter" name="originality" ' +
      'aria-valuetext="' + f.originality + ' — ' + ORIG_LABELS[f.originality] + '">' +
      '<div class="range-labels"><span>1 · Classique revisité</span><span>5 · Totalement inattendu</span></div>' +
      '<p class="range-value" id="orig-value">' + originalityDots(f.originality) + ' ' + ORIG_LABELS[f.originality] + (f.originality > 1 ? ' et plus' : ' (tout afficher)') + '</p></fieldset>' +
      '<fieldset><legend>Nombre de personnes</legend>' +
      '<div class="persons-ctrl" role="group" aria-label="Nombre de personnes">' +
      '<button type="button" class="round-btn" data-action="filter-persons" data-delta="-1" aria-label="Une personne de moins"' + (f.persons <= 1 ? ' disabled' : '') + '>−</button>' +
      '<output id="f-persons" aria-live="polite">' + plural(f.persons, 'personne') + '</output>' +
      '<button type="button" class="round-btn" data-action="filter-persons" data-delta="1" aria-label="Une personne de plus"' + (f.persons >= 8 ? ' disabled' : '') + '>+</button>' +
      '</div><p class="muted small" style="margin:4px 0 0">Les quantités des recettes s\'adaptent automatiquement.</p></fieldset>' +
      '<fieldset><legend>Équipement disponible</legend><div class="opts">' +
      REC.equipment.map(function (e) { return optBox('checkbox', 'equipment', e.id, e.e + ' ' + e.name, f.equipment.indexOf(e.id) !== -1); }).join('') +
      '</div></fieldset>' +
      '<button type="button" class="link-btn" data-action="reset-filters">Réinitialiser les filtres</button>' +
      '</div>';
  }

  function surpriseButton() { return ''; } // lot 4

  function readFilter(el) {
    var name = el.name, f = state.filters;
    if (name === 'diets' || name === 'equipment' || name === 'difficulty') {
      f[name] = $all('#filters-panel input[name="' + name + '"]:checked').map(function (i) {
        return name === 'difficulty' ? Number(i.value) : i.value;
      });
    } else if (name === 'time') {
      f.time = el.value === 'any' ? 'any' : Number(el.value);
    } else if (name === 'originality') {
      f.originality = Number(el.value);
      el.setAttribute('aria-valuetext', f.originality + ' — ' + ORIG_LABELS[f.originality]);
      $('#orig-value').innerHTML = originalityDots(f.originality) + ' ' + ORIG_LABELS[f.originality] + (f.originality > 1 ? ' et plus' : ' (tout afficher)');
    }
    save();
    renderResults();
  }

  /* =========================================================
     6. FICHE RECETTE
     ========================================================= */
  function openRecipe(id) {
    var r = REC.byId[id];
    if (!r) return;
    var already = !$('#sheet').hidden;
    ui.sheetId = id;
    ui.sheetPersons = state.filters.persons || 2;
    ui.stepsDone = {};
    onRecipeOpened(r);
    renderSheet();
    if (!already) openOverlay($('#sheet'));
    $('#sheet').scrollTop = 0;
  }

  function onRecipeOpened() { /* historique : lot 3 */ }

  function renderSheet() {
    var r = REC.byId[ui.sheetId];
    if (!r) return;
    var sheet = $('#sheet');
    var a = M.analyze(r, fridgeSet(), basicsSet());
    var have = new Set(a.have);
    var u = universe(r.universe);
    var p = ui.sheetPersons;

    var ingRows = r.ingredients.map(function (line) {
      var owned = have.has(line.id);
      var cls = line.optional ? 'optional' + (owned ? ' owned' : '') : (owned ? 'owned' : 'missing');
      var stateTxt = line.optional ? (owned ? 'Optionnel · tu l\'as' : 'Optionnel') : (owned ? 'Tu l\'as' : 'Manquant');
      return '<li class="' + cls + '"><span class="ing-emoji" aria-hidden="true">' + ingEmoji(line.id) + '</span>' +
        '<span class="ing-name">' + esc(ingName(line.id)) + '<span class="ing-state">' + stateTxt + '</span></span>' +
        '<span class="ing-qty">' + esc(M.formatQty(line, p)) + '</span></li>';
    }).join('');

    var steps = r.steps.map(function (s, i) {
      var done = !!ui.stepsDone[i];
      return '<li><label class="step-label' + (done ? ' done' : '') + '">' +
        '<input type="checkbox" data-action="step" data-index="' + i + '" ' + (done ? 'checked' : '') + '>' +
        '<span class="step-num" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="step-text"><span class="sr-only">Étape ' + (i + 1) + ' : </span>' + esc(s) + '</span></label></li>';
    }).join('');

    var badge = matchLabel(a);

    sheet.innerHTML = '<div class="sheet-inner">' +
      '<div class="sheet-top">' +
      '<button type="button" class="round-btn" data-action="close-sheet" aria-label="Fermer la recette" data-autofocus>←</button>' +
      sheetTopRight(r) +
      '</div>' +
      visual(r) +
      '<div class="sheet-content">' +
      '<h1 id="sheet-title">' + esc(r.name) + '</h1>' +
      '<p class="recipe-tagline" style="font-size:1rem">' + esc(r.tagline) + '</p>' +
      '<div class="tags"><span class="tag">' + u.e + ' ' + esc(u.name) + '</span>' +
      r.diets.map(function (d) { var dd = REC.diets.filter(function (x) { return x.id === d; })[0]; return '<span class="tag">' + esc(dd.name) + '</span>'; }).join('') +
      '</div>' +
      sheetExtra(r) +
      '<div class="facts">' +
      '<div class="fact"><b>' + r.prepTime + ' min</b><span>Préparation</span></div>' +
      '<div class="fact"><b>' + (r.cookTime ? r.cookTime + ' min' : '—') + '</b><span>' + (r.cookTime ? 'Cuisson' : 'Sans cuisson') + '</span></div>' +
      '<div class="fact"><b>' + REC.difficulties[r.difficulty] + '</b><span>Difficulté</span></div>' +
      '<div class="fact"><b>' + euros(r.costPerPortion) + '</b><span>Par personne</span></div>' +
      '</div>' +
      '<div class="meta" style="margin-bottom:6px"><span>Originalité ' + originalityDots(r.originality) + '</span>' +
      '<span>Équipement : ' + (r.equipment.length ? r.equipment.map(function (e) { return REC.equipment.filter(function (x) { return x.id === e; })[0].name.toLowerCase(); }).join(', ') : 'aucun') + '</span></div>' +
      '<div class="why-box"><span aria-hidden="true">✨</span><div><strong>Pourquoi ça change</strong>' + esc(r.why) + '</div></div>' +

      '<div class="section"><div class="section-title"><h2>Ingrédients</h2>' +
      '<div class="persons-ctrl" role="group" aria-label="Nombre de personnes">' +
      '<button type="button" class="round-btn" data-action="persons" data-delta="-1" aria-label="Une personne de moins"' + (p <= 1 ? ' disabled' : '') + '>−</button>' +
      '<output aria-live="polite">' + plural(p, 'personne') + '</output>' +
      '<button type="button" class="round-btn" data-action="persons" data-delta="1" aria-label="Une personne de plus"' + (p >= 8 ? ' disabled' : '') + '>+</button>' +
      '</div></div>' +
      '<p class="match-badge ' + badge.cls + '" style="position:static;display:inline-block;margin:0 0 8px;' + (badge.cls === 'miss' ? 'border:2px solid var(--terra-ink)' : '') + '">' + badge.text + '</p>' +
      '<div class="legend" aria-hidden="true"><span><i style="background:var(--sage)"></i>Tu l\'as</span><span><i style="background:var(--red)"></i>Manquant</span><span><i style="background:var(--beige-2)"></i>Optionnel</span></div>' +
      '<ul class="ing-list">' + ingRows + '</ul>' +
      (state.basicsEnabled ? '<p class="muted small" style="margin-top:6px">Sel, poivre et tes autres basiques sont considérés comme disponibles.</p>' : '') +
      '</div>' +

      '<div class="section"><div class="section-title"><h2>Étapes</h2>' +
      '<button type="button" class="btn btn-sage btn-small" data-action="cook-mode">👩‍🍳 Mode cuisine</button></div>' +
      '<ol class="steps">' + steps + '</ol></div>' +

      '<div class="why-box tip-box"><span aria-hidden="true">♻️</span><div><strong>Astuce anti-gaspi</strong>' + esc(r.tip) + '</div></div>' +

      '<div class="sheet-actions">' + sheetActions(r, a) + '</div>' +
      '</div></div>';
  }

  function sheetTopRight() { return ''; }       // favori (lot 3)
  function sheetExtra() { return ''; }          // mode démo (lot 6)
  function sheetActions() {                     // complété aux lots 3, 4 et 6
    return '<button type="button" class="btn btn-primary btn-block" data-action="cook-mode">👩‍🍳 Lancer le mode cuisine</button>';
  }

  function closeSheet() {
    ui.sheetId = null;
    closeOverlay($('#sheet'));
    if (ui.tab !== 'frigo') render();
  }

  /* =========================================================
     7. MODE CUISINE (une étape par écran, écran allumé)
     ========================================================= */
  var wakeLock = null;

  function requestWakeLock() {
    if (!('wakeLock' in navigator)) return Promise.resolve(false);
    try {
      return navigator.wakeLock.request('screen').then(function (lock) {
        wakeLock = lock;
        return true;
      }).catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  function releaseWakeLock() {
    try { if (wakeLock) wakeLock.release().catch(function () {}); } catch (e) { /* rien */ }
    wakeLock = null;
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !$('#cook').hidden && !wakeLock) requestWakeLock().then(paintWake);
  });

  function paintWake(ok) {
    var el = $('#cook-wake');
    if (el) el.textContent = ok ? '💡 L\'écran reste allumé pendant que tu cuisines.' : '';
  }

  function openCook() {
    ui.cookIndex = 0;
    renderCook();
    openOverlay($('#cook'));
    requestWakeLock().then(paintWake);
  }

  function renderCook() {
    var r = REC.byId[ui.sheetId];
    if (!r) return;
    var i = ui.cookIndex, n = r.steps.length;
    var last = i === n - 1;
    $('#cook').innerHTML =
      '<div class="cook-top">' +
      '<button type="button" class="round-btn" data-action="close-cook" aria-label="Quitter le mode cuisine" data-autofocus>✕</button>' +
      '<div class="cook-progress" role="progressbar" aria-label="Progression" aria-valuemin="1" aria-valuemax="' + n + '" aria-valuenow="' + (i + 1) + '"><span style="width:' + ((i + 1) / n * 100) + '%"></span></div>' +
      '<span style="font-weight:800">' + (i + 1) + '/' + n + '</span></div>' +
      '<div class="cook-body" aria-live="polite">' +
      '<p class="cook-step-num">' + esc(r.name) + ' · Étape ' + (i + 1) + '</p>' +
      '<p class="cook-text">' + esc(r.steps[i]) + '</p></div>' +
      '<p class="cook-wake" id="cook-wake">' + (wakeLock ? '💡 L\'écran reste allumé pendant que tu cuisines.' : '') + '</p>' +
      '<div class="cook-nav">' +
      '<button type="button" class="btn btn-ghost" data-action="cook-prev"' + (i === 0 ? ' disabled' : '') + '>← Précédente</button>' +
      (last ? '<button type="button" class="btn btn-primary" data-action="cook-done">C\'est prêt ! 🎉</button>'
        : '<button type="button" class="btn btn-primary" data-action="cook-next">Suivante →</button>') +
      '</div>';
  }

  function closeCook() {
    releaseWakeLock();
    closeOverlay($('#cook'));
  }

  function onCookFinished() {
    // Toutes les étapes deviennent cochées dans la fiche
    var r = REC.byId[ui.sheetId];
    if (r) r.steps.forEach(function (s, i) { ui.stepsDone[i] = true; });
    closeCook();
    renderSheet();
    toast('Bravo, c\'est prêt ! Bon appétit 😋');
  }

  /* =========================================================
     8. FAVORIS, HISTORIQUE, COURSES (lot 3) — BILAN (lot 4)
     ========================================================= */
  function renderFavoris() {
    $('#view-favoris').innerHTML = '<div class="view-head"><h1 id="title-favoris">Favoris</h1></div>' +
      '<div class="empty"><span class="empty-emoji" aria-hidden="true">💛</span><h2>Bientôt ici</h2><p>Tes recettes préférées, ton historique et ta liste de courses arrivent très vite.</p></div>';
  }
  function renderBilan() {
    $('#view-bilan').innerHTML = '<div class="view-head"><h1 id="title-bilan">Mon bilan</h1></div>' +
      '<div class="empty"><span class="empty-emoji" aria-hidden="true">📊</span><h2>Bientôt ici</h2><p>Ton compteur anti-fast-food arrive très vite.</p></div>';
  }

  /* =========================================================
     9. ACTIONS (clics)
     ========================================================= */
  var actions = {
    goto: function (el) { setTab(el.getAttribute('data-tab'), { focus: true }); },
    cat: function (el) {
      ui.cat = el.getAttribute('data-cat');
      $all('.cat-tab').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
      $('#ing-grid').innerHTML = renderIngGrid();
    },
    'toggle-ing': function (el) {
      var id = el.getAttribute('data-id');
      if (state.fridge.indexOf(id) === -1) addIngredient(id); else removeIngredient(id);
      var btn = $('.ing-btn[data-id="' + id + '"]');
      if (btn) btn.focus();
    },
    'remove-ing': function (el) {
      var id = el.getAttribute('data-id');
      var chips = $all('#fridge-chips .chip-x');
      var idx = chips.indexOf(el);
      removeIngredient(id);
      var after = $all('#fridge-chips .chip-x');
      (after[Math.min(idx, after.length - 1)] || $('#ing-search')).focus();
    },
    'clear-fridge': function () {
      confirmBox({
        title: 'Vider le frigo ?', text: 'Tous les ingrédients de ton frigo seront retirés. Tes basiques restent en place.',
        ok: 'Oui, vider', danger: true,
        onOk: function () { state.fridge = []; save(); renderFrigo(); toast('Frigo vidé 🧽'); }
      });
    },
    'remove-basic': function (el) {
      var id = el.getAttribute('data-id');
      state.basics = state.basics.filter(function (x) { return x !== id; });
      save(); render(); announce(ingName(id) + ' retiré des basiques');
    },
    'open-recipe': function (el) { openRecipe(el.getAttribute('data-id')); },
    'close-sheet': function () { closeSheet(); },
    persons: function (el) {
      ui.sheetPersons = Math.min(8, Math.max(1, ui.sheetPersons + Number(el.getAttribute('data-delta'))));
      renderSheet();
      var b = $('#sheet [data-action="persons"][data-delta="' + el.getAttribute('data-delta') + '"]');
      if (b && !b.disabled) b.focus();
    },
    'cook-mode': function () { openCook(); },
    'close-cook': function () { closeCook(); },
    'cook-prev': function () { if (ui.cookIndex > 0) { ui.cookIndex--; renderCook(); focusCookPrimary(); } },
    'cook-next': function () {
      var r = REC.byId[ui.sheetId];
      if (ui.cookIndex < r.steps.length - 1) { ui.stepsDone[ui.cookIndex] = true; ui.cookIndex++; renderCook(); focusCookPrimary(); }
    },
    'cook-done': function () { onCookFinished(); },
    relax: function (el) {
      var key = el.getAttribute('data-key'), d = M.defaultFilters();
      if (key === 'all') { d.persons = state.filters.persons; state.filters = d; }
      else state.filters[key] = d[key];
      save(); render(); toast(key === 'all' ? 'Filtres réinitialisés 🙂' : 'Filtre assoupli 🙂');
    },
    'toggle-filters': function (el) {
      ui.filtersOpen = !ui.filtersOpen;
      $('#filters-panel').hidden = !ui.filtersOpen;
      el.setAttribute('aria-expanded', String(ui.filtersOpen));
      el.lastElementChild.textContent = ui.filtersOpen ? '▲' : '▼';
    },
    'filter-persons': function (el) {
      var f = state.filters;
      f.persons = Math.min(8, Math.max(1, f.persons + Number(el.getAttribute('data-delta'))));
      save();
      $('#f-persons').textContent = plural(f.persons, 'personne');
      $all('#filters-panel [data-action="filter-persons"]').forEach(function (b) {
        var d = Number(b.getAttribute('data-delta'));
        b.disabled = (d < 0 && f.persons <= 1) || (d > 0 && f.persons >= 8);
      });
    },
    'reset-filters': function () {
      var persons = state.filters.persons;
      state.filters = M.defaultFilters();
      state.filters.persons = persons;
      save(); renderRecettes(); toast('Filtres réinitialisés');
      var b = $('[data-action="toggle-filters"]'); if (b) b.focus();
    },
    'add-suggested': function (el) {
      var id = el.getAttribute('data-id');
      if (state.fridge.indexOf(id) === -1) state.fridge.push(id);
      save(); render(); toast(ingName(id) + ' ajouté au frigo');
    }
  };

  function focusCookPrimary() {
    var b = $('#cook [data-action="cook-next"]') || $('#cook [data-action="cook-done"]');
    if (b) b.focus();
  }

  document.addEventListener('click', function (e) {
    var tab = e.target.closest('.tab');
    if (tab) { setTab(tab.getAttribute('data-tab')); return; }
    var el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    var name = el.getAttribute('data-action');
    if (el.tagName === 'INPUT') return; // géré par « change »
    if (actions[name]) { e.preventDefault(); actions[name](el, e); }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    var name = el.getAttribute && el.getAttribute('data-action');
    if (name === 'step') {
      ui.stepsDone[Number(el.getAttribute('data-index'))] = el.checked;
      el.closest('.step-label').classList.toggle('done', el.checked);
    } else if (name === 'toggle-basics') {
      state.basicsEnabled = el.checked;
      save(); renderFrigo();
      $('[data-action="toggle-basics"]').focus();
    } else if (changeHandlers[name]) {
      changeHandlers[name](el);
    }
  });
  var changeHandlers = { filter: readFilter };
  document.addEventListener('input', function (e) {
    if (e.target.id === 'f-orig') readFilter(e.target);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var top = topOverlay();
      if (!top) return;
      if (top.id === 'sheet') closeSheet();
      else if (top.id === 'cook') closeCook();
      else if (top.id === 'onboarding') return;
      else { top.onclick = null; closeOverlay(top); }
    }
    if (!$('#cook').hidden && topOverlay() === $('#cook')) {
      if (e.key === 'ArrowRight') actions['cook-next']();
      if (e.key === 'ArrowLeft') actions['cook-prev']();
    }
  });

  /* =========================================================
     10. DÉMARRAGE
     ========================================================= */
  function bindBasicsAutocomplete() {
    bindAutocomplete($('#basic-search'), $('#basic-suggestions'), function (id) {
      if (state.basics.indexOf(id) === -1) { state.basics.push(id); save(); }
      render();
      var inp = $('#basic-search'); if (inp) inp.focus();
      announce(ingName(id) + ' ajouté aux basiques');
    }, function () { return new Set(state.basics); });
  }
  function init() {
    setTab('frigo');
  }

  // Exposé pour les tests automatiques
  window.RestecoApp = { get state() { return state; }, save: save, load: load, migrate: migrate, defaults: defaults, DATA_VERSION: DATA_VERSION };

  init();
})();
