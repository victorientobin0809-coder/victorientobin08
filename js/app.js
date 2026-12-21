/* Rest'eco — Application (stockage, navigation, affichage) */
(function () {
  'use strict';

  var ING = window.RestecoIngredients;
  var REC = window.RestecoRecipes;
  var M = window.RestecoMatching;
  var G = window.RestecoGame;
  var S = window.RestecoShare;
  var D = window.RestecoDemo;

  /* =========================================================
     1. STOCKAGE (localStorage, avec version et gestion d'erreur)
     ========================================================= */
  var STORAGE_KEY = 'resteco:data';
  var DATA_VERSION = 2;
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
      shopping: [],     // [{ id, checked, recipes }]
      settings: { fastFoodPrice: 12, demoMode: false },
      // --- version 2 : gamification ---
      xp: 0,
      cookLog: [],      // [{ id, date, persons, fromFridge, xp, xpEligible }]
      ratings: {},      // { recetteId: { stars, again, date } }
      challenges: { week: null, ids: [], done: [], perfectWeeks: [] },
      levelSeen: 0,
      badgesSeen: {}
    };
  }

  /** Met à niveau des données enregistrées par une ancienne version. */
  function migrate(data) {
    if (!data || typeof data !== 'object') return defaults();
    var v = Number(data.version) || 0;
    if (v < 1) { data = Object.assign(defaults(), data); data.cooked = []; data.version = 1; }
    if (data.version < 2) {
      // v1 -> v2 : le simple tableau « cooked » devient un journal avec l'XP recalculée
      var log = [], perDay = {}, xp = 0;
      (Array.isArray(data.cooked) ? data.cooked : []).forEach(function (c) {
        var r = REC.byId[c.id];
        if (!r) return;
        var day = G.dayKey(c.date);
        var isNew = !log.some(function (l) { return REC.byId[l.id].origin === r.origin; });
        var gain = G.cookXP(r, 0, isNew, perDay[day] || 0);
        if (!gain.capped) perDay[day] = (perDay[day] || 0) + 1;
        xp += gain.total;
        log.push({ id: c.id, date: c.date, persons: c.persons || 2, fromFridge: [], xp: gain.total, xpEligible: !gain.capped });
      });
      delete data.cooked;
      data.cookLog = log;
      data.xp = xp;
      data.ratings = {};
      data.challenges = { week: null, ids: [], done: [], perfectWeeks: [] };
      data.settings = Object.assign({ fastFoodPrice: 12 }, data.settings, { demoMode: false });
      data.levelSeen = G.levelFor(xp).index;
      var seen = {};
      G.badgeStatus(G.stats(log, REC.byId, data.settings.fastFoodPrice)).forEach(function (b) { seen[b.badge.id] = b.level; });
      data.badgesSeen = seen;
      data.version = 2;
    }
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
    data.cookLog = data.cookLog.filter(function (c) { return c && REC.byId[c.id]; });
    data.challenges = Object.assign(d.challenges, data.challenges);
    data.version = DATA_VERSION;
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
    while (box.children.length >= 2) box.removeChild(box.firstChild);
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

  /**
   * Fenêtre générique : html du contenu + gestionnaires appelés par data-modal="nom".
   * Le gestionnaire « close » (ou un clic sur le fond) ferme la fenêtre.
   */
  function openModal(html, handlers, cls) {
    var m = $('#modal');
    var wasOpen = !m.hidden;
    m.innerHTML = '<div class="modal ' + (cls || '') + '">' + html + '</div>';
    if (!wasOpen) openOverlay(m);
    else { var f = m.querySelector('[data-autofocus]') || m.querySelector('button'); if (f) f.focus(); }
    m.onclick = function (e) {
      var b = e.target.closest('[data-modal]');
      if (e.target === m) { closeModal(); return; }
      if (!b) return;
      var name = b.getAttribute('data-modal');
      if (handlers && handlers[name]) handlers[name](b, e);
      else if (name === 'close' || name === 'cancel') closeModal();
    };
    m.onchange = function (e) {
      var name = e.target.getAttribute('data-modal-change');
      if (name && handlers && handlers[name]) handlers[name](e.target, e);
    };
  }
  function closeModal() {
    var m = $('#modal');
    if (m.hidden) return;
    m.onclick = null; m.onchange = null;
    var after = m._afterClose; m._afterClose = null;
    closeOverlay(m);
    if (after) after();
  }

  /** Petite fenêtre de confirmation. */
  function confirmBox(opts) {
    openModal('<h2 id="modal-title">' + esc(opts.title) + '</h2>' +
      '<p>' + esc(opts.text) + '</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-modal="ok">' + esc(opts.ok || 'Confirmer') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-modal="cancel" data-autofocus>' + esc(opts.cancel || 'Annuler') + '</button>' +
      '</div>', { ok: function () { closeModal(); opts.onOk(); } });
  }

  /* ---------- Confettis (CSS) ---------- */
  function confetti() {
    if (reducedMotion()) return;
    var box = $('#confetti');
    var colors = ['#C2603E', '#8A9A6B', '#D9A03F', '#F3E6D3', '#A84E2F', '#5E6B45'];
    var html = '';
    for (var i = 0; i < 44; i++) {
      html += '<span style="left:' + Math.round(Math.random() * 100) + '%;background:' + colors[i % colors.length] +
        ';animation-delay:' + (Math.random() * .5).toFixed(2) + 's;animation-duration:' + (1.6 + Math.random() * 1.2).toFixed(2) + 's;' +
        'transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"></span>';
    }
    box.innerHTML = html;
    clearTimeout(confetti._t);
    confetti._t = setTimeout(function () { box.innerHTML = ''; }, 3200);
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
    $('#demo-banner').hidden = !state.settings.demoMode;
    if (ui.tab === 'frigo') renderFrigo();
    else if (ui.tab === 'recettes') renderRecettes();
    else if (ui.tab === 'favoris') renderFavoris();
    else if (ui.tab === 'bilan') renderBilan();
    updateTabBadges();
  }

  function renderHeader() {
    var lv = G.levelFor(state.xp);
    $('#header-level').innerHTML = '<button type="button" class="level-mini" data-action="goto" data-tab="bilan" ' +
      'aria-label="Niveau ' + (lv.index + 1) + ', ' + esc(lv.name) + ', ' + lv.xp + ' XP. Voir mon bilan">' +
      '<span class="level-mini-e" aria-hidden="true">' + lv.e + '</span>' +
      '<span class="level-mini-txt" aria-hidden="true"><b>' + esc(lv.name) + '</b><span class="xpbar"><span style="width:' + Math.round(lv.progress * 100) + '%"></span></span></span>' +
      '</button>';
  }

  function currentStats() {
    var st = G.stats(state.cookLog, REC.byId, state.settings.fastFoodPrice, todayKey());
    st.perfectWeeks = state.challenges.perfectWeeks.length;
    return st;
  }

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

  function renderBasicsSection(px) {
    px = px || '';
    return '<div class="section"><div class="card">' +
      '<div class="toggle-row"><div><h2 style="margin:0;font-size:1.1rem" id="' + px + 'basics-title">Basiques toujours dispo</h2>' +
      '<p class="muted small" style="margin:0">Jamais comptés comme manquants.</p></div>' +
      '<label class="switch"><input type="checkbox" data-action="toggle-basics" aria-labelledby="' + px + 'basics-title" ' + (state.basicsEnabled ? 'checked' : '') + '><span class="slider"></span></label></div>' +
      (state.basicsEnabled ?
        '<div class="chips" style="margin-top:10px">' + state.basics.map(function (id) {
          return '<span class="chip chip-basic"><span aria-hidden="true">' + ingEmoji(id) + '</span>' + esc(ingName(id)) +
            '<button type="button" class="chip-x" data-action="remove-basic" data-id="' + id + '" aria-label="Retirer ' + esc(ingName(id)) + ' des basiques">✕</button></span>';
        }).join('') + '</div>' +
        '<div class="search-box" style="margin-top:12px">' +
        '<label class="sr-only" for="' + px + 'basic-search">Ajouter un basique</label>' +
        '<span class="search-icon" aria-hidden="true">➕</span>' +
        '<input id="' + px + 'basic-search" class="input" type="text" autocomplete="off" placeholder="Ajouter un basique (ex. : ail, moutarde)" ' +
        'role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="' + px + 'basic-suggestions">' +
        '<ul id="' + px + 'basic-suggestions" class="suggestions" role="listbox" aria-label="Suggestions de basiques" hidden></ul></div>'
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

  function isFav(id) { return state.favorites.indexOf(id) !== -1; }
  function favToggle(id) {
    var r = REC.byId[id], on = isFav(id);
    return '<button type="button" class="fav-toggle" data-action="fav" data-id="' + id + '" aria-pressed="' + on + '" ' +
      'aria-label="' + (on ? 'Retirer ' + esc(r.name) + ' des favoris' : 'Ajouter ' + esc(r.name) + ' aux favoris') + '">' + (on ? '❤️' : '🤍') + '</button>';
  }
  function demoOn() { return !!state.settings.demoMode; }
  function demoLabel() { return '<span class="demo-label">🎭 ' + D.LABEL + '</span>'; }
  function demoRecipeLine(r) {
    var d = D.recipeStats(r.id);
    return '<div class="demo-line"><span>⭐ ' + d.rating.toFixed(1).replace('.', ',') + '/5 · ' + d.cooks + ' personnes l\'ont cuisinée</span>' + demoLabel() + '</div>';
  }
  function cardExtra(r) { return demoOn() ? demoRecipeLine(r) : ''; }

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

  function surpriseButton() {
    return '<button type="button" class="btn btn-surprise" data-action="surprise">🎲 Surprends-moi</button>';
  }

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

  function onRecipeOpened(r) {
    state.history = state.history.filter(function (h) { return h.id !== r.id; });
    state.history.unshift({ id: r.id, date: new Date().toISOString() });
    state.history = state.history.slice(0, 20);
    save();
  }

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

  function sheetTopRight(r) {
    var on = isFav(r.id);
    return '<button type="button" class="round-btn" data-action="fav" data-id="' + r.id + '" aria-pressed="' + on + '" aria-label="' +
      (on ? 'Retirer des favoris' : 'Ajouter aux favoris') + '">' + (on ? '❤️' : '🤍') + '</button>';
  }
  function sheetExtra(r) { return demoOn() ? demoRecipeLine(r) : ''; }
  function sheetActions(r, a) {
    var on = isFav(r.id);
    var missing = a.missingMain.concat(a.missingOptional);
    var inList = missing.length && missing.every(function (id) { return shoppingHas(id); });
    return cookedButton(r) +
      '<button type="button" class="btn btn-secondary btn-block" data-action="fav" data-id="' + r.id + '" aria-pressed="' + on + '">' +
      (on ? '❤️ Dans tes favoris' : '🤍 Ajouter aux favoris') + '</button>' +
      (a.missingMain.length ?
        '<button type="button" class="btn btn-secondary btn-block" data-action="add-missing"' + (inList ? ' disabled' : '') + '>' +
        (inList ? '✓ Manquants déjà dans ta liste' : '🛒 Ajouter les manquants à ma liste de courses (' + a.missingMain.length + ')') + '</button>' :
        '<p class="muted small" style="text-align:center;margin:0">🛒 Rien à acheter : tu as tous les ingrédients principaux !</p>') +
      shareButtons(r);
  }
  function cookedButton(r) {
    var n = state.cookLog.filter(function (c) { return c.id === r.id; }).length;
    return '<button type="button" class="btn btn-primary btn-block btn-cooked" data-action="cooked">🍽 J\'ai cuisiné ça !' +
      (n ? ' <span class="small">(déjà ' + n + ' fois)</span>' : '') + '</button>';
  }
  function shareButtons(r) {
    return '<button type="button" class="btn btn-ghost btn-block" data-action="challenge" data-id="' + r.id + '">🤝 Défier un ami avec cette recette</button>';
  }

  function closeSheet() {
    ui.sheetId = null;
    closeOverlay($('#sheet'));
    if (ui.pendingOnboarding) { ui.pendingOnboarding = false; openOnboarding(); }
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
    toast('C\'est prêt ! N\'oublie pas « J\'ai cuisiné ça ! » 😋');
    var b = $('#sheet [data-action="cooked"]'); if (b) b.focus();
  }

  /* =========================================================
     8. FAVORIS, HISTORIQUE, COURSES (lot 3) — BILAN (lot 4)
     ========================================================= */
  function renderFavoris() {
    var view = $('#view-favoris');
    var tabs = [
      { id: 'favoris', label: '❤️ Favoris', n: state.favorites.length },
      { id: 'historique', label: '🕓 Historique', n: 0 },
      { id: 'courses', label: '🛒 Courses', n: state.shopping.filter(function (x) { return !x.checked; }).length }
    ];
    view.innerHTML = '<div class="view-head"><h1 id="title-favoris">Mes favoris</h1>' +
      '<p>Tes coups de cœur, ce que tu as regardé et ta liste de courses.</p></div>' +
      subTabs('fav', tabs, ui.favTab) +
      '<div id="fav-panel" role="tabpanel" aria-labelledby="subtab-fav-' + ui.favTab + '" tabindex="0">' +
      (ui.favTab === 'favoris' ? renderFavList() : ui.favTab === 'historique' ? renderHistory() : renderShopping()) +
      '</div>';
    if (ui.favTab === 'courses') {
      bindAutocomplete($('#shop-search'), $('#shop-suggestions'), function (id) {
        addToShopping([id]); renderFavoris(); $('#shop-search').focus(); announce(ingName(id) + ' ajouté à la liste');
      }, function () { return new Set(state.shopping.map(function (x) { return x.id; })); });
    }
  }

  function subTabs(group, tabs, current) {
    return '<div class="subtabs" role="tablist" aria-label="Sections">' + tabs.map(function (t) {
      var sel = t.id === current;
      return '<button type="button" role="tab" class="subtab" id="subtab-' + group + '-' + t.id + '" aria-selected="' + sel + '" ' +
        'tabindex="' + (sel ? 0 : -1) + '" data-action="subtab" data-group="' + group + '" data-id="' + t.id + '">' +
        subLabel(t.label) + (t.n ? ' <span class="count-pill">' + t.n + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  // « 📊 Résumé » -> emoji et mot séparés (empilés sur petit écran)
  function subLabel(label) {
    var i = label.indexOf(' ');
    return '<span class="subtab-e" aria-hidden="true">' + label.slice(0, i) + '</span><span class="subtab-l">' + esc(label.slice(i + 1)) + '</span>';
  }

  function renderFavList() {
    if (!state.favorites.length) {
      return '<div class="empty"><span class="empty-emoji" aria-hidden="true">💛</span><h2>Pas encore de coup de cœur</h2>' +
        '<p>Touche le petit cœur 🤍 sur une recette pour la retrouver ici en un clin d\'œil.</p>' +
        '<button type="button" class="btn btn-primary" data-action="goto" data-tab="recettes">Découvrir des recettes</button></div>';
    }
    var f = fridgeSet(), b = basicsSet();
    return '<div class="recipe-grid">' + state.favorites.map(function (id) {
      var r = REC.byId[id];
      return recipeCard({ recipe: r, analysis: M.analyze(r, f, b) });
    }).join('') + '</div>';
  }

  function historyRow(entry, label) {
    var r = REC.byId[entry.id];
    if (!r) return '';
    return '<li class="list-row"><span class="list-emoji" aria-hidden="true">' + r.emoji + '</span>' +
      '<span class="list-main"><strong>' + esc(r.name) + '</strong><span class="muted small">' + label + ' le ' + formatDate(entry.date) + '</span></span>' +
      '<button type="button" class="btn btn-ghost btn-small" data-action="open-recipe" data-id="' + r.id + '" aria-label="Revoir ' + esc(r.name) + '">Revoir</button></li>';
  }

  function renderHistory() {
    var cooked = state.cookLog.slice().reverse();
    var html = '<div class="section" style="margin-top:0"><div class="section-title"><h2>Recettes cuisinées</h2></div>';
    html += cooked.length ? '<ul class="list">' + cooked.map(function (c) { return historyRow(c, '🍽 Cuisinée'); }).join('') + '</ul>' :
      '<p class="muted">Quand tu cliques sur « J\'ai cuisiné ça ! », la recette s\'ajoute ici avec la date. 👩‍🍳</p>';
    html += '</div><div class="section"><div class="section-title"><h2>Consultées récemment</h2>' +
      (state.history.length ? '<button type="button" class="link-btn" data-action="clear-history">Effacer</button>' : '') + '</div>';
    html += state.history.length ? '<ul class="list">' + state.history.map(function (h) { return historyRow(h, '👀 Vue'); }).join('') + '</ul>' :
      '<div class="empty"><span class="empty-emoji" aria-hidden="true">🕓</span><h2>Ton historique est tout neuf</h2><p>Les 20 dernières recettes que tu ouvres apparaîtront ici.</p></div>';
    return html + '</div>';
  }

  /* ---------- Liste de courses ---------- */
  function shoppingHas(id) { return state.shopping.some(function (x) { return x.id === id; }); }
  function addToShopping(ids, recipeId) {
    var added = 0;
    ids.forEach(function (id) {
      var item = state.shopping.filter(function (x) { return x.id === id; })[0];
      if (!item) { item = { id: id, checked: false, recipes: [] }; state.shopping.push(item); added++; }
      else if (item.checked) { item.checked = false; added++; }
      if (recipeId && item.recipes.indexOf(recipeId) === -1) item.recipes.push(recipeId);
    });
    save();
    updateTabBadges();
    return added;
  }

  function shoppingText() {
    var todo = state.shopping.filter(function (x) { return !x.checked; });
    var list = todo.length ? todo : state.shopping;
    return '🛒 Ma liste de courses Rest\'eco\n' + list.map(function (x) { return '• ' + ingName(x.id); }).join('\n');
  }

  function renderShopping() {
    var add = '<div class="search-box" style="margin-bottom:14px">' +
      '<label class="field-label" for="shop-search">Ajouter un article</label>' +
      '<span class="search-icon" aria-hidden="true" style="top:47px">➕</span>' +
      '<input id="shop-search" class="input" type="text" autocomplete="off" placeholder="Ex. : citron, lait…" role="combobox" ' +
      'aria-autocomplete="list" aria-expanded="false" aria-controls="shop-suggestions">' +
      '<ul id="shop-suggestions" class="suggestions" role="listbox" aria-label="Suggestions d\'articles" hidden></ul></div>';
    if (!state.shopping.length) {
      return add + '<div class="empty"><span class="empty-emoji" aria-hidden="true">🛒</span><h2>Ta liste est vide</h2>' +
        '<p>Dans une recette, touche « Ajouter les manquants à ma liste de courses » : tout arrive ici, sans doublon.</p></div>';
    }
    var groups = {};
    state.shopping.forEach(function (x) { var c = ING.byId[x.id].cat; (groups[c] = groups[c] || []).push(x); });
    var done = state.shopping.filter(function (x) { return x.checked; }).length;
    return add + ING.categories.filter(function (c) { return groups[c.id]; }).map(function (c) {
      return '<h3 class="shop-cat">' + c.e + ' ' + esc(c.name) + '</h3><ul class="list">' + groups[c.id].map(function (x) {
        var from = x.recipes.map(function (rid) { return REC.byId[rid] ? REC.byId[rid].name : ''; }).filter(Boolean);
        return '<li class="list-row shop-row' + (x.checked ? ' checked' : '') + '">' +
          '<label class="shop-label"><input type="checkbox" data-action="shop-check" data-id="' + x.id + '" ' + (x.checked ? 'checked' : '') + '>' +
          '<span class="list-emoji" aria-hidden="true">' + ingEmoji(x.id) + '</span>' +
          '<span class="list-main"><strong>' + esc(ingName(x.id)) + '</strong>' +
          (from.length ? '<span class="muted small">Pour : ' + esc(from.join(', ')) + '</span>' : '') + '</span></label>' +
          '<button type="button" class="chip-x" data-action="shop-remove" data-id="' + x.id + '" aria-label="Supprimer ' + esc(ingName(x.id)) + ' de la liste">✕</button></li>';
      }).join('') + '</ul>';
    }).join('') +
      '<div class="btn-row" style="margin-top:16px">' +
      '<button type="button" class="btn btn-primary" data-action="shop-copy">📋 Copier la liste</button>' +
      '<button type="button" class="btn btn-secondary" data-action="shop-share">📤 Partager</button>' +
      '</div><div class="btn-row" style="margin-top:10px">' +
      (done ? '<button type="button" class="btn btn-sage btn-small" data-action="shop-to-fridge">🧺 Ranger les ' + done + ' cochés dans mon frigo</button>' : '') +
      '<button type="button" class="btn btn-ghost btn-small" data-action="shop-clear">🗑 Tout effacer</button></div>';
  }

  function copyText(text) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        return Promise.resolve(ok);
      } catch (e) { return Promise.resolve(false); }
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
      }
    } catch (e) { /* on tente l'autre méthode */ }
    return fallback();
  }

  function renderBilan() {
    var view = $('#view-bilan');
    var tabs = bilanTabs();
    if (!tabs.some(function (t) { return t.id === ui.bilanTab; })) ui.bilanTab = 'resume';
    view.innerHTML = '<div class="view-head"><h1 id="title-bilan">Mon bilan</h1>' +
      '<p>Ton compteur anti-fast-food et tes progrès de chef.</p></div>' +
      subTabs('bilan', tabs, ui.bilanTab) +
      '<div id="bilan-panel" role="tabpanel" aria-labelledby="subtab-bilan-' + ui.bilanTab + '" tabindex="0">' +
      tabs.filter(function (t) { return t.id === ui.bilanTab; })[0].render() + '</div>';
  }

  function bilanTabs() {
    return [
      { id: 'resume', label: '📊 Résumé', render: renderBilanResume },
      { id: 'badges', label: '🏅 Badges', render: renderBadges },
      { id: 'passeport', label: '🛂 Passeport', render: renderPassport },
      { id: 'collection', label: '📚 Album', render: renderCollection }
    ];
  }

  function levelCard() {
    var lv = G.levelFor(state.xp);
    return '<div class="level-card">' +
      '<div class="level-e" aria-hidden="true">' + lv.e + '</div>' +
      '<div class="level-info"><p class="level-kicker">Niveau ' + (lv.index + 1) + ' / ' + G.LEVELS.length + '</p>' +
      '<h2>' + esc(lv.name) + '</h2>' +
      '<div class="xpbar xpbar-l" role="progressbar" aria-label="Progression vers le niveau suivant" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(lv.progress * 100) + '">' +
      '<span style="width:' + Math.round(lv.progress * 100) + '%"></span></div>' +
      '<p class="small" style="margin:6px 0 0"><strong>' + lv.xp + ' XP</strong>' +
      (lv.next ? ' · encore ' + lv.toNext + ' XP pour devenir <strong>' + esc(lv.next.name) + '</strong> ' + lv.next.e : ' · niveau maximum atteint, chapeau ! 👑') + '</p>' +
      '</div></div>';
  }

  function renderBilanResume() {
    var st = currentStats();
    var html = levelCard() +
      '<div class="stats-grid">' +
      statTile('🍽', st.meals, st.meals > 1 ? 'repas faits maison' : 'repas fait maison') +
      statTile('💶', euros(st.saved), 'économisés vs fast-food') +
      statTile('🌍', st.originCount, st.originCount > 1 ? 'cuisines du monde explorées' : 'cuisine du monde explorée') +
      statTile('🔥', st.streak, st.streak > 1 ? 'jours d\'affilée' : 'jour d\'affilée') +
      '</div>' +
      '<p class="muted small">Calcul : (prix d\'un menu fast-food, ' + euros(state.settings.fastFoodPrice) + ', moins le coût de la recette) × nombre de personnes. Modifiable dans les réglages ⚙️.</p>';
    if (!st.meals) {
      html += '<div class="empty"><span class="empty-emoji" aria-hidden="true">👩‍🍳</span><h2>Ton aventure commence ici</h2>' +
        '<p>Cuisine une recette puis touche « J\'ai cuisiné ça ! » : tes repas, tes économies et tes XP s\'afficheront ici.</p>' +
        '<button type="button" class="btn btn-primary" data-action="goto" data-tab="recettes">Trouver une recette</button></div>';
    }
    html += bilanExtra();
    html += bestRecipes();
    return html;
  }
  function bilanExtra() { return renderChallenges() + bilanFacts(); }
  function bilanFacts() { return factsBox() + (demoOn() ? demoCommunity() : ''); }

  /** Chiffres réels et sourcés sur le gaspillage alimentaire (voir README). */
  function factsBox() {
    return '<div class="facts-box"><h2>🌱 Pourquoi c\'est important</h2><ul>' +
      '<li>En France, environ <strong>10 millions de tonnes</strong> de nourriture sont perdues ou gaspillées chaque année, soit à peu près <strong>150 kg par habitant</strong>.</li>' +
      '<li>Leur valeur théorique est estimée à <strong>16 milliards d\'euros</strong> par an.</li>' +
      '<li>Leur production a émis <strong>15,3 millions de tonnes d\'équivalent CO₂</strong>, soit environ <strong>3 %</strong> des émissions du pays.</li>' +
      '</ul><p class="facts-source">Source : ADEME, « Pertes et gaspillages alimentaires : l\'état des lieux et leur gestion par étapes de la chaîne alimentaire », 2016.</p>' +
      '<p class="facts-cta">Chaque reste cuisiné, c\'est un petit pas qui compte. 💪</p></div>';
  }

  function demoCommunity() {
    var top = D.weekTop(REC.list, G.weekKey(), 5);
    var feed = D.feed(REC.list, todayKey(), 6);
    return '<div class="section demo-block"><div class="section-title"><h2>🏆 Recettes de la semaine</h2></div>' + demoLabel() +
      '<ol class="list" style="margin-top:8px">' + top.map(function (t, i) {
        return '<li class="list-row"><span class="rank" aria-hidden="true">' + (i + 1) + '</span><span class="list-emoji" aria-hidden="true">' + t.recipe.emoji + '</span>' +
          '<span class="list-main"><strong>' + esc(t.recipe.name) + '</strong><span class="small muted">' + t.cooks + ' fois cette semaine (fictif)</span></span>' +
          '<button type="button" class="btn btn-ghost btn-small" data-action="open-recipe" data-id="' + t.recipe.id + '" aria-label="Voir ' + esc(t.recipe.name) + '">Voir</button></li>';
      }).join('') + '</ol></div>' +
      '<div class="section demo-block"><div class="section-title"><h2>👀 Cuisiné récemment</h2></div>' + demoLabel() +
      '<ul class="list" style="margin-top:8px">' + feed.map(function (f) {
        return '<li class="list-row"><span class="list-emoji" aria-hidden="true">' + f.recipe.emoji + '</span>' +
          '<span class="list-main"><strong>' + esc(f.name) + ' a cuisiné ' + esc(f.recipe.name) + '</strong><span class="small muted">il y a ' + f.minutes + ' min · profil fictif</span></span></li>';
      }).join('') + '</ul></div>';
  }

  function renderChallenges() {
    ensureWeek();
    var ch = state.challenges;
    var daysLeft = 7 - ((new Date().getDay() + 6) % 7); // lundi = 7 jours, dimanche = 1
    var doneCount = ch.done.length;
    return '<div class="section"><div class="section-title"><h2>Défis de la semaine</h2>' +
      '<span class="muted small">' + (doneCount === ch.ids.length ? '🏆 Semaine parfaite !' : 'Encore ' + plural(daysLeft, 'jour')) + '</span></div>' +
      '<ul class="list challenges">' + ch.ids.map(function (id) {
        var pr = G.challengeProgress(id, state.cookLog, ch.week, REC.byId);
        var done = ch.done.indexOf(id) !== -1 || pr.done;
        return '<li class="list-row challenge' + (done ? ' done' : '') + '"><span class="list-emoji" aria-hidden="true">' + pr.challenge.e + '</span>' +
          '<span class="list-main"><strong>' + esc(pr.challenge.title) + '</strong>' +
          '<span class="xpbar" role="progressbar" aria-label="Progression du défi" aria-valuemin="0" aria-valuemax="' + pr.target + '" aria-valuenow="' + pr.value + '" style="margin:6px 0 2px">' +
          '<span style="width:' + Math.round(pr.value / pr.target * 100) + '%"></span></span>' +
          '<span class="small muted">' + pr.value + ' / ' + pr.target + (done ? ' · réussi ✓' : '') + '</span></span>' +
          '<span class="challenge-xp">' + (done ? '✓' : '+' + G.XP.CHALLENGE + ' XP') + '</span></li>';
      }).join('') + '</ul>' +
      '<p class="muted small">Réussis les 3 défis pour gagner le badge « Semaine parfaite » 🏆. Nouveaux défis chaque lundi.</p></div>';
  }

  function statTile(e, value, label) {
    return '<div class="stat"><span class="stat-e" aria-hidden="true">' + e + '</span><b>' + value + '</b><span>' + label + '</span></div>';
  }

  function starsText(n) { return '★'.repeat(n) + '<span style="opacity:.25">' + '★'.repeat(5 - n) + '</span>'; }

  function bestRecipes() {
    var ids = Object.keys(state.ratings).filter(function (id) { return REC.byId[id] && state.ratings[id].stars; });
    ids.sort(function (a, b) {
      var x = state.ratings[a], y = state.ratings[b];
      return (y.stars - x.stars) || ((y.again ? 1 : 0) - (x.again ? 1 : 0));
    });
    var html = '<div class="section"><div class="section-title"><h2>Tes meilleures recettes</h2></div>';
    if (!ids.length) return html + '<p class="muted">Note tes plats après les avoir cuisinés : ton top 5 apparaîtra ici. ⭐</p></div>';
    return html + '<ul class="list">' + ids.slice(0, 5).map(function (id, i) {
      var r = REC.byId[id], rt = state.ratings[id];
      return '<li class="list-row"><span class="rank" aria-hidden="true">' + (i + 1) + '</span><span class="list-emoji" aria-hidden="true">' + r.emoji + '</span>' +
        '<span class="list-main"><strong>' + esc(r.name) + '</strong><span class="stars" aria-label="' + rt.stars + ' étoiles sur 5">' + starsText(rt.stars) + '</span>' +
        (rt.again ? '<span class="small" style="color:var(--sage-ink);font-weight:700">↻ Tu la referais</span>' : '') + '</span>' +
        '<button type="button" class="btn btn-ghost btn-small" data-action="open-recipe" data-id="' + id + '" aria-label="Voir ' + esc(r.name) + '">Voir</button></li>';
    }).join('') + '</ul></div>';
  }

  function medal(s, big) {
    return '<span class="medal medal-' + (s.tier || 'locked') + (big ? ' medal-big' : '') + '" aria-hidden="true">' + s.badge.e + '</span>';
  }

  function renderBadges() {
    var status = G.badgeStatus(currentStats());
    var got = status.filter(function (s) { return s.level; }).length;
    return '<p class="result-count">' + got + ' / ' + status.length + ' badges débloqués · bronze → argent → or</p>' +
      '<div class="badge-grid">' + status.map(function (s) {
        var b = s.badge;
        var tierTxt = s.level ? (b.tiers.length === 1 ? 'Débloqué' : G.TIER_LABELS[s.tier]) : 'À débloquer';
        var val = b.metric === 'saved' ? Math.floor(s.value) : s.value;
        return '<div class="badge-card' + (s.level ? '' : ' locked') + '">' + medal(s) +
          '<h3>' + esc(b.name) + '</h3><p class="badge-tier">' + tierTxt + '</p>' +
          '<p class="small muted" style="margin:0 0 6px">' + esc(b.desc) + '</p>' +
          (s.next ? '<div class="xpbar" role="progressbar" aria-label="Progression ' + esc(b.name) + '" aria-valuemin="0" aria-valuemax="' + s.next + '" aria-valuenow="' + Math.min(val, s.next) + '">' +
            '<span style="width:' + Math.round(s.progress * 100) + '%"></span></div>' +
            '<p class="small" style="margin:4px 0 0">' + Math.min(val, s.next) + ' / ' + s.next + ' ' + esc(b.unit) + '</p>'
            : '<p class="small" style="margin:0;color:var(--sage-ink);font-weight:800">Palier maximum ✓</p>') +
          badgeShare(s) +
          '</div>';
      }).join('') + '</div>';
  }
  function badgeShare(s) {
    if (!s.level) return '';
    return '<button type="button" class="btn btn-ghost btn-small badge-share" data-action="share-badge" data-id="' + s.badge.id + '" aria-label="Partager le badge ' + esc(s.badge.name) + '">📤 Partager</button>';
  }

  function renderPassport() {
    var pp = G.passport(REC.list, state.cookLog, REC.byId);
    return '<div class="passport">' +
      '<div class="passport-head"><span aria-hidden="true">🛂</span><div><p class="level-kicker" style="color:var(--gold)">Passeport culinaire</p>' +
      '<h2>' + pp.unlocked + ' / ' + pp.total + ' origines explorées</h2></div></div>' +
      '<div class="xpbar" role="progressbar" aria-label="Origines explorées" aria-valuemin="0" aria-valuemax="' + pp.total + '" aria-valuenow="' + pp.unlocked + '" style="margin:0 0 14px">' +
      '<span style="width:' + Math.round(pp.unlocked / pp.total * 100) + '%"></span></div>' +
      '<ul class="stamps">' + pp.list.map(function (o, i) {
        var on = !!o.first;
        return '<li class="stamp' + (on ? ' on' : '') + '" style="--rot:' + ((i * 37) % 13 - 6) + 'deg">' +
          '<span class="stamp-flag" aria-hidden="true">' + o.flag + '</span>' +
          '<span class="stamp-name">' + esc(o.origin) + '</span>' +
          '<span class="stamp-date">' + (on ? 'Tamponné le ' + formatDate(o.first) : plural(o.recipes, 'recette') + ' à goûter') + '</span>' +
          '<span class="sr-only">' + (on ? ' — origine débloquée' : ' — pas encore débloquée') + '</span></li>';
      }).join('') + '</ul></div>' +
      (pp.unlocked ? '' : '<p class="muted" style="text-align:center;margin-top:12px">Cuisine une recette pour poser ton premier tampon ✈️</p>');
  }

  function renderCollection() {
    var col = G.collection(REC.list, REC.universes, state.cookLog);
    var html = '<div class="card card-white"><div class="section-title"><h2 style="font-size:1.2rem">Ton album de recettes</h2><b class="big-pct">' + col.pct + ' %</b></div>' +
      '<p class="muted small" style="margin:0 0 8px">' + col.got + ' recette' + (col.got > 1 ? 's' : '') + ' cuisinée' + (col.got > 1 ? 's' : '') + ' sur ' + col.total + '.</p>' +
      '<div class="xpbar" role="progressbar" aria-label="Album complété" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + col.pct + '"><span style="width:' + col.pct + '%"></span></div>' +
      '<div class="uni-progress">' + col.perUniverse.map(function (p) {
        return '<div><span class="small"><b>' + p.universe.e + ' ' + esc(p.universe.short) + '</b> · ' + p.got + '/' + p.total + ' (' + p.pct + ' %)</span>' +
          '<span class="xpbar" style="--bar:' + p.universe.color + '"><span style="width:' + p.pct + '%;background:' + p.universe.color + '"></span></span></div>';
      }).join('') + '</div></div>';
    REC.universes.forEach(function (u) {
      html += '<h3 class="shop-cat">' + u.e + ' ' + esc(u.name) + '</h3><div class="album">' +
        REC.list.filter(function (r) { return r.universe === u.id; }).map(function (r) {
          var n = col.cooked[r.id];
          return '<button type="button" class="album-item' + (n ? ' got' : '') + '" data-action="open-recipe" data-id="' + r.id + '" style="--c1:' + u.color + ';--c2:' + u.color2 + '" ' +
            'aria-label="' + esc(r.name) + (n ? ', cuisinée ' + n + ' fois' : ', pas encore cuisinée') + '">' +
            '<span class="album-e" aria-hidden="true">' + r.emoji + '</span>' +
            '<span class="album-name" aria-hidden="true">' + (n ? esc(r.name) : '? ? ?') + '</span></button>';
        }).join('') + '</div>';
    });
    return html;
  }

  /* ---------- « J'ai cuisiné ça ! » ---------- */
  function cookRecipe(r, persons) {
    var a = M.analyze(r, fridgeSet(), basicsSet());
    var today = todayKey();
    var before = G.levelFor(state.xp).index;
    var isNewOrigin = !state.cookLog.some(function (c) { return REC.byId[c.id].origin === r.origin; });
    var gain = G.cookXP(r, a.fromFridge.length, isNewOrigin, G.xpCooksOnDay(state.cookLog, today));
    var entry = { id: r.id, date: new Date().toISOString(), persons: persons, fromFridge: a.fromFridge.slice(), xp: gain.total, xpEligible: !gain.capped, newOrigin: isNewOrigin };
    state.cookLog.push(entry);
    state.xp += gain.total;
    var extra = afterCook(entry, r); // défis (lot 5)
    var after = G.levelFor(state.xp);
    var levelUp = after.index > before && after.index > state.levelSeen;
    if (after.index > state.levelSeen) state.levelSeen = after.index;
    var unlocked = G.newBadges(G.badgeStatus(currentStats()), state.badgesSeen);
    unlocked.forEach(function (s) { state.badgesSeen[s.badge.id] = s.level; });
    save();
    return { gain: gain, extra: extra, level: after, levelUp: levelUp, unlocked: unlocked,
      saved: G.savedFor(r.costPerPortion, persons, state.settings.fastFoodPrice) };
  }
  /** Met à jour les défis après un plat ; renvoie les bonus d'XP gagnés. */
  function afterCook() {
    ensureWeek();
    var ch = state.challenges, extra = [];
    ch.ids.forEach(function (id) {
      if (ch.done.indexOf(id) !== -1) return;
      var pr = G.challengeProgress(id, state.cookLog, ch.week, REC.byId);
      if (pr.done) {
        ch.done.push(id);
        state.xp += G.XP.CHALLENGE;
        extra.push({ label: 'Défi réussi : ' + pr.challenge.title, xp: G.XP.CHALLENGE });
      }
    });
    if (ch.done.length === ch.ids.length && ch.ids.length && ch.perfectWeeks.indexOf(ch.week) === -1) {
      ch.perfectWeeks.push(ch.week);
      extra.push({ label: '🏆 Semaine parfaite !', xp: 0 });
    }
    return extra;
  }

  /** Tire les 3 défis de la semaine en cours si besoin (chaque lundi). */
  function ensureWeek() {
    var wk = G.weekKey();
    if (state.challenges.week !== wk) {
      state.challenges.week = wk;
      state.challenges.ids = G.pickChallenges(wk);
      state.challenges.done = [];
      save();
    }
  }

  function showCookedModal(r, res) {
    var rt = state.ratings[r.id] || { stars: 0, again: false };
    var totalXP = res.gain.total + res.extra.reduce(function (s, x) { return s + x.xp; }, 0);
    var html = '<div class="cooked-head"><span class="cooked-e" aria-hidden="true">' + r.emoji + '</span>' +
      '<h2 id="modal-title">Bravo, chef ! 🎉</h2><p class="muted" style="margin:0">' + esc(r.name) + ' fait maison.</p></div>';
    if (res.levelUp) {
      html += '<div class="levelup" role="status"><span class="levelup-e" aria-hidden="true">' + res.level.e + '</span>' +
        '<div><strong>Niveau supérieur !</strong><br>Tu es maintenant <b>' + esc(res.level.name) + '</b>.</div>' + levelShare(res.level) + '</div>';
    }
    if (res.gain.capped) {
      html += '<p class="xp-capped">Tu as déjà cuisiné 3 plats aujourd\'hui : ta limite d\'XP du jour est atteinte. Ton plat compte quand même dans ton bilan 💪</p>';
    } else {
      html += '<ul class="xp-list">' + res.gain.parts.concat(res.extra).map(function (p) {
        return '<li><span>' + esc(p.label) + '</span><b>+' + p.xp + ' XP</b></li>';
      }).join('') + '<li class="xp-total"><span>Total</span><b>+' + totalXP + ' XP</b></li></ul>';
    }
    html += '<p class="saved-line">💶 Environ <strong>' + euros(res.saved) + '</strong> économisés par rapport au fast-food.</p>';
    res.unlocked.forEach(function (s) {
      html += '<div class="unlocked">' + medal(s, true) + '<div><strong>Badge débloqué !</strong><br>' + esc(s.badge.name) +
        (s.badge.tiers.length > 1 ? ' · ' + G.TIER_LABELS[s.tier] : '') + '</div>' + badgeShare(s) + '</div>';
    });
    html += '<fieldset class="rating"><legend>Ta note pour cette recette</legend><div class="stars-input">' +
      [1, 2, 3, 4, 5].map(function (n) {
        return '<input type="radio" name="stars" id="star-' + n + '" value="' + n + '" data-modal-change="stars"' + (rt.stars === n ? ' checked' : '') + '>' +
          '<label for="star-' + n + '" title="' + n + ' sur 5"><span aria-hidden="true">★</span><span class="sr-only">' + n + ' étoile' + (n > 1 ? 's' : '') + '</span></label>';
      }).join('') + '</div></fieldset>' +
      '<label class="check-line"><input type="checkbox" data-modal-change="again"' + (rt.again ? ' checked' : '') + '> Je la referais 🔁</label>' +
      '<div class="btn-row" style="margin-top:14px">' + cookedShare(r) +
      '<button type="button" class="btn btn-primary" data-modal="close" data-autofocus>Super !</button></div>';
    openModal(html, {
      stars: function (el) { saveRating(r.id, { stars: Number(el.value) }); },
      again: function (el) { saveRating(r.id, { again: el.checked }); }
    }, 'cooked-modal');
    if (res.levelUp || res.unlocked.length) confetti();
  }
  function levelShare() {
    return '<button type="button" class="btn btn-secondary btn-small" data-action="share-level">📤 Partager</button>';
  }
  function cookedShare(r) {
    return '<button type="button" class="btn btn-secondary" data-action="share-cooked" data-id="' + r.id + '">📸 Partager ma réussite</button>';
  }

  function saveRating(id, patch) {
    var cur = state.ratings[id] || { stars: 0, again: false };
    state.ratings[id] = Object.assign(cur, patch, { date: new Date().toISOString() });
    save();
  }

  /* ---------- Partage ---------- */
  function shareStory(opts, filename, text) {
    toast('Préparation de ton image… 🎨');
    return S.drawStory(opts).then(function (canvas) {
      window.RestecoApp.lastShareCanvas = canvas; // pour les tests
      return S.shareCanvas(canvas, filename, text);
    }).then(function (res) {
      if (res === 'downloaded') toast('Image téléchargée 📸 Publie-la où tu veux !');
      else if (res === 'shared') toast('Merci pour le partage ! 💛');
    }).catch(function () { toast('Impossible de créer l\'image sur cet appareil 😕'); });
  }

  function myStatsCards() {
    var st = currentStats(), lv = G.levelFor(state.xp);
    return [{ e: lv.e, value: lv.name, label: 'mon niveau' }, { e: '💶', value: euros(st.saved), label: 'économisés vs fast-food' }];
  }

  function shareCooked(id) {
    var r = REC.byId[id], u = universe(r.universe);
    return shareStory({ kicker: 'Fait maison ! 🎉', title: r.name, subtitle: r.flag + ' ' + r.origin + ' · ' + u.name,
      emoji: r.emoji, c1: u.color, c2: u.color2, stats: myStatsCards() },
    'resteco-' + r.id + '.png', 'J\'ai cuisiné « ' + r.name + ' » au lieu d\'aller au fast-food ! 🍳 #Resteco');
  }
  function shareLevel() {
    var lv = G.levelFor(state.xp), st = currentStats();
    return shareStory({ kicker: 'Niveau supérieur !', title: lv.name, subtitle: 'Niveau ' + (lv.index + 1) + ' sur ' + G.LEVELS.length + ' en cuisinant mes restes',
      emoji: lv.e, c1: '#A84E2F', c2: '#D9A03F', stats: [{ e: '🍽', value: String(st.meals), label: 'repas faits maison' }, { e: '💶', value: euros(st.saved), label: 'économisés' }] },
    'resteco-niveau.png', 'Je suis passé·e ' + lv.name + ' sur Rest\'eco ! 👩‍🍳');
  }
  function shareBadge(id) {
    var s0 = G.badgeStatus(currentStats()).filter(function (x) { return x.badge.id === id; })[0];
    if (!s0 || !s0.level) return;
    var tier = s0.badge.tiers.length > 1 ? ' · ' + G.TIER_LABELS[s0.tier] : '';
    return shareStory({ kicker: 'Badge débloqué !', title: s0.badge.name + tier, subtitle: s0.badge.desc,
      emoji: s0.badge.e, c1: '#5E6B45', c2: '#B5C48F', stats: myStatsCards() },
    'resteco-badge-' + id + '.png', 'Nouveau badge sur Rest\'eco : ' + s0.badge.name + tier + ' 🏅');
  }

  function challengeFriend(id) {
    var r = REC.byId[id];
    var url = S.recipeLink(id);
    var text = 'Je te défie de cuisiner « ' + r.name + ' » ! ' + r.emoji + ' ' + r.tagline;
    if (navigator.share) {
      navigator.share({ title: 'Défi Rest\'eco', text: text, url: url }).catch(function (e) {
        if (!e || e.name !== 'AbortError') copyText(text + '\n' + url).then(function (ok) { if (ok) toast('Lien du défi copié 📋'); });
      });
    } else {
      copyText(text + '\n' + url).then(function (ok) { toast(ok ? 'Lien du défi copié 📋 Envoie-le à un ami !' : url); });
    }
  }

  /* ---------- « Surprends-moi » ---------- */
  function surpriseCandidates() {
    return M.match(REC.list, fridgeSet(), basicsSet(), state.filters).filter(function (x) { return x.recipe.originality >= 4; });
  }

  function surprise(previousId) {
    var list = surpriseCandidates();
    if (!list.length) {
      openModal('<div class="cooked-head"><span class="cooked-e" aria-hidden="true">🎲</span><h2 id="modal-title">Pas de surprise… pour l\'instant</h2></div>' +
        '<p>Je n\'ai pas trouvé de recette très originale (niveau 4 ou 5) faisable avec ton frigo et tes filtres.</p>' +
        '<p class="muted">Ajoute quelques ingrédients ou assouplis tes filtres, et réessaie !</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-modal="fridge" data-autofocus>Compléter mon frigo</button>' +
        '<button type="button" class="btn btn-ghost" data-modal="close">Fermer</button></div>',
        { fridge: function () { closeModal(); setTab('frigo', { focus: true }); } });
      return;
    }
    var pool = list.length > 1 && previousId ? list.filter(function (x) { return x.recipe.id !== previousId; }) : list;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    var html = '<h2 id="modal-title" class="sr-only">Surprise !</h2>' +
      '<div class="roulette" aria-hidden="true"><span id="roulette-e">🎲</span></div>' +
      '<div id="surprise-reveal" class="surprise-reveal" hidden>' +
      '<p class="level-kicker" style="text-align:center">Ta surprise du jour</p>' +
      recipeCard(pick) +
      '<div class="btn-row" style="margin-top:14px;justify-content:center">' +
      '<button type="button" class="btn btn-primary" data-modal="open">Voir la recette</button>' +
      '<button type="button" class="btn btn-secondary" data-modal="again">🎲 Une autre</button></div></div>';
    openModal(html, {
      open: function () { closeModal(); openRecipe(pick.recipe.id); },
      again: function () { surprise(pick.recipe.id); }
    }, 'surprise-modal');
    // la carte dans la modale ne doit pas ouvrir la recette par son propre bouton
    var reveal = function () {
      var box = $('#surprise-reveal'), rl = $('.roulette');
      if (!box) return;
      if (rl) rl.hidden = true;
      box.hidden = false;
      box.classList.add('pop-in');
      var link = box.querySelector('.card-link'); if (link) link.setAttribute('data-modal', 'open');
      var b = box.querySelector('[data-modal="open"].btn'); if (b) b.focus();
      announce('Surprise : ' + pick.recipe.name);
    };
    if (reducedMotion()) { reveal(); return; }
    var emojis = REC.list.map(function (r) { return r.emoji; });
    var t0 = Date.now();
    var timer = setInterval(function () {
      var el = $('#roulette-e');
      if (!el) { clearInterval(timer); return; }
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      if (Date.now() - t0 > 1100) { clearInterval(timer); el.textContent = pick.recipe.emoji; setTimeout(reveal, 250); }
    }, 90);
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
      var inSettings = !!el.closest('#settings');
      state.basics = state.basics.filter(function (x) { return x !== id; });
      save(); refreshAfterBasics(); announce(ingName(id) + ' retiré des basiques');
      var nx = $((inSettings ? '#settings' : '#view-frigo') + ' [data-action="remove-basic"]') || $((inSettings ? '#set-' : '#') + 'basic-search');
      if (nx) nx.focus();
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
    fav: function (el) {
      var id = el.getAttribute('data-id');
      var on = isFav(id);
      var where = el.closest('#sheet') ? (el.closest('.sheet-top') ? '.sheet-top' : '.sheet-actions') : null;
      if (on) state.favorites = state.favorites.filter(function (x) { return x !== id; });
      else state.favorites.unshift(id);
      save();
      toast(on ? 'Retirée des favoris' : 'Ajoutée aux favoris ❤️');
      if (!$('#sheet').hidden) renderSheet();
      // met à jour les cœurs visibles sans tout réafficher
      $all('.fav-toggle[data-id="' + id + '"]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(!on)); b.textContent = !on ? '❤️' : '🤍';
        b.setAttribute('aria-label', (!on ? 'Retirer ' : 'Ajouter ') + REC.byId[id].name + (!on ? ' des favoris' : ' aux favoris'));
      });
      if (ui.tab === 'favoris' && $('#sheet').hidden) renderFavoris();
      if (where) { var again = $('#sheet ' + where + ' [data-action="fav"]'); if (again) again.focus(); }
    },
    'add-missing': function () {
      var r = REC.byId[ui.sheetId];
      var a = M.analyze(r, fridgeSet(), basicsSet());
      var n = addToShopping(a.missingMain, r.id);
      toast(n ? plural(n, 'article ajouté', 'articles ajoutés') + ' à ta liste 🛒' : 'Déjà dans ta liste 👍');
      renderSheet();
    },
    subtab: function (el) {
      var g = el.getAttribute('data-group'), id = el.getAttribute('data-id');
      if (g === 'fav') { ui.favTab = id; renderFavoris(); }
      else { ui.bilanTab = id; renderBilan(); }
      var t = $('#subtab-' + g + '-' + id); if (t) t.focus();
    },
    'clear-history': function () {
      confirmBox({ title: 'Effacer l\'historique ?', text: 'La liste des recettes consultées sera vidée (les recettes cuisinées restent).', ok: 'Effacer', danger: true,
        onOk: function () { state.history = []; save(); renderFavoris(); } });
    },
    'shop-remove': function (el) {
      var id = el.getAttribute('data-id');
      state.shopping = state.shopping.filter(function (x) { return x.id !== id; });
      save(); renderFavoris(); updateTabBadges(); announce(ingName(id) + ' supprimé de la liste');
      var first = $('#fav-panel .chip-x') || $('#shop-search'); if (first) first.focus();
    },
    'shop-copy': function () {
      copyText(shoppingText()).then(function (ok) { toast(ok ? 'Liste copiée 📋' : 'Impossible de copier automatiquement 😕'); });
    },
    'shop-share': function () {
      var text = shoppingText();
      if (navigator.share) {
        navigator.share({ title: 'Ma liste de courses', text: text }).catch(function (e) {
          if (!e || e.name !== 'AbortError') copyText(text).then(function (ok) { if (ok) toast('Liste copiée 📋'); });
        });
      } else {
        copyText(text).then(function (ok) { toast(ok ? 'Partage indisponible ici : liste copiée 📋' : 'Partage indisponible 😕'); });
      }
    },
    'shop-to-fridge': function () {
      var done = state.shopping.filter(function (x) { return x.checked; });
      done.forEach(function (x) { if (state.fridge.indexOf(x.id) === -1) state.fridge.push(x.id); });
      state.shopping = state.shopping.filter(function (x) { return !x.checked; });
      save(); renderFavoris(); updateTabBadges();
      toast(plural(done.length, 'ingrédient rangé', 'ingrédients rangés') + ' dans ton frigo 🧺');
    },
    'shop-clear': function () {
      confirmBox({ title: 'Effacer la liste ?', text: 'Tous les articles de ta liste de courses seront supprimés.', ok: 'Tout effacer', danger: true,
        onOk: function () { state.shopping = []; save(); renderFavoris(); updateTabBadges(); } });
    },
    cooked: function () {
      var r = REC.byId[ui.sheetId];
      if (!r) return;
      var res = cookRecipe(r, ui.sheetPersons);
      renderSheet();
      renderHeader();
      showCookedModal(r, res);
      if (!res.gain.capped) toast('+' + (res.gain.total + res.extra.reduce(function (s, x) { return s + x.xp; }, 0)) + ' XP', 'xp');
    },
    surprise: function () { surprise(); },
    'open-settings': function () { openSettings(); },
    'close-settings': function () { closeOverlay($('#settings')); },
    'replay-onboarding': function () { closeOverlay($('#settings')); openOnboarding(); },
    'onb-next': function () { ui.onbStep++; renderOnboarding(); },
    'onb-prev': function () { ui.onbStep--; renderOnboarding(); },
    'onb-done': function () { finishOnboarding(); },
    'reset-all': function () {
      confirmBox({
        title: 'Tout réinitialiser ?', danger: true, ok: 'Oui, tout effacer',
        text: 'Toutes tes données Rest\'eco seront effacées de cet appareil : frigo, favoris, historique, courses, XP, badges et réglages. Impossible de revenir en arrière.',
        onOk: function () {
          try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* rien */ }
          state = defaults();
          ensureWeek();
          closeOverlay($('#settings'));
          ui.favTab = 'favoris'; ui.bilanTab = 'resume'; ui.filtersOpen = false;
          setTab('frigo');
          toast('Toutes les données ont été effacées 🧼');
          openOnboarding();
        }
      });
    },
    challenge: function (el) { challengeFriend(el.getAttribute('data-id')); },
    'share-cooked': function (el) { shareCooked(el.getAttribute('data-id')); },
    'share-level': function () { shareLevel(); },
    'share-badge': function (el) { shareBadge(el.getAttribute('data-id')); },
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
    if (el.hasAttribute('data-modal')) return; // géré par la fenêtre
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
      var inSettings = !!el.closest('#settings');
      state.basicsEnabled = el.checked;
      save(); refreshAfterBasics();
      $((inSettings ? '#settings ' : '#view-frigo ') + '[data-action="toggle-basics"]').focus();
    } else if (changeHandlers[name]) {
      changeHandlers[name](el);
    }
  });
  var changeHandlers = {
    filter: readFilter,
    'set-price': function (el) {
      var v = parseFloat(String(el.value).replace(',', '.'));
      if (!isFinite(v) || v < 1 || v > 50) { toast('Indique un prix entre 1 et 50 €'); el.value = state.settings.fastFoodPrice; return; }
      state.settings.fastFoodPrice = Math.round(v * 100) / 100;
      save(); render(); toast('Prix du fast-food : ' + euros(state.settings.fastFoodPrice));
    },
    'toggle-demo': function (el) {
      state.settings.demoMode = el.checked;
      save(); render();
      toast(el.checked ? 'Mode démo activé 🎭 (données fictives)' : 'Mode démo désactivé');
    },
    'shop-check': function (el) {
      var item = state.shopping.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
      if (!item) return;
      item.checked = el.checked;
      save(); updateTabBadges();
      el.closest('.shop-row').classList.toggle('checked', el.checked);
      var id = item.id;
      renderFavoris();
      var again = $('#fav-panel input[data-id="' + id + '"]'); if (again) again.focus();
    }
  };
  document.addEventListener('input', function (e) {
    if (e.target.id === 'f-orig') readFilter(e.target);
  });

  document.addEventListener('keydown', function (e) {
    var st = e.target.closest && e.target.closest('.subtab');
    if (st && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var all = $all('.subtab', st.parentNode), i = all.indexOf(st);
      var next = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
      actions.subtab(next); e.preventDefault(); return;
    }
    if (e.key === 'Escape') {
      var top = topOverlay();
      if (!top) return;
      if (top.id === 'sheet') closeSheet();
      else if (top.id === 'cook') closeCook();
      else if (top.id === 'onboarding') return;
      else if (top.id === 'modal') closeModal();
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
  function bindBasicsAutocomplete(px) {
    px = px || '';
    bindAutocomplete($('#' + px + 'basic-search'), $('#' + px + 'basic-suggestions'), function (id) {
      if (state.basics.indexOf(id) === -1) { state.basics.push(id); save(); }
      refreshAfterBasics();
      var inp = $('#' + px + 'basic-search'); if (inp) inp.focus();
      announce(ingName(id) + ' ajouté aux basiques');
    }, function () { return new Set(state.basics); });
  }
  function refreshAfterBasics() {
    render();
    if (!$('#settings').hidden) renderSettings();
  }

  /* ---------- Réglages ---------- */
  function openSettings() {
    renderSettings();
    openOverlay($('#settings'));
  }

  function renderSettings() {
    var el = $('#settings');
    var scroll = el.scrollTop;
    el.innerHTML = '<div class="panel-inner">' +
      '<div class="panel-top"><h1 id="settings-title">Réglages</h1>' +
      '<button type="button" class="round-btn" data-action="close-settings" aria-label="Fermer les réglages" data-autofocus>✕</button></div>' +
      '<div class="card"><label class="field-label" for="set-price">💶 Prix moyen d\'un menu fast-food</label>' +
      '<div class="price-row"><input id="set-price" class="input" type="number" inputmode="decimal" min="1" max="50" step="0.5" value="' + state.settings.fastFoodPrice + '" data-action="set-price" aria-describedby="price-help"><span aria-hidden="true">€</span></div>' +
      '<p class="muted small" id="price-help" style="margin:6px 0 0">Sert à calculer l\'argent économisé dans « Mon bilan » (12 € par défaut).</p></div>' +
      renderBasicsSection('set-') +
      '<div class="card section"><div class="toggle-row"><div><h2 style="margin:0;font-size:1.1rem" id="demo-title">🎭 Mode démo communauté</h2>' +
      '<p class="muted small" style="margin:0">Pour une présentation : affiche des avis, un classement et un fil d\'activité <strong>fictifs</strong>, clairement signalés.</p></div>' +
      '<label class="switch"><input type="checkbox" data-action="toggle-demo" aria-labelledby="demo-title" ' + (state.settings.demoMode ? 'checked' : '') + '><span class="slider"></span></label></div></div>' +
      '<div class="card section"><h2 style="font-size:1.1rem">Aide</h2>' +
      '<button type="button" class="btn btn-secondary btn-block" data-action="replay-onboarding">👋 Revoir l\'accueil</button></div>' +
      '<div class="card section danger-zone"><h2 style="font-size:1.1rem">Zone sensible</h2>' +
      '<p class="muted small">Efface ton frigo, tes favoris, ton historique, ta liste de courses, tes XP et tes badges sur cet appareil.</p>' +
      '<button type="button" class="btn btn-danger btn-block" data-action="reset-all">🗑 Réinitialiser toutes les données</button></div>' +
      '<p class="muted small" style="text-align:center;margin-top:18px">Rest\'eco · format de données v' + DATA_VERSION + ' · tout reste sur ton appareil 🔒</p>' +
      '</div>';
    el.scrollTop = scroll;
    bindBasicsAutocomplete('set-');
  }

  /* ---------- Accueil (onboarding) ---------- */
  var ONBOARDING = [
    { e: '🧺', title: 'Dis-moi ce qu\'il te reste', text: 'Ajoute les ingrédients de ton frigo et de tes placards : une recherche ou quelques clics suffisent.' },
    { e: '🎛️', title: 'Choisis tes envies', text: 'Régime, temps, difficulté, niveau d\'originalité, nombre de personnes… je m\'adapte à toi.' },
    { e: '🍳', title: 'Cuisine un truc qui change', text: 'Des recettes du monde, de la street food maison et des idées futées. Gagne des XP, des badges et des tampons de passeport !' }
  ];

  function openOnboarding() {
    ui.onbStep = 0;
    renderOnboarding();
    openOverlay($('#onboarding'));
  }

  function renderOnboarding() {
    var i = ui.onbStep, st = ONBOARDING[i], last = i === ONBOARDING.length - 1;
    $('#onboarding').innerHTML = '<div class="onb-inner">' +
      '<div class="onb-top"><span class="brand-name">Rest\'eco</span>' +
      (last ? '' : '<button type="button" class="link-btn" data-action="onb-done">Passer</button>') + '</div>' +
      '<div class="onb-slide" aria-live="polite">' +
      '<div class="onb-illu" aria-hidden="true"><span>' + st.e + '</span></div>' +
      '<p class="level-kicker">Étape ' + (i + 1) + ' sur ' + ONBOARDING.length + '</p>' +
      '<h1 id="onb-title">' + esc(st.title) + '</h1>' +
      '<p class="onb-text">' + esc(st.text) + '</p>' +
      (i === 0 ? '<p class="onb-fact">🌱 En France, environ <strong>10 millions de tonnes</strong> de nourriture sont perdues ou gaspillées chaque année <span class="small">(ADEME, 2016)</span>. On s\'y met ensemble ?</p>' : '') +
      '</div>' +
      '<div class="onb-dots" aria-hidden="true">' + ONBOARDING.map(function (x, k) { return '<span class="' + (k === i ? 'on' : '') + '"></span>'; }).join('') + '</div>' +
      '<div class="onb-actions">' +
      (i > 0 ? '<button type="button" class="btn btn-ghost" data-action="onb-prev">←</button>' : '') +
      (last ? '<button type="button" class="btn btn-primary btn-block" data-action="onb-done" data-autofocus>C\'est parti ! 🚀</button>'
        : '<button type="button" class="btn btn-primary btn-block" data-action="onb-next" data-autofocus>Suivant</button>') +
      '</div></div>';
    var f = $('#onboarding [data-autofocus]'); if (f && !$('#onboarding').hidden) f.focus();
  }

  function finishOnboarding() {
    state.onboarded = true;
    save();
    closeOverlay($('#onboarding'));
    if (!state.fridge.length && ui.tab === 'frigo') { var inp = $('#ing-search'); if (inp) inp.focus(); }
  }

  /* ---------- Hors connexion (service worker) ---------- */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* pas grave : l'appli marche quand même */ });
    });
  }

  /** Ouvre une recette si l'adresse contient ?recette=id (lien « Défier un ami »). */
  function openFromLink() {
    var id = null;
    try { id = new URLSearchParams(location.search).get('recette'); } catch (e) { id = null; }
    if (!id) return false;
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* rien */ }
    if (!REC.byId[id]) { toast('Cette recette est introuvable 🤔'); return false; }
    openRecipe(id);
    toast('Un ami te lance un défi ! 🤝');
    return true;
  }

  function init() {
    ensureWeek();
    setTab('frigo');
    var fromLink = openFromLink();
    if (!state.onboarded) {
      if (fromLink) ui.pendingOnboarding = true; // affiché après la recette partagée
      else openOnboarding();
    }
    registerServiceWorker();
  }

  // Exposé pour les tests automatiques
  window.RestecoApp = { get state() { return state; }, save: save, load: load, migrate: migrate, sanitize: sanitize, defaults: defaults, DATA_VERSION: DATA_VERSION };

  init();
})();
