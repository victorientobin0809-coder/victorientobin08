/* Rest'eco : application (stockage, navigation, affichage) */
(function () {
  'use strict';

  var ING = window.RestecoIngredients;
  var REC = window.RestecoRecipes;
  var M = window.RestecoMatching;
  var G = window.RestecoGame;
  var S = window.RestecoShare;
  var D = window.RestecoDemo;
  var IC = window.RestecoIcons;
  var PH = window.RestecoPhotos || { recipes: {}, ingredients: {}, credits: [] };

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
      // version 2 : gamification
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
      // v1 vers v2 : le simple tableau « cooked » devient un journal avec l'XP recalculée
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
        toast('Sauvegarde impossible sur cet appareil. Tes données seront perdues à la fermeture.');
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
    sheetTab: 'ing',
    stepsDone: {},
    cookIndex: 0,
    lastFocus: [],
    favTab: 'favoris',
    bilanTab: 'resume',
    settingsPage: 'main'
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function plural(n, one, many) { return n + ' ' + (n > 1 ? (many || one + 's') : one); }
  function euros(x) { return (Math.round(x * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0€'; }
  function lcfirst(s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function todayKey(d) {
    d = d ? new Date(d) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function formatDate(iso) {
    try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
  }
  function universe(id) { return REC.universes.filter(function (u) { return u.id === id; })[0]; }
  function ingName(id) { return ING.byId[id] ? ING.byId[id].name : id; }
  function reducedMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function fridgeSet() { return new Set(state.fridge); }
  function basicsSet() { return new Set(state.basicsEnabled ? state.basics : []); }

  /* ---------- Icônes (Lucide, voir js/icons.js) ---------- */
  function ic(name, cls) { return IC.svg(name, cls); }

  /* ---------- Photos (images/ et js/photos.js) ---------- */
  function recipePhoto(r, cls, eager) {
    var p = PH.recipes[r.id];
    var inner = p ?
      '<img src="images/recipes/' + r.id + '-600.webp" srcset="images/recipes/' + r.id + '-600.webp 600w, images/recipes/' + r.id + '-1200.webp 1200w" ' +
      'sizes="(min-width: 960px) 600px, 100vw" width="1200" height="900" alt="" decoding="async"' + (eager ? '' : ' loading="lazy"') + '>' : '';
    // Le nom de la recette reste visible si la photo manque ou ne charge pas
    var mini = cls === 'ph-small' || cls === 'ph-square';
    var fallback = mini ? '<span class="ph-letter">' + esc(r.name.charAt(0)) + '</span>' :
      '<span class="ph-kicker">' + esc(r.origin) + '</span><span class="ph-name">' + esc(r.name) + '</span>';
    return '<div class="ph ' + (cls || '') + (p ? ' is-loading' : ' is-fallback') + '">' + inner +
      '<span class="ph-fallback" aria-hidden="true">' + fallback + '</span></div>';
  }
  function ingThumb(id) {
    var i = ING.byId[id];
    if (PH.ingredients[id]) {
      return '<span class="thumb is-loading"><img src="images/ingredients/' + id + '.webp" width="240" height="240" alt="" loading="lazy" decoding="async">' +
        '<span class="thumb-icon">' + ic(i.icon) + '</span></span>';
    }
    return '<span class="thumb is-fallback"><span class="thumb-icon">' + ic(i.icon) + '</span></span>';
  }
  // Fin du chargement d'une image : retire le squelette ou affiche le repli
  document.addEventListener('load', function (e) {
    var img = e.target;
    if (img.tagName === 'IMG' && img.parentNode && img.parentNode.classList) img.parentNode.classList.remove('is-loading');
  }, true);
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (img.tagName !== 'IMG' || !img.parentNode || !img.parentNode.classList) return;
    img.parentNode.classList.remove('is-loading');
    img.parentNode.classList.add('is-fallback');
    img.remove();
  }, true);

  /* ---------- Notifications ---------- */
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
      setTimeout(function () { el.remove(); }, 200);
    }, 2800);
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
   * Fenêtre générique : html du contenu et gestionnaires appelés par data-modal="nom".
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
      '<button type="button" class="btn btn-secondary" data-modal="cancel" data-autofocus>' + esc(opts.cancel || 'Annuler') + '</button>' +
      '</div>', { ok: function () { closeModal(); opts.onOk(); } }, 'modal-small');
  }

  /* ---------- Confettis (CSS, désactivés si mouvement réduit) ---------- */
  function confetti() {
    if (reducedMotion()) return;
    var box = $('#confetti');
    var colors = ['#A84E2F', '#C2603E', '#D9A03F', '#EADAC2', '#6B5A4E'];
    var html = '';
    for (var i = 0; i < 36; i++) {
      html += '<span style="left:' + Math.round(Math.random() * 100) + '%;background:' + colors[i % colors.length] +
        ';animation-delay:' + (Math.random() * .4).toFixed(2) + 's;animation-duration:' + (1.6 + Math.random() * 1).toFixed(2) + 's;' +
        'transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"></span>';
    }
    box.innerHTML = html;
    clearTimeout(confetti._t);
    confetti._t = setTimeout(function () { box.innerHTML = ''; }, 3000);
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
      'aria-label="Niveau ' + (lv.index + 1) + ', ' + esc(lv.name) + ', ' + lv.xp + '\u00a0XP. Ouvrir mon bilan">' +
      '<span class="level-mini-n" aria-hidden="true">' + (lv.index + 1) + '</span>' +
      '<span class="level-mini-txt" aria-hidden="true"><b>' + esc(lv.name) + '</b><span class="bar bar-s"><span style="width:' + Math.round(lv.progress * 100) + '%"></span></span></span>' +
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
      badge.setAttribute('aria-label', plural(n, 'article') + ' dans la liste de courses');
    } else if (badge) badge.remove();
  }

  function viewHead(id, title, sub) {
    return '<div class="view-head"><h1 id="' + id + '">' + esc(title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>';
  }

  /* =========================================================
     4. MON FRIGO
     ========================================================= */
  function renderFrigo() {
    var view = $('#view-frigo');
    var count = state.fridge.length;
    var nbRecipes = count ? M.match(REC.list, fridgeSet(), basicsSet(), state.filters).length : 0;

    view.innerHTML =
      viewHead('title-frigo', 'Mon frigo', 'Ajoute ce qu’il te reste. Les recettes possibles s’affichent dans l’onglet Recettes.') +
      '<div class="frigo-layout"><div class="frigo-main">' +
      // Recherche
      '<div class="field">' +
      '<label class="field-label" for="ing-search">Ajouter un ingrédient</label>' +
      '<div class="search-box">' + ic('search', 'search-icon') +
      '<input id="ing-search" class="input" type="text" autocomplete="off" spellcheck="false" ' +
      'placeholder="Courgette, spaghetti, crème fraîche" role="combobox" aria-autocomplete="list" ' +
      'aria-expanded="false" aria-controls="ing-suggestions">' +
      '<ul id="ing-suggestions" class="suggestions" role="listbox" aria-label="Suggestions d’ingrédients" hidden></ul>' +
      '</div></div>' +
      // Contenu du frigo
      '<section class="card fridge-box" aria-labelledby="fridge-title">' +
      '<div class="card-head"><h2 id="fridge-title">Dans mon frigo <span class="count">' + count + '</span></h2>' +
      (count ? '<button type="button" class="btn btn-text" data-action="clear-fridge">Vider</button>' : '') +
      '</div>' +
      (count ? '<div class="chips" id="fridge-chips">' + state.fridge.map(function (id) {
        return '<span class="chip" data-chip="' + id + '">' + esc(ingName(id)) +
          '<button type="button" class="chip-x" data-action="remove-ing" data-id="' + id + '" aria-label="Retirer ' + esc(ingName(id)) + '">' + ic('x') + '</button></span>';
      }).join('') + '</div>'
        : '<p class="muted">Ton frigo est vide. Cherche un ingrédient ou choisis-le dans les catégories.</p>') +
      '</section>' +
      (count ? '<div class="cta-sticky"><button type="button" class="btn btn-primary btn-block" data-action="goto" data-tab="recettes">' +
        (nbRecipes ? 'Voir les ' + plural(nbRecipes, 'recette') : 'Voir les recettes') + ic('arrow-right') + '</button></div>' : '') +
      // Basiques
      renderBasicsSection() +
      '</div><div class="frigo-side">' +
      // Ajout rapide par catégorie
      '<section class="section-block" aria-labelledby="quick-title"><h2 id="quick-title">Ajout rapide</h2>' +
      '<div class="cat-tabs" role="group" aria-label="Catégories d’ingrédients">' +
      ING.categories.map(function (c) {
        return '<button type="button" class="cat-tab" data-action="cat" data-cat="' + c.id + '" aria-pressed="' + (ui.cat === c.id) + '">' +
          ic(c.icon) + '<span>' + esc(c.name) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="ing-grid" id="ing-grid">' + renderIngGrid() + '</div></section>' +
      '</div></div>';

    bindAutocomplete($('#ing-search'), $('#ing-suggestions'), function (id) { addIngredient(id, true); }, fridgeSet);
    bindBasicsAutocomplete();
  }

  function renderIngGrid() {
    var f = fridgeSet();
    return ING.list.filter(function (i) { return i.cat === ui.cat; }).map(function (i) {
      var on = f.has(i.id);
      return '<button type="button" class="ing-btn" data-action="toggle-ing" data-id="' + i.id + '" aria-pressed="' + on + '">' +
        ingThumb(i.id) + '<span class="ing-btn-name">' + esc(i.name) + '</span>' +
        '<span class="ing-btn-check" aria-hidden="true">' + ic('check') + '</span></button>';
    }).join('');
  }

  function renderBasicsSection(px) {
    px = px || '';
    return '<section class="card basics" aria-labelledby="' + px + 'basics-title">' +
      '<div class="toggle-row"><div><h2 id="' + px + 'basics-title">Basiques toujours disponibles</h2>' +
      '<p class="muted small">Ces produits ne sont jamais comptés comme manquants.</p></div>' +
      '<label class="switch"><input type="checkbox" data-action="toggle-basics" aria-labelledby="' + px + 'basics-title" ' + (state.basicsEnabled ? 'checked' : '') + '><span class="slider"></span></label></div>' +
      (state.basicsEnabled ?
        '<div class="chips">' + state.basics.map(function (id) {
          return '<span class="chip chip-quiet">' + esc(ingName(id)) +
            '<button type="button" class="chip-x" data-action="remove-basic" data-id="' + id + '" aria-label="Retirer ' + esc(ingName(id)) + ' des basiques">' + ic('x') + '</button></span>';
        }).join('') + '</div>' +
        '<div class="search-box search-small">' +
        '<label class="sr-only" for="' + px + 'basic-search">Ajouter un basique</label>' + ic('plus', 'search-icon') +
        '<input id="' + px + 'basic-search" class="input" type="text" autocomplete="off" placeholder="Ajouter un basique\u00a0: ail, moutarde" ' +
        'role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="' + px + 'basic-suggestions">' +
        '<ul id="' + px + 'basic-suggestions" class="suggestions" role="listbox" aria-label="Suggestions de basiques" hidden></ul></div>'
        : '') +
      '</section>';
  }

  function addIngredient(id, fromSearch) {
    if (!ING.byId[id]) return;
    if (state.fridge.indexOf(id) !== -1) {
      toast(ingName(id) + ' est déjà dans ton frigo.');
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

  // Message lu par les lecteurs d'écran, sans notification visible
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
        list.innerHTML = '<li class="sugg-empty" role="option" aria-disabled="true">Aucun ingrédient ne correspond à «\u00a0' + esc(q) + '\u00a0».</li>';
      } else {
        list.innerHTML = results.map(function (r, i) {
          return '<li role="option" id="' + list.id + '-' + i + '" data-index="' + i + '" aria-selected="' + (i === active) + '">' +
            ingThumb(r.ingredient.id) +
            '<span class="sugg-main"><span class="sugg-name">' + esc(r.ingredient.name) + '</span>' +
            (r.via ? '<span class="sugg-via">' + esc(r.via) + '</span>' : '') + '</span>' +
            (owned.has(r.ingredient.id) ? '<span class="sugg-owned">Déjà ajouté</span>' : '') + '</li>';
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
        else toast('Cet ingrédient n’est pas encore dans la liste.');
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
    var html = '';
    for (var i = 1; i <= 5; i++) html += '<i' + (i <= n ? ' class="on"' : '') + '></i>';
    return '<span class="dots" role="img" aria-label="Originalité ' + n + ' sur 5">' + html + '</span>';
  }

  function missingText(a) {
    var n = a.missingMain.length;
    if (n === 0) return { full: true, text: 'Tout est dans ton frigo' };
    return { full: false, text: 'Il manque\u00a0: ' + a.missingMain.map(function (id) { return lcfirst(ingName(id)); }).join(', ') };
  }

  function recipeCard(item) {
    var r = item.recipe, a = item.analysis;
    var miss = a ? missingText(a) : null;
    return '<article class="recipe-card">' +
      '<div class="recipe-card-media">' + recipePhoto(r) + favToggle(r.id) + '</div>' +
      '<div class="recipe-card-body">' +
      '<h3>' + esc(r.name) + '</h3>' +
      '<p class="meta">' + r.totalTime + '\u00a0min<span class="sep" aria-hidden="true">·</span>' + REC.difficulties[r.difficulty] +
      '<span class="sep" aria-hidden="true">·</span>' + euros(r.costPerPortion) + ' par pers.</p>' +
      (miss ? '<p class="miss' + (miss.full ? ' full' : '') + '">' + (miss.full ? ic('check') : '') + esc(miss.text) + '</p>' : '') +
      cardExtra(r) +
      '</div>' +
      '<button type="button" class="card-link" data-action="open-recipe" data-id="' + r.id + '" aria-label="Voir la recette ' + esc(r.name) +
      (miss ? '. ' + esc(miss.text) : '') + '"></button>' +
      '</article>';
  }

  function isFav(id) { return state.favorites.indexOf(id) !== -1; }
  function favToggle(id) {
    var r = REC.byId[id], on = isFav(id);
    return '<button type="button" class="fav-toggle" data-action="fav" data-id="' + id + '" aria-pressed="' + on + '" ' +
      'aria-label="' + (on ? 'Retirer ' + esc(r.name) + ' des favoris' : 'Ajouter ' + esc(r.name) + ' aux favoris') + '">' + ic('heart') + '</button>';
  }
  function demoOn() { return !!state.settings.demoMode; }
  function demoLabel() { return '<span class="demo-label">' + D.LABEL + '</span>'; }
  function demoRecipeLine(r) {
    var d = D.recipeStats(r.id);
    return '<p class="demo-line">' + ic('star', 'filled') + d.rating.toFixed(1).replace('.', ',') + ' sur 5 · ' + d.cooks + '\u00a0personnes l’ont cuisinée ' + demoLabel() + '</p>';
  }
  function cardExtra(r) { return demoOn() ? demoRecipeLine(r) : ''; }

  function renderRecettes() {
    var view = $('#view-recettes');
    view.innerHTML = viewHead('title-recettes', 'Recettes', '<span id="recipes-sub"></span>') +
      renderRecipesToolbar() +
      '<div id="recipes-results"></div>';
    renderResults();
  }

  function emptyState(icon, title, text, button) {
    return '<div class="empty"><span class="empty-icon">' + ic(icon) + '</span><h2>' + esc(title) + '</h2>' +
      (text ? '<p>' + text + '</p>' : '') + (button || '') + '</div>';
  }

  function renderResults() {
    var box = $('#recipes-results');
    if (!box) return;
    var fridge = fridgeSet(), basics = basicsSet();
    $('#recipes-sub').textContent = state.fridge.length ? 'Classées selon les ' + plural(state.fridge.length, 'ingrédient') + ' de ton frigo.' : 'Remplis ton frigo pour voir les recettes possibles.';
    updateFilterCount();

    if (!state.fridge.length) {
      box.innerHTML = emptyState('refrigerator', 'Ton frigo est vide',
        'Ajoute quelques ingrédients pour voir les recettes possibles.',
        '<button type="button" class="btn btn-primary" data-action="goto" data-tab="frigo">Ajouter des ingrédients</button>');
      return;
    }

    var results = M.match(REC.list, fridge, basics, state.filters);
    if (!results.length) {
      var s = M.suggest(REC.list, fridge, basics, state.filters);
      box.innerHTML = '<div class="empty empty-left"><span class="empty-icon">' + ic('search') + '</span>' +
        '<h2>Aucune recette avec ces ingrédients</h2>' +
        '<p>Il manque plus de 2 ingrédients principaux à chaque recette. Voici ce qui en débloquerait\u00a0:</p>' +
        '<ul class="suggest-list">' +
        s.relax.map(function (x) {
          return '<li><span>Assouplir <strong>' + esc(lcfirst(x.label)) + '</strong>\u00a0: ' + plural(x.count, 'recette') + '</span>' +
            '<button type="button" class="btn btn-secondary btn-small" data-action="relax" data-key="' + x.key + '">Assouplir</button></li>';
        }).join('') +
        s.ingredients.map(function (x) {
          return '<li><span>Ajouter <strong>' + esc(lcfirst(ingName(x.id))) + '</strong>\u00a0: ' + plural(x.count, 'recette') + '</span>' +
            '<button type="button" class="btn btn-secondary btn-small" data-action="add-suggested" data-id="' + x.id + '">Ajouter au frigo</button></li>';
        }).join('') +
        (!s.relax.length && !s.ingredients.length ? '<li>Ajoute des produits de base comme des œufs, un oignon, des pâtes ou du riz.</li>' : '') +
        '</ul></div>';
      return;
    }

    var full = results.filter(function (x) { return !x.analysis.missingMain.length; }).length;
    box.innerHTML = '<p class="result-count" role="status">' + plural(results.length, 'recette') +
      (full ? ', dont ' + full + ' sans rien acheter' : '') + '</p>' +
      '<div class="recipe-grid">' + results.map(recipeCard).join('') + '</div>';
  }

  /* ---------- Filtres ---------- */
  var TIME_OPTIONS = [{ v: 15, l: '15\u00a0min max.' }, { v: 30, l: '30\u00a0min max.' }, { v: 60, l: '1\u00a0h max.' }, { v: 'any', l: 'Sans limite' }];
  var ORIG_LABELS = ['', 'Classique revisité', 'Un peu original', 'Original', 'Très original', 'Inattendu'];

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

  function optBox(type, name, value, label, checked, icon) {
    return '<label class="opt"><input type="' + type + '" name="' + name + '" value="' + value + '" data-action="filter" ' + (checked ? 'checked' : '') + '>' +
      '<span>' + (icon ? ic(icon) : '') + label + '</span></label>';
  }

  function origValueText(n) { return ORIG_LABELS[n] + (n > 1 ? ' et plus' : ', toutes les recettes'); }

  function renderRecipesToolbar() {
    var f = state.filters;
    return '<div class="recipes-toolbar">' +
      '<button type="button" class="btn btn-secondary" data-action="toggle-filters" aria-expanded="' + !!ui.filtersOpen + '" aria-controls="filters-panel">' +
      ic('sliders-horizontal') + 'Filtres <span class="count" id="filter-count" hidden></span>' + ic(ui.filtersOpen ? 'chevron-up' : 'chevron-down', 'chev') + '</button>' +
      surpriseButton() + '</div>' +
      '<div id="filters-panel" class="filters card"' + (ui.filtersOpen ? '' : ' hidden') + '>' +
      '<fieldset><legend>Régime</legend><div class="opts">' +
      REC.diets.map(function (d) { return optBox('checkbox', 'diets', d.id, d.name, f.diets.indexOf(d.id) !== -1); }).join('') +
      '</div></fieldset>' +
      '<fieldset><legend>Temps total</legend><div class="opts">' +
      TIME_OPTIONS.map(function (t) { return optBox('radio', 'time', t.v, t.l, String(f.time) === String(t.v)); }).join('') +
      '</div></fieldset>' +
      '<fieldset><legend>Difficulté</legend><div class="opts">' +
      [1, 2, 3].map(function (d) { return optBox('checkbox', 'difficulty', d, REC.difficulties[d], f.difficulty.indexOf(d) !== -1); }).join('') +
      '</div><p class="hint">Sans sélection, toutes les difficultés sont affichées.</p></fieldset>' +
      '<fieldset><legend><label for="f-orig">Originalité minimum</label></legend>' +
      '<input id="f-orig" class="range" type="range" min="1" max="5" step="1" value="' + f.originality + '" data-action="filter" name="originality" ' +
      'aria-valuetext="' + f.originality + ', ' + ORIG_LABELS[f.originality] + '">' +
      '<div class="range-labels" aria-hidden="true"><span>Classique</span><span>Inattendu</span></div>' +
      '<p class="range-value" id="orig-value">' + originalityDots(f.originality) + esc(origValueText(f.originality)) + '</p></fieldset>' +
      '<fieldset><legend>Nombre de personnes</legend>' +
      stepper('filter-persons', f.persons, 'f-persons') +
      '<p class="hint">Les quantités des recettes sont recalculées.</p></fieldset>' +
      '<fieldset><legend>Équipement disponible</legend><div class="opts">' +
      REC.equipment.map(function (e) { return optBox('checkbox', 'equipment', e.id, e.name, f.equipment.indexOf(e.id) !== -1, e.icon); }).join('') +
      '</div></fieldset>' +
      '<button type="button" class="btn btn-text" data-action="reset-filters">Réinitialiser les filtres</button>' +
      '</div>';
  }

  function stepper(action, value, outId) {
    return '<div class="stepper" role="group" aria-label="Nombre de personnes">' +
      '<button type="button" class="icon-btn icon-btn-line" data-action="' + action + '" data-delta="-1" aria-label="Une personne de moins"' + (value <= 1 ? ' disabled' : '') + '>' + ic('minus') + '</button>' +
      '<output' + (outId ? ' id="' + outId + '"' : '') + ' aria-live="polite">' + plural(value, 'personne') + '</output>' +
      '<button type="button" class="icon-btn icon-btn-line" data-action="' + action + '" data-delta="1" aria-label="Une personne de plus"' + (value >= 8 ? ' disabled' : '') + '>' + ic('plus') + '</button>' +
      '</div>';
  }

  function surpriseButton() {
    return '<button type="button" class="btn btn-secondary" data-action="surprise">' + ic('shuffle') + 'Surprends-moi</button>';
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
      el.setAttribute('aria-valuetext', f.originality + ', ' + ORIG_LABELS[f.originality]);
      $('#orig-value').innerHTML = originalityDots(f.originality) + esc(origValueText(f.originality));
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
    ui.sheetTab = 'ing';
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

  function equipmentText(r) {
    if (!r.equipment.length) return 'Sans cuisson';
    return r.equipment.map(function (e) { return REC.equipment.filter(function (x) { return x.id === e; })[0].name; }).join(', ');
  }

  function renderSheet() {
    var r = REC.byId[ui.sheetId];
    if (!r) return;
    var sheet = $('#sheet');
    var scroll = sheet.scrollTop;
    var a = M.analyze(r, fridgeSet(), basicsSet());
    var u = universe(r.universe);
    var p = ui.sheetPersons;
    var t = ui.sheetTab;

    sheet.innerHTML = '<div class="sheet-inner">' +
      '<div class="sheet-media">' + recipePhoto(r, 'ph-hero', true) +
      '<div class="sheet-top">' +
      '<button type="button" class="icon-btn icon-btn-float" data-action="close-sheet" aria-label="Fermer la recette" data-autofocus>' + ic('arrow-left') + '</button>' +
      sheetTopRight(r) +
      '</div></div>' +
      '<div class="sheet-content">' +
      '<p class="kicker">' + esc(u.name) + ' · ' + esc(r.origin) + '</p>' +
      '<h1 id="sheet-title">' + esc(r.name) + '</h1>' +
      '<p class="lead">' + esc(r.tagline) + '</p>' +
      '<ul class="key-info">' +
      '<li>' + ic('clock') + '<span><b>' + r.totalTime + '\u00a0min</b><small>' + (r.cookTime ? r.prepTime + '\u00a0min de préparation' : 'Sans cuisson') + '</small></span></li>' +
      '<li>' + ic('users') + '<span><b>' + plural(p, 'personne') + '</b><small>' + euros(r.costPerPortion) + ' par personne</small></span></li>' +
      '<li>' + ic('chef-hat') + '<span><b>' + REC.difficulties[r.difficulty] + '</b><small>' + esc(equipmentText(r)) + '</small></span></li>' +
      '</ul>' +
      '<div class="sheet-tags">' + originalityDots(r.originality) + '<span>' + esc(ORIG_LABELS[r.originality]) + '</span>' +
      r.diets.map(function (d) { var dd = REC.diets.filter(function (x) { return x.id === d; })[0]; return '<span class="tag">' + esc(dd.name) + '</span>'; }).join('') +
      '</div>' +
      sheetExtra(r) +
      '<div class="tabs" role="tablist" aria-label="Contenu de la recette">' +
      sheetTabButton('ing', 'Ingrédients', r.ingredients.length) + sheetTabButton('steps', 'Étapes', r.steps.length) + '</div>' +
      '<div id="sheet-panel" class="tab-panel" role="tabpanel" aria-labelledby="sheet-tab-' + t + '" tabindex="0">' +
      (t === 'ing' ? sheetIngredients(r, a, p) : sheetSteps(r)) + '</div>' +
      '<div class="notes">' +
      '<div class="note">' + ic('recycle') + '<div><h2>Anti-gaspi</h2><p>' + esc(r.why) + '</p></div></div>' +
      '<div class="note">' + ic('lightbulb') + '<div><h2>Astuce</h2><p>' + esc(r.tip) + '</p></div></div>' +
      '</div>' +
      '<div class="sheet-actions">' + sheetActions(r, a) + '</div>' +
      '</div></div>';
    sheet.scrollTop = scroll;
  }

  function sheetTabButton(id, label, n) {
    var sel = ui.sheetTab === id;
    return '<button type="button" role="tab" class="tab-btn" id="sheet-tab-' + id + '" aria-selected="' + sel + '" aria-controls="sheet-panel" ' +
      'tabindex="' + (sel ? 0 : -1) + '" data-action="sheet-tab" data-id="' + id + '">' + label + ' <span class="count">' + n + '</span></button>';
  }

  function sheetIngredients(r, a, p) {
    var have = new Set(a.have);
    var rows = r.ingredients.map(function (line) {
      var owned = have.has(line.id);
      var status = line.optional ? (owned ? 'Facultatif, dans ton frigo' : 'Facultatif') : (owned ? 'Dans ton frigo' : 'À acheter');
      var cls = owned ? 'owned' : (line.optional ? 'optional' : 'missing');
      return '<li class="' + cls + '">' + ingThumb(line.id) +
        '<span class="ing-name">' + esc(ingName(line.id)) + '<small>' + status + '</small></span>' +
        '<span class="ing-qty">' + esc(M.formatQty(line, p)) + '</span></li>';
    }).join('');
    var missing = a.missingMain;
    var inList = missing.length && missing.every(function (id) { return shoppingHas(id); });
    return '<div class="panel-head">' + stepper('persons', p) + '</div>' +
      '<ul class="ing-list">' + rows + '</ul>' +
      (state.basicsEnabled ? '<p class="hint">Le sel, le poivre et tes autres basiques sont considérés comme disponibles.</p>' : '') +
      (missing.length ?
        '<button type="button" class="btn btn-secondary btn-block" data-action="add-missing"' + (inList ? ' disabled' : '') + '>' + ic(inList ? 'check' : 'shopping-cart') +
        (inList ? 'Déjà dans ta liste de courses' : 'Ajouter ' + (missing.length > 1 ? 'les ' + missing.length + ' ingrédients manquants' : 'l’ingrédient manquant') + ' aux courses') + '</button>' :
        '<p class="ok-line">' + ic('check') + 'Tu as tous les ingrédients principaux.</p>');
  }

  function sheetSteps(r) {
    return '<div class="panel-head"><p class="muted small">Coche les étapes au fur et à mesure.</p>' +
      '<button type="button" class="btn btn-primary btn-small" data-action="cook-mode">' + ic('play') + 'Lancer la cuisson</button></div>' +
      '<ol class="steps">' + r.steps.map(function (s, i) {
        var done = !!ui.stepsDone[i];
        return '<li><label class="step-label' + (done ? ' done' : '') + '">' +
          '<input type="checkbox" data-action="step" data-index="' + i + '" ' + (done ? 'checked' : '') + '>' +
          '<span class="step-num" aria-hidden="true">' + (i + 1) + '</span>' +
          '<span class="step-text"><span class="sr-only">Étape ' + (i + 1) + '\u00a0: </span>' + esc(s) + '</span></label></li>';
      }).join('') + '</ol>';
  }

  function sheetTopRight(r) {
    var on = isFav(r.id);
    return '<button type="button" class="icon-btn icon-btn-float fav-float" data-action="fav" data-id="' + r.id + '" aria-pressed="' + on + '" aria-label="' +
      (on ? 'Retirer des favoris' : 'Ajouter aux favoris') + '">' + ic('heart') + '</button>';
  }
  function sheetExtra(r) { return demoOn() ? demoRecipeLine(r) : ''; }
  function sheetActions(r) {
    var on = isFav(r.id);
    return cookedButton(r) +
      '<div class="btn-row btn-row-fill">' +
      '<button type="button" class="btn btn-secondary" data-action="fav" data-id="' + r.id + '" aria-pressed="' + on + '">' + ic('heart', on ? 'filled' : '') +
      (on ? 'Dans tes favoris' : 'Ajouter aux favoris') + '</button>' +
      shareButtons(r) + '</div>';
  }
  function cookedButton(r) {
    var n = state.cookLog.filter(function (c) { return c.id === r.id; }).length;
    return '<button type="button" class="btn btn-primary btn-block btn-cooked" data-action="cooked">' + ic('circle-check') + 'J’ai cuisiné ce plat' +
      (n ? ' <span class="btn-note">' + (n > 1 ? n + ' fois déjà' : 'déjà 1 fois') + '</span>' : '') + '</button>';
  }
  function shareButtons(r) {
    return '<button type="button" class="btn btn-secondary" data-action="challenge" data-id="' + r.id + '">' + ic('send') + 'Défier un ami</button>';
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

  var WAKE_TEXT = 'L’écran reste allumé pendant la cuisson.';
  function paintWake(ok) {
    var el = $('#cook-wake');
    if (el) el.innerHTML = ok ? ic('sun') + WAKE_TEXT : '';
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
      '<button type="button" class="icon-btn" data-action="close-cook" aria-label="Quitter le mode cuisson" data-autofocus>' + ic('x') + '</button>' +
      '<div class="bar cook-progress" role="progressbar" aria-label="Progression" aria-valuemin="1" aria-valuemax="' + n + '" aria-valuenow="' + (i + 1) + '"><span style="width:' + ((i + 1) / n * 100) + '%"></span></div>' +
      '<span class="cook-count">' + (i + 1) + ' sur ' + n + '</span></div>' +
      '<div class="cook-body" aria-live="polite">' +
      '<p class="kicker">' + esc(r.name) + '</p>' +
      '<p class="cook-step-num">Étape ' + (i + 1) + '</p>' +
      '<p class="cook-text">' + esc(r.steps[i]) + '</p></div>' +
      '<p class="cook-wake" id="cook-wake">' + (wakeLock ? ic('sun') + WAKE_TEXT : '') + '</p>' +
      '<div class="cook-nav">' +
      '<button type="button" class="btn btn-secondary" data-action="cook-prev"' + (i === 0 ? ' disabled' : '') + '>' + ic('arrow-left') + 'Précédente</button>' +
      (last ? '<button type="button" class="btn btn-primary" data-action="cook-done">Terminer' + ic('check') + '</button>'
        : '<button type="button" class="btn btn-primary" data-action="cook-next">Suivante' + ic('arrow-right') + '</button>') +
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
    toast('Cuisson terminée. Enregistre ton plat pour gagner de l’XP.');
    var b = $('#sheet [data-action="cooked"]'); if (b) b.focus();
  }

  /* =========================================================
     8. FAVORIS, HISTORIQUE, COURSES
     ========================================================= */
  function renderFavoris() {
    var view = $('#view-favoris');
    var tabs = [
      { id: 'favoris', label: 'Favoris', icon: 'heart', n: state.favorites.length },
      { id: 'historique', label: 'Historique', icon: 'history', n: 0 },
      { id: 'courses', label: 'Courses', icon: 'shopping-cart', n: state.shopping.filter(function (x) { return !x.checked; }).length }
    ];
    view.innerHTML = viewHead('title-favoris', 'Favoris', 'Tes recettes enregistrées, ton historique et ta liste de courses.') +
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
        ic(t.icon) + '<span class="subtab-l">' + esc(t.label) + '</span>' + (t.n ? '<span class="count">' + t.n + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function renderFavList() {
    if (!state.favorites.length) {
      return emptyState('heart', 'Aucun favori pour l’instant',
        'Touche le cœur sur une recette pour l’enregistrer ici.',
        '<button type="button" class="btn btn-primary" data-action="goto" data-tab="recettes">Voir les recettes</button>');
    }
    var f = fridgeSet(), b = basicsSet();
    return '<div class="recipe-grid">' + state.favorites.map(function (id) {
      var r = REC.byId[id];
      return recipeCard({ recipe: r, analysis: M.analyze(r, f, b) });
    }).join('') + '</div>';
  }

  function listThumb(r) { return '<span class="list-thumb">' + recipePhoto(r, 'ph-small') + '</span>'; }

  function historyRow(entry, label) {
    var r = REC.byId[entry.id];
    if (!r) return '';
    return '<li class="list-row">' + listThumb(r) +
      '<span class="list-main"><strong>' + esc(r.name) + '</strong><span class="muted small">' + label + ' le ' + formatDate(entry.date) + '</span></span>' +
      '<button type="button" class="btn btn-text" data-action="open-recipe" data-id="' + r.id + '" aria-label="Revoir ' + esc(r.name) + '">Revoir</button></li>';
  }

  function renderHistory() {
    var cooked = state.cookLog.slice().reverse();
    var html = '<section class="section-block"><h2>Recettes cuisinées</h2>';
    html += cooked.length ? '<ul class="list">' + cooked.map(function (c) { return historyRow(c, 'Cuisinée'); }).join('') + '</ul>' :
      '<p class="muted">Les plats que tu enregistres avec «\u00a0J’ai cuisiné ce plat\u00a0» apparaissent ici, avec la date.</p>';
    html += '</section><section class="section-block"><div class="section-title"><h2>Consultées récemment</h2>' +
      (state.history.length ? '<button type="button" class="btn btn-text" data-action="clear-history">Effacer</button>' : '') + '</div>';
    html += state.history.length ? '<ul class="list">' + state.history.map(function (h) { return historyRow(h, 'Consultée'); }).join('') + '</ul>' :
      '<p class="muted">Les 20 dernières recettes ouvertes apparaissent ici.</p>';
    return html + '</section>';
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
    return 'Liste de courses Rest’eco\n' + list.map(function (x) { return '- ' + ingName(x.id); }).join('\n');
  }

  function renderShopping() {
    var add = '<div class="field">' +
      '<label class="field-label" for="shop-search">Ajouter un article</label>' +
      '<div class="search-box">' + ic('plus', 'search-icon') +
      '<input id="shop-search" class="input" type="text" autocomplete="off" placeholder="Citron, lait" role="combobox" ' +
      'aria-autocomplete="list" aria-expanded="false" aria-controls="shop-suggestions">' +
      '<ul id="shop-suggestions" class="suggestions" role="listbox" aria-label="Suggestions d’articles" hidden></ul></div></div>';
    if (!state.shopping.length) {
      return add + emptyState('shopping-cart', 'Ta liste est vide',
        'Dans une recette, touche «\u00a0Ajouter aux courses\u00a0»\u00a0: les ingrédients manquants arrivent ici, sans doublon.');
    }
    var groups = {};
    state.shopping.forEach(function (x) { var c = ING.byId[x.id].cat; (groups[c] = groups[c] || []).push(x); });
    var done = state.shopping.filter(function (x) { return x.checked; }).length;
    return add + ING.categories.filter(function (c) { return groups[c.id]; }).map(function (c) {
      return '<h3 class="group-title">' + esc(c.name) + '</h3><ul class="list">' + groups[c.id].map(function (x) {
        var from = x.recipes.map(function (rid) { return REC.byId[rid] ? REC.byId[rid].name : ''; }).filter(Boolean);
        return '<li class="list-row shop-row' + (x.checked ? ' checked' : '') + '">' +
          '<label class="shop-label"><input type="checkbox" data-action="shop-check" data-id="' + x.id + '" ' + (x.checked ? 'checked' : '') + '>' +
          '<span class="list-main"><strong>' + esc(ingName(x.id)) + '</strong>' +
          (from.length ? '<span class="muted small">Pour ' + esc(from.join(', ')) + '</span>' : '') + '</span></label>' +
          '<button type="button" class="icon-btn" data-action="shop-remove" data-id="' + x.id + '" aria-label="Supprimer ' + esc(ingName(x.id)) + ' de la liste">' + ic('x') + '</button></li>';
      }).join('') + '</ul>';
    }).join('') +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-primary" data-action="shop-copy">' + ic('copy') + 'Copier la liste</button>' +
      '<button type="button" class="btn btn-secondary" data-action="shop-share">' + ic('share-2') + 'Partager</button>' +
      '</div><div class="btn-row">' +
      (done ? '<button type="button" class="btn btn-secondary btn-small" data-action="shop-to-fridge">' + ic('refrigerator') + 'Ranger ' + plural(done, 'article coché', 'articles cochés') + ' dans le frigo</button>' : '') +
      '<button type="button" class="btn btn-text" data-action="shop-clear">Tout effacer</button></div>';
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

  /* =========================================================
     9. MON BILAN
     ========================================================= */
  function renderBilan() {
    var view = $('#view-bilan');
    var tabs = bilanTabs();
    if (!tabs.some(function (t) { return t.id === ui.bilanTab; })) ui.bilanTab = 'resume';
    view.innerHTML = viewHead('title-bilan', 'Mon bilan', 'Tes repas faits maison, tes économies et ta progression.') +
      subTabs('bilan', tabs, ui.bilanTab) +
      '<div id="bilan-panel" role="tabpanel" aria-labelledby="subtab-bilan-' + ui.bilanTab + '" tabindex="0">' +
      tabs.filter(function (t) { return t.id === ui.bilanTab; })[0].render() + '</div>';
  }

  function bilanTabs() {
    return [
      { id: 'resume', label: 'Résumé', icon: 'chart-column', render: renderBilanResume },
      { id: 'badges', label: 'Badges', icon: 'award', render: renderBadges },
      { id: 'passeport', label: 'Passeport', icon: 'stamp', render: renderPassport },
      { id: 'collection', label: 'Album', icon: 'book-open', render: renderCollection }
    ];
  }

  function levelCard() {
    var lv = G.levelFor(state.xp);
    var pct = Math.round(lv.progress * 100);
    return '<section class="card level-card" aria-labelledby="level-title">' +
      '<div class="level-n" aria-hidden="true">' + (lv.index + 1) + '</div>' +
      '<div class="level-info"><p class="kicker">Niveau ' + (lv.index + 1) + ' sur ' + G.LEVELS.length + '</p>' +
      '<h2 id="level-title">' + esc(lv.name) + '</h2>' +
      '<div class="bar" role="progressbar" aria-label="Progression vers le niveau suivant" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
      '<span style="width:' + pct + '%"></span></div>' +
      '<p class="small"><strong>' + lv.xp + '\u00a0XP</strong>' +
      (lv.next ? '. Encore ' + lv.toNext + '\u00a0XP pour le niveau ' + esc(lv.next.name) + '.' : '. Niveau maximum atteint.') + '</p>' +
      '</div></section>';
  }

  function renderBilanResume() {
    var st = currentStats();
    var html = levelCard() +
      '<div class="stats-grid">' +
      statTile('cooking-pot', st.meals, st.meals > 1 ? 'repas faits maison' : 'repas fait maison') +
      statTile('piggy-bank', euros(st.saved), 'économisés par rapport au fast-food') +
      statTile('globe', st.originCount, st.originCount > 1 ? 'origines cuisinées' : 'origine cuisinée') +
      statTile('calendar-check', st.streak, st.streak > 1 ? 'jours d’affilée' : 'jour d’affilée') +
      '</div>' +
      '<p class="hint">Économie par plat\u00a0: prix d’un menu fast-food (' + euros(state.settings.fastFoodPrice) + ') moins le coût de la recette, multiplié par le nombre de personnes. Le prix se modifie dans les réglages.</p>';
    if (!st.meals) {
      html += emptyState('chef-hat', 'Aucun plat enregistré',
        'Après avoir cuisiné, touche «\u00a0J’ai cuisiné ce plat\u00a0» dans la recette. Tes repas, tes économies et ton XP s’afficheront ici.',
        '<button type="button" class="btn btn-primary" data-action="goto" data-tab="recettes">Voir les recettes</button>');
    }
    html += bilanExtra();
    html += bestRecipes();
    return html;
  }
  function bilanExtra() { return renderChallenges() + bilanFacts(); }
  function bilanFacts() { return factsBox() + (demoOn() ? demoCommunity() : ''); }

  /** Chiffres réels et sourcés sur le gaspillage alimentaire (voir README). */
  function factsBox() {
    return '<section class="card facts-box" aria-labelledby="facts-title"><h2 id="facts-title">Le gaspillage alimentaire en France</h2><ul>' +
      '<li><b>10 millions de tonnes</b> de nourriture perdues ou gaspillées chaque année, soit environ 150\u00a0kg par habitant.</li>' +
      '<li><b>16 milliards d’euros</b> par an de valeur théorique.</li>' +
      '<li><b>15,3 millions de tonnes</b> d’équivalent CO₂ émises pour produire cette nourriture, soit environ 3\u00a0% des émissions du pays.</li>' +
      '</ul><p class="source">Source\u00a0: ADEME, «\u00a0Pertes et gaspillages alimentaires\u00a0: l’état des lieux et leur gestion par étapes de la chaîne alimentaire\u00a0», 2016.</p></section>';
  }

  function demoCommunity() {
    var top = D.weekTop(REC.list, G.weekKey(), 5);
    var feed = D.feed(REC.list, todayKey(), 6);
    return '<section class="section-block demo-block"><div class="section-title"><h2>Recettes de la semaine</h2>' + demoLabel() + '</div>' +
      '<ol class="list">' + top.map(function (t, i) {
        return '<li class="list-row"><span class="rank" aria-hidden="true">' + (i + 1) + '</span>' + listThumb(t.recipe) +
          '<span class="list-main"><strong>' + esc(t.recipe.name) + '</strong><span class="small muted">' + t.cooks + ' fois cette semaine</span></span>' +
          '<button type="button" class="btn btn-text" data-action="open-recipe" data-id="' + t.recipe.id + '" aria-label="Voir ' + esc(t.recipe.name) + '">Voir</button></li>';
      }).join('') + '</ol></section>' +
      '<section class="section-block demo-block"><div class="section-title"><h2>Cuisiné récemment</h2>' + demoLabel() + '</div>' +
      '<ul class="list">' + feed.map(function (f) {
        return '<li class="list-row">' + listThumb(f.recipe) +
          '<span class="list-main"><strong>' + esc(f.name) + ' a cuisiné ' + esc(f.recipe.name) + '</strong><span class="small muted">Il y a ' + f.minutes + '\u00a0min, profil fictif</span></span></li>';
      }).join('') + '</ul></section>';
  }

  function renderChallenges() {
    ensureWeek();
    var ch = state.challenges;
    var daysLeft = 7 - ((new Date().getDay() + 6) % 7); // lundi = 7 jours, dimanche = 1
    var doneCount = ch.done.length;
    return '<section class="section-block" aria-labelledby="challenges-title"><div class="section-title"><h2 id="challenges-title">Défis de la semaine</h2>' +
      '<span class="muted small">' + (doneCount === ch.ids.length ? 'Semaine parfaite' : plural(daysLeft, 'jour restant', 'jours restants')) + '</span></div>' +
      '<ul class="list challenges">' + ch.ids.map(function (id) {
        var pr = G.challengeProgress(id, state.cookLog, ch.week, REC.byId);
        var done = ch.done.indexOf(id) !== -1 || pr.done;
        return '<li class="list-row challenge' + (done ? ' done' : '') + '"><span class="list-icon">' + ic(done ? 'check' : pr.challenge.icon) + '</span>' +
          '<span class="list-main"><strong>' + esc(pr.challenge.title) + '</strong>' +
          '<span class="bar" role="progressbar" aria-label="Progression du défi" aria-valuemin="0" aria-valuemax="' + pr.target + '" aria-valuenow="' + pr.value + '">' +
          '<span style="width:' + Math.round(pr.value / pr.target * 100) + '%"></span></span>' +
          '<span class="small muted">' + pr.value + ' sur ' + pr.target + (done ? ', réussi' : '') + '</span></span>' +
          '<span class="challenge-xp">' + (done ? 'Réussi' : '+' + G.XP.CHALLENGE + '\u00a0XP') + '</span></li>';
      }).join('') + '</ul>' +
      '<p class="hint">Réussis les 3 défis pour obtenir le badge Semaine parfaite. Nouveaux défis chaque lundi.</p></section>';
  }

  function statTile(icon, value, label) {
    return '<div class="stat">' + ic(icon) + '<b>' + value + '</b><span>' + label + '</span></div>';
  }

  function starsHtml(n) {
    var html = '';
    for (var i = 1; i <= 5; i++) html += ic('star', i <= n ? 'filled' : '');
    return html;
  }

  function bestRecipes() {
    var ids = Object.keys(state.ratings).filter(function (id) { return REC.byId[id] && state.ratings[id].stars; });
    ids.sort(function (a, b) {
      var x = state.ratings[a], y = state.ratings[b];
      return (y.stars - x.stars) || ((y.again ? 1 : 0) - (x.again ? 1 : 0));
    });
    var html = '<section class="section-block"><h2>Tes meilleures recettes</h2>';
    if (!ids.length) return html + '<p class="muted">Note tes plats après les avoir cuisinés. Tes 5 préférés apparaîtront ici.</p></section>';
    return html + '<ul class="list">' + ids.slice(0, 5).map(function (id, i) {
      var r = REC.byId[id], rt = state.ratings[id];
      return '<li class="list-row"><span class="rank" aria-hidden="true">' + (i + 1) + '</span>' + listThumb(r) +
        '<span class="list-main"><strong>' + esc(r.name) + '</strong><span class="stars" role="img" aria-label="' + rt.stars + ' étoiles sur 5">' + starsHtml(rt.stars) + '</span>' +
        (rt.again ? '<span class="small muted">Tu la referais</span>' : '') + '</span>' +
        '<button type="button" class="btn btn-text" data-action="open-recipe" data-id="' + id + '" aria-label="Voir ' + esc(r.name) + '">Voir</button></li>';
    }).join('') + '</ul></section>';
  }

  /* ---------- Médailles et tampons dessinés en SVG ---------- */
  var TIER_COLORS = { bronze: '#A8693F', argent: '#7D858C', or: '#B8862B' };
  function medal(s, big) {
    var size = big ? 72 : 64;
    var on = !!s.tier;
    var fill = on ? TIER_COLORS[s.tier] : '#EADAC2';
    var ink = on ? '#FFFFFF' : '#6B5A4E';
    return '<svg class="medal" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="30" fill="' + fill + '"/>' +
      '<circle cx="32" cy="32" r="25" fill="none" stroke="' + ink + '" stroke-opacity="' + (on ? '.45' : '.35') + '" stroke-width="1.5"/>' +
      (on && s.badge.tiers.length > 1 ? tierPips(s.level, ink) : '') +
      '<svg x="20" y="18" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="' + ink + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"' + (on ? '' : ' opacity=".6"') + '>' +
      IC.inner(s.badge.icon) + '</svg></svg>';
  }
  function tierPips(level, ink) {
    var html = '';
    for (var i = 0; i < level; i++) html += '<circle cx="' + (32 + (i - (level - 1) / 2) * 6) + '" cy="48" r="1.8" fill="' + ink + '"/>';
    return html;
  }
  function stampSvg(o, i) {
    var on = !!o.first;
    var ink = on ? '#A84E2F' : '#D8C6AC';
    var rot = on ? ((i * 37) % 13 - 6) : 0;
    return '<svg class="stamp-svg" width="88" height="88" viewBox="0 0 88 88" aria-hidden="true">' +
      '<g transform="rotate(' + rot + ' 44 44)" fill="none" stroke="' + ink + '">' +
      '<circle cx="44" cy="44" r="40" stroke-width="2.5"/>' +
      '<circle cx="44" cy="44" r="33" stroke-width="1" stroke-dasharray="2 3"/>' +
      '<text x="44" y="52" text-anchor="middle" fill="' + ink + '" stroke="none" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="22" letter-spacing="1">' + esc(o.code) + '</text>' +
      '<line x1="24" y1="60" x2="64" y2="60" stroke-width="1.5"/><line x1="24" y1="30" x2="64" y2="30" stroke-width="1.5"/>' +
      '</g></svg>';
  }

  function renderBadges() {
    var status = G.badgeStatus(currentStats());
    var got = status.filter(function (s) { return s.level; }).length;
    return '<p class="result-count">' + got + ' badges sur ' + status.length + '. Chaque badge a trois paliers\u00a0: bronze, argent et or.</p>' +
      '<div class="badge-grid">' + status.map(function (s) {
        var b = s.badge;
        var tierTxt = s.level ? (b.tiers.length === 1 ? 'Obtenu' : G.TIER_LABELS[s.tier]) : 'À obtenir';
        var val = b.metric === 'saved' ? Math.floor(s.value) : s.value;
        return '<div class="badge-card' + (s.level ? '' : ' locked') + '">' + medal(s) +
          '<h3>' + esc(b.name) + '</h3><p class="badge-tier">' + tierTxt + '</p>' +
          '<p class="small muted">' + esc(b.desc) + '</p>' +
          (s.next ? '<div class="bar" role="progressbar" aria-label="Progression ' + esc(b.name) + '" aria-valuemin="0" aria-valuemax="' + s.next + '" aria-valuenow="' + Math.min(val, s.next) + '">' +
            '<span style="width:' + Math.round(s.progress * 100) + '%"></span></div>' +
            '<p class="small">' + Math.min(val, s.next) + ' sur ' + s.next + ' ' + esc(s.next === 1 && b.unit1 ? b.unit1 : b.unit) + '</p>'
            : '<p class="small strong">Palier maximum atteint</p>') +
          badgeShare(s) +
          '</div>';
      }).join('') + '</div>';
  }
  function badgeShare(s) {
    if (!s.level) return '';
    return '<button type="button" class="btn btn-text badge-share" data-action="share-badge" data-id="' + s.badge.id + '" aria-label="Partager le badge ' + esc(s.badge.name) + '">' + ic('share-2') + 'Partager</button>';
  }

  function renderPassport() {
    var pp = G.passport(REC.list, state.cookLog, REC.byId);
    return '<section class="card passport" aria-labelledby="passport-title">' +
      '<div class="passport-head"><p class="kicker">Passeport culinaire</p>' +
      '<h2 id="passport-title">' + plural(pp.unlocked, 'origine', 'origines') + ' sur ' + pp.total + '</h2>' +
      '<div class="bar" role="progressbar" aria-label="Origines cuisinées" aria-valuemin="0" aria-valuemax="' + pp.total + '" aria-valuenow="' + pp.unlocked + '">' +
      '<span style="width:' + Math.round(pp.unlocked / pp.total * 100) + '%"></span></div></div>' +
      '<ul class="stamps">' + pp.list.map(function (o, i) {
        var on = !!o.first;
        return '<li class="stamp' + (on ? ' on' : '') + '">' + stampSvg(o, i) +
          '<span class="stamp-name">' + esc(o.origin) + '</span>' +
          '<span class="stamp-date">' + (on ? 'Le ' + formatDate(o.first) : plural(o.recipes, 'recette')) + '</span>' +
          '<span class="sr-only">' + (on ? ', origine cuisinée' : ', pas encore cuisinée') + '</span></li>';
      }).join('') + '</ul></section>' +
      (pp.unlocked ? '' : '<p class="hint center">Chaque recette cuisinée ajoute le tampon de son origine.</p>');
  }

  function renderCollection() {
    var col = G.collection(REC.list, REC.universes, state.cookLog);
    var html = '<section class="card" aria-labelledby="album-title"><div class="section-title"><h2 id="album-title">Album de recettes</h2><b class="big-pct">' + col.pct + '\u00a0%</b></div>' +
      '<p class="muted small">' + plural(col.got, 'recette cuisinée', 'recettes cuisinées') + ' sur ' + col.total + '.</p>' +
      '<div class="bar" role="progressbar" aria-label="Album complété" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + col.pct + '"><span style="width:' + col.pct + '%"></span></div>' +
      '<div class="uni-progress">' + col.perUniverse.map(function (p) {
        return '<div><span class="small"><b>' + esc(p.universe.short) + '</b> ' + p.got + ' sur ' + p.total + '</span>' +
          '<span class="bar bar-s"><span style="width:' + p.pct + '%"></span></span></div>';
      }).join('') + '</div></section>';
    REC.universes.forEach(function (u) {
      html += '<h3 class="group-title">' + ic(u.icon) + esc(u.name) + '</h3><div class="album">' +
        REC.list.filter(function (r) { return r.universe === u.id; }).map(function (r) {
          var n = col.cooked[r.id];
          return '<button type="button" class="album-item' + (n ? ' got' : '') + '" data-action="open-recipe" data-id="' + r.id + '" ' +
            'aria-label="' + esc(r.name) + (n ? ', cuisinée ' + n + ' fois' : ', pas encore cuisinée') + '">' +
            recipePhoto(r, 'ph-square') +
            '<span class="album-name" aria-hidden="true">' + esc(r.name) + '</span>' +
            (n ? '<span class="album-check" aria-hidden="true">' + ic('check') + '</span>' : '') + '</button>';
        }).join('') + '</div>';
    });
    return html;
  }

  /* ---------- « J'ai cuisiné ce plat » ---------- */
  function cookRecipe(r, persons) {
    var a = M.analyze(r, fridgeSet(), basicsSet());
    var today = todayKey();
    var before = G.levelFor(state.xp).index;
    var isNewOrigin = !state.cookLog.some(function (c) { return REC.byId[c.id].origin === r.origin; });
    var gain = G.cookXP(r, a.fromFridge.length, isNewOrigin, G.xpCooksOnDay(state.cookLog, today));
    var entry = { id: r.id, date: new Date().toISOString(), persons: persons, fromFridge: a.fromFridge.slice(), xp: gain.total, xpEligible: !gain.capped, newOrigin: isNewOrigin };
    state.cookLog.push(entry);
    state.xp += gain.total;
    var extra = afterCook(entry, r);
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
        extra.push({ label: 'Défi réussi\u00a0: ' + lcfirst(pr.challenge.title), xp: G.XP.CHALLENGE });
      }
    });
    if (ch.done.length === ch.ids.length && ch.ids.length && ch.perfectWeeks.indexOf(ch.week) === -1) {
      ch.perfectWeeks.push(ch.week);
      extra.push({ label: 'Semaine parfaite', xp: 0 });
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
    var html = '<div class="cooked-head">' + recipePhoto(r, 'ph-small') +
      '<div><p class="kicker">Plat enregistré</p><h2 id="modal-title">' + esc(r.name) + '</h2></div></div>';
    if (res.levelUp) {
      html += '<div class="notice" role="status"><span class="level-n level-n-s" aria-hidden="true">' + (res.level.index + 1) + '</span>' +
        '<div><strong>Nouveau niveau\u00a0: ' + esc(res.level.name) + '</strong><span class="small muted">Niveau ' + (res.level.index + 1) + ' sur ' + G.LEVELS.length + '</span></div>' + levelShare(res.level) + '</div>';
    }
    if (res.gain.capped) {
      html += '<p class="notice notice-quiet">Tu as déjà enregistré 3 plats aujourd’hui\u00a0: la limite d’XP du jour est atteinte. Ce plat compte quand même dans ton bilan.</p>';
    } else {
      html += '<ul class="xp-list">' + res.gain.parts.concat(res.extra).map(function (p) {
        return '<li><span>' + esc(p.label) + '</span><b>' + (p.xp ? '+' + p.xp + '\u00a0XP' : '') + '</b></li>';
      }).join('') + '<li class="xp-total"><span>Total</span><b>+' + totalXP + '\u00a0XP</b></li></ul>';
    }
    html += '<p class="saved-line">' + ic('piggy-bank') + '<span><strong>' + euros(res.saved) + '</strong> économisés par rapport à un menu fast-food.</span></p>';
    res.unlocked.forEach(function (s) {
      html += '<div class="notice">' + medal(s) + '<div><strong>Badge obtenu\u00a0: ' + esc(s.badge.name) + '</strong>' +
        '<span class="small muted">' + (s.badge.tiers.length > 1 ? 'Palier ' + G.TIER_LABELS[s.tier].toLowerCase() : esc(s.badge.desc)) + '</span></div>' + badgeShare(s) + '</div>';
    });
    html += '<fieldset class="rating"><legend>Ta note</legend><div class="stars-input">' +
      [1, 2, 3, 4, 5].map(function (n) {
        return '<input type="radio" name="stars" id="star-' + n + '" value="' + n + '" data-modal-change="stars"' + (rt.stars === n ? ' checked' : '') + '>' +
          '<label for="star-' + n + '" title="' + n + ' sur 5">' + ic('star') + '<span class="sr-only">' + n + ' étoile' + (n > 1 ? 's' : '') + '</span></label>';
      }).join('') + '</div></fieldset>' +
      '<label class="check-line"><input type="checkbox" data-modal-change="again"' + (rt.again ? ' checked' : '') + '> Je referais cette recette</label>' +
      '<div class="btn-row btn-row-fill">' + cookedShare(r) +
      '<button type="button" class="btn btn-primary" data-modal="close" data-autofocus>Terminer</button></div>';
    openModal(html, {
      stars: function (el) { saveRating(r.id, { stars: Number(el.value) }); },
      again: function (el) { saveRating(r.id, { again: el.checked }); }
    }, 'cooked-modal');
    if (res.levelUp || res.unlocked.length) confetti();
  }
  function levelShare() {
    return '<button type="button" class="btn btn-text" data-action="share-level">' + ic('share-2') + 'Partager</button>';
  }
  function cookedShare(r) {
    return '<button type="button" class="btn btn-secondary" data-action="share-cooked" data-id="' + r.id + '">' + ic('share-2') + 'Partager</button>';
  }

  function saveRating(id, patch) {
    var cur = state.ratings[id] || { stars: 0, again: false };
    state.ratings[id] = Object.assign(cur, patch, { date: new Date().toISOString() });
    save();
  }

  /* ---------- Partage ---------- */
  function shareStory(opts, filename, text) {
    toast('Préparation de l’image');
    return S.drawStory(opts).then(function (canvas) {
      window.RestecoApp.lastShareCanvas = canvas; // pour les tests
      return S.shareCanvas(canvas, filename, text);
    }).then(function (res) {
      if (res === 'downloaded') toast('Image téléchargée.');
      else if (res === 'shared') toast('Image partagée.');
    }).catch(function () { toast('Impossible de créer l’image sur cet appareil.'); });
  }

  function myStatsCards() {
    var st = currentStats(), lv = G.levelFor(state.xp);
    return [{ value: lv.name, label: 'Niveau ' + (lv.index + 1) }, { value: euros(st.saved), label: 'économisés' }];
  }

  function shareCooked(id) {
    var r = REC.byId[id], u = universe(r.universe);
    return shareStory({ kicker: 'Fait maison', title: r.name, subtitle: r.origin + ' · ' + u.name,
      photo: PH.recipes[r.id] ? 'images/recipes/' + r.id + '-1200.webp' : null, stats: myStatsCards() },
    'resteco-' + r.id + '.png', 'J’ai cuisiné «\u00a0' + r.name + '\u00a0» avec Rest’eco.');
  }
  function shareLevel() {
    var lv = G.levelFor(state.xp), st = currentStats();
    return shareStory({ kicker: 'Nouveau niveau', title: lv.name, subtitle: 'Niveau ' + (lv.index + 1) + ' sur ' + G.LEVELS.length,
      bigText: String(lv.index + 1), stats: [{ value: String(st.meals), label: 'repas faits maison' }, { value: euros(st.saved), label: 'économisés' }] },
    'resteco-niveau.png', 'Niveau ' + lv.name + ' atteint sur Rest’eco.');
  }
  function shareBadge(id) {
    var s0 = G.badgeStatus(currentStats()).filter(function (x) { return x.badge.id === id; })[0];
    if (!s0 || !s0.level) return;
    var tier = s0.badge.tiers.length > 1 ? ', palier ' + G.TIER_LABELS[s0.tier].toLowerCase() : '';
    return shareStory({ kicker: 'Badge obtenu', title: s0.badge.name, subtitle: s0.badge.desc + tier.replace(', p', ' P'),
      medal: medal(s0, true), stats: myStatsCards() },
    'resteco-badge-' + id + '.png', 'Badge ' + s0.badge.name + tier + ' obtenu sur Rest’eco.');
  }

  function challengeFriend(id) {
    var r = REC.byId[id];
    var url = S.recipeLink(id);
    var text = 'Je te défie de cuisiner «\u00a0' + r.name + '\u00a0». ' + r.tagline;
    if (navigator.share) {
      navigator.share({ title: 'Défi Rest’eco', text: text, url: url }).catch(function (e) {
        if (!e || e.name !== 'AbortError') copyText(text + '\n' + url).then(function (ok) { if (ok) toast('Lien du défi copié.'); });
      });
    } else {
      copyText(text + '\n' + url).then(function (ok) { toast(ok ? 'Lien du défi copié. Envoie-le à un ami.' : url); });
    }
  }

  /* ---------- « Surprends-moi » ---------- */
  function surpriseCandidates() {
    return M.match(REC.list, fridgeSet(), basicsSet(), state.filters).filter(function (x) { return x.recipe.originality >= 4; });
  }

  function surprise(previousId) {
    var list = surpriseCandidates();
    if (!list.length) {
      openModal('<h2 id="modal-title">Aucune recette originale possible</h2>' +
        '<p>Aucune recette d’originalité 4 ou 5 ne correspond à ton frigo et à tes filtres.</p>' +
        '<p class="muted">Ajoute quelques ingrédients ou assouplis les filtres.</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-modal="fridge" data-autofocus>Compléter mon frigo</button>' +
        '<button type="button" class="btn btn-secondary" data-modal="close">Fermer</button></div>',
        { fridge: function () { closeModal(); setTab('frigo', { focus: true }); } }, 'modal-small');
      return;
    }
    var pool = list.length > 1 && previousId ? list.filter(function (x) { return x.recipe.id !== previousId; }) : list;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    var html = '<h2 id="modal-title" class="sr-only">Suggestion surprise</h2>' +
      '<div class="roulette" aria-hidden="true"><span class="kicker">Tirage parmi ' + plural(list.length, 'recette originale', 'recettes originales') + '</span><span id="roulette-name" class="roulette-name"></span></div>' +
      '<div id="surprise-reveal" class="surprise-reveal" hidden>' +
      '<p class="kicker center">Suggestion surprise</p>' +
      recipeCard(pick) +
      '<div class="btn-row btn-row-fill">' +
      '<button type="button" class="btn btn-secondary" data-modal="again">' + ic('shuffle') + 'Une autre</button>' +
      '<button type="button" class="btn btn-primary" data-modal="open">Voir la recette</button></div></div>';
    openModal(html, {
      open: function () { closeModal(); openRecipe(pick.recipe.id); },
      again: function () { surprise(pick.recipe.id); }
    }, 'surprise-modal');
    var reveal = function () {
      var box = $('#surprise-reveal'), rl = $('.roulette');
      if (!box) return;
      if (rl) rl.hidden = true;
      box.hidden = false;
      box.classList.add('fade-in');
      // la carte de la fenêtre ouvre la recette par le même gestionnaire
      var link = box.querySelector('.card-link'); if (link) link.setAttribute('data-modal', 'open');
      var fav = box.querySelector('.fav-toggle'); if (fav) fav.remove();
      var b = box.querySelector('[data-modal="open"].btn'); if (b) b.focus();
      announce('Suggestion\u00a0: ' + pick.recipe.name);
    };
    if (reducedMotion()) { reveal(); return; }
    var names = list.map(function (x) { return x.recipe.name; });
    var t0 = Date.now();
    var timer = setInterval(function () {
      var el = $('#roulette-name');
      if (!el) { clearInterval(timer); return; }
      el.textContent = names[Math.floor(Math.random() * names.length)];
      if (Date.now() - t0 > 900) { clearInterval(timer); el.textContent = pick.recipe.name; setTimeout(reveal, 300); }
    }, 110);
  }

  /* =========================================================
     10. ACTIONS (clics)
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
        title: 'Vider le frigo', text: 'Tous les ingrédients de ton frigo seront retirés. Tes basiques sont conservés.',
        ok: 'Vider le frigo', danger: true,
        onOk: function () { state.fridge = []; save(); renderFrigo(); toast('Frigo vidé.'); }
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
    'sheet-tab': function (el) {
      ui.sheetTab = el.getAttribute('data-id');
      renderSheet();
      var t = $('#sheet-tab-' + ui.sheetTab); if (t) t.focus();
    },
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
      save(); render(); toast(key === 'all' ? 'Filtres réinitialisés.' : 'Filtre assoupli.');
    },
    fav: function (el) {
      var id = el.getAttribute('data-id');
      var on = isFav(id);
      var where = el.closest('#sheet') ? (el.closest('.sheet-top') ? '.sheet-top' : '.sheet-actions') : null;
      if (on) state.favorites = state.favorites.filter(function (x) { return x !== id; });
      else state.favorites.unshift(id);
      save();
      toast(on ? 'Retirée des favoris.' : 'Ajoutée aux favoris.');
      if (!$('#sheet').hidden) renderSheet();
      // met à jour les cœurs visibles sans tout réafficher
      $all('.fav-toggle[data-id="' + id + '"]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(!on));
        b.setAttribute('aria-label', (!on ? 'Retirer ' : 'Ajouter ') + REC.byId[id].name + (!on ? ' des favoris' : ' aux favoris'));
      });
      if (ui.tab === 'favoris' && $('#sheet').hidden) renderFavoris();
      if (where) { var again = $('#sheet ' + where + ' [data-action="fav"]'); if (again) again.focus(); }
    },
    'add-missing': function () {
      var r = REC.byId[ui.sheetId];
      var a = M.analyze(r, fridgeSet(), basicsSet());
      var n = addToShopping(a.missingMain, r.id);
      toast(n ? plural(n, 'article ajouté', 'articles ajoutés') + ' à ta liste de courses.' : 'Déjà dans ta liste de courses.');
      renderSheet();
      var b = $('#sheet [data-action="add-missing"]'); if (b) b.focus();
    },
    subtab: function (el) {
      var g = el.getAttribute('data-group'), id = el.getAttribute('data-id');
      if (g === 'fav') { ui.favTab = id; renderFavoris(); }
      else { ui.bilanTab = id; renderBilan(); }
      var t = $('#subtab-' + g + '-' + id); if (t) t.focus();
    },
    'clear-history': function () {
      confirmBox({ title: 'Effacer l’historique', text: 'La liste des recettes consultées sera vidée. Les recettes cuisinées sont conservées.', ok: 'Effacer', danger: true,
        onOk: function () { state.history = []; save(); renderFavoris(); } });
    },
    'shop-remove': function (el) {
      var id = el.getAttribute('data-id');
      state.shopping = state.shopping.filter(function (x) { return x.id !== id; });
      save(); renderFavoris(); updateTabBadges(); announce(ingName(id) + ' supprimé de la liste');
      var first = $('#fav-panel [data-action="shop-remove"]') || $('#shop-search'); if (first) first.focus();
    },
    'shop-copy': function () {
      copyText(shoppingText()).then(function (ok) { toast(ok ? 'Liste copiée.' : 'La copie automatique n’est pas disponible.'); });
    },
    'shop-share': function () {
      var text = shoppingText();
      if (navigator.share) {
        navigator.share({ title: 'Liste de courses', text: text }).catch(function (e) {
          if (!e || e.name !== 'AbortError') copyText(text).then(function (ok) { if (ok) toast('Liste copiée.'); });
        });
      } else {
        copyText(text).then(function (ok) { toast(ok ? 'Partage indisponible ici. La liste a été copiée.' : 'Partage indisponible sur cet appareil.'); });
      }
    },
    'shop-to-fridge': function () {
      var done = state.shopping.filter(function (x) { return x.checked; });
      done.forEach(function (x) { if (state.fridge.indexOf(x.id) === -1) state.fridge.push(x.id); });
      state.shopping = state.shopping.filter(function (x) { return !x.checked; });
      save(); renderFavoris(); updateTabBadges();
      toast(plural(done.length, 'ingrédient rangé', 'ingrédients rangés') + ' dans ton frigo.');
    },
    'shop-clear': function () {
      confirmBox({ title: 'Effacer la liste', text: 'Tous les articles de ta liste de courses seront supprimés.', ok: 'Tout effacer', danger: true,
        onOk: function () { state.shopping = []; save(); renderFavoris(); updateTabBadges(); } });
    },
    cooked: function () {
      var r = REC.byId[ui.sheetId];
      if (!r) return;
      var res = cookRecipe(r, ui.sheetPersons);
      renderSheet();
      renderHeader();
      showCookedModal(r, res);
      if (!res.gain.capped) toast('+' + (res.gain.total + res.extra.reduce(function (s, x) { return s + x.xp; }, 0)) + '\u00a0XP', 'xp');
    },
    surprise: function () { surprise(); },
    'open-settings': function () { ui.settingsPage = 'main'; openSettings(); },
    'close-settings': function () { closeOverlay($('#settings')); },
    'open-credits': function () { ui.settingsPage = 'credits'; renderSettings(); $('#settings').scrollTop = 0; var b = $('#settings [data-action="settings-back"]'); if (b) b.focus(); },
    'settings-back': function () { ui.settingsPage = 'main'; renderSettings(); var b = $('#settings [data-action="open-credits"]'); if (b) b.focus(); },
    'replay-onboarding': function () { closeOverlay($('#settings')); openOnboarding(); },
    'onb-next': function () { ui.onbStep++; renderOnboarding(); },
    'onb-prev': function () { ui.onbStep--; renderOnboarding(); },
    'onb-done': function () { finishOnboarding(); },
    'reset-all': function () {
      confirmBox({
        title: 'Effacer toutes les données', danger: true, ok: 'Tout effacer',
        text: 'Ton frigo, tes favoris, ton historique, ta liste de courses, ton XP, tes badges et tes réglages seront effacés de cet appareil. Cette action est définitive.',
        onOk: function () {
          try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { /* rien */ }
          state = defaults();
          ensureWeek();
          closeOverlay($('#settings'));
          ui.favTab = 'favoris'; ui.bilanTab = 'resume'; ui.filtersOpen = false;
          setTab('frigo');
          toast('Toutes les données ont été effacées.');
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
      var chev = el.querySelector('.chev');
      if (chev) chev.outerHTML = ic(ui.filtersOpen ? 'chevron-up' : 'chevron-down', 'chev');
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
      save(); renderRecettes(); toast('Filtres réinitialisés.');
      var b = $('[data-action="toggle-filters"]'); if (b) b.focus();
    },
    'add-suggested': function (el) {
      var id = el.getAttribute('data-id');
      if (state.fridge.indexOf(id) === -1) state.fridge.push(id);
      save(); render(); toast(ingName(id) + ' ajouté au frigo.');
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
      if (!isFinite(v) || v < 1 || v > 50) { toast('Indique un prix entre 1 et 50\u00a0€.'); el.value = state.settings.fastFoodPrice; return; }
      state.settings.fastFoodPrice = Math.round(v * 100) / 100;
      save(); render(); toast('Prix du menu fast-food\u00a0: ' + euros(state.settings.fastFoodPrice) + '.');
    },
    'toggle-demo': function (el) {
      state.settings.demoMode = el.checked;
      save(); render();
      toast(el.checked ? 'Mode démo activé. Les données affichées sont fictives.' : 'Mode démo désactivé.');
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
    var st = e.target.closest && e.target.closest('.subtab, .tab-btn');
    if (st && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var all = $all(st.classList.contains('subtab') ? '.subtab' : '.tab-btn', st.parentNode), i = all.indexOf(st);
      var next = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
      actions[st.classList.contains('subtab') ? 'subtab' : 'sheet-tab'](next); e.preventDefault(); return;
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
     11. RÉGLAGES, CRÉDITS PHOTOS, ACCUEIL, DÉMARRAGE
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

  function openSettings() {
    renderSettings();
    openOverlay($('#settings'));
  }

  function renderSettings() {
    var el = $('#settings');
    if (ui.settingsPage === 'credits') { renderCredits(el); return; }
    var scroll = el.scrollTop;
    el.innerHTML = '<div class="panel-inner">' +
      '<div class="panel-top"><h1 id="settings-title">Réglages</h1>' +
      '<button type="button" class="icon-btn" data-action="close-settings" aria-label="Fermer les réglages" data-autofocus>' + ic('x') + '</button></div>' +
      '<section class="card"><label class="field-label" for="set-price">Prix moyen d’un menu fast-food</label>' +
      '<div class="price-row"><input id="set-price" class="input" type="number" inputmode="decimal" min="1" max="50" step="0.5" value="' + state.settings.fastFoodPrice + '" data-action="set-price" aria-describedby="price-help"><span aria-hidden="true">€</span></div>' +
      '<p class="hint" id="price-help">Sert à calculer les économies affichées dans Mon bilan. Valeur par défaut\u00a0: 12\u00a0€.</p></section>' +
      renderBasicsSection('set-') +
      '<section class="card"><div class="toggle-row"><div><h2 id="demo-title">Mode démo communauté</h2>' +
      '<p class="muted small">Pour une présentation orale. Affiche des notes, un classement et une activité fictifs, toujours signalés comme tels.</p></div>' +
      '<label class="switch"><input type="checkbox" data-action="toggle-demo" aria-labelledby="demo-title" ' + (state.settings.demoMode ? 'checked' : '') + '><span class="slider"></span></label></div></section>' +
      '<section class="card"><h2>À propos</h2>' +
      '<div class="settings-links">' +
      '<button type="button" class="settings-link" data-action="open-credits">' + ic('image') + '<span>Crédits photos</span>' + ic('chevron-right') + '</button>' +
      '<button type="button" class="settings-link" data-action="replay-onboarding">' + ic('info') + '<span>Revoir la présentation</span>' + ic('chevron-right') + '</button>' +
      '</div></section>' +
      '<section class="card danger-zone"><h2>Données</h2>' +
      '<p class="muted small">Toutes tes données restent sur cet appareil. Rien n’est envoyé sur un serveur.</p>' +
      '<button type="button" class="btn btn-danger btn-block" data-action="reset-all">' + ic('trash-2') + 'Effacer toutes les données</button></section>' +
      '<p class="hint center">Rest’eco · format de données v' + DATA_VERSION + '</p>' +
      '</div>';
    el.scrollTop = scroll;
    bindBasicsAutocomplete('set-');
  }

  function renderCredits(el) {
    var list = PH.credits || [];
    var byRecipe = {};
    REC.list.forEach(function (r) { byRecipe[r.id] = r.name; });
    el.innerHTML = '<div class="panel-inner">' +
      '<div class="panel-top"><button type="button" class="icon-btn" data-action="settings-back" aria-label="Retour aux réglages" data-autofocus>' + ic('arrow-left') + '</button>' +
      '<h1 id="settings-title">Crédits photos</h1>' +
      '<button type="button" class="icon-btn" data-action="close-settings" aria-label="Fermer les réglages">' + ic('x') + '</button></div>' +
      '<p class="muted">Photos sous licence libre (CC0, domaine public, CC BY ou CC BY-SA), issues de Wikimedia Commons et d’Openverse. Chaque image a été redimensionnée et recadrée. La liste complète se trouve aussi dans le fichier images/credits.json.</p>' +
      (list.length ? '<ul class="credits">' + list.map(function (c) {
        var target = c.type === 'recipe' ? (byRecipe[c.id] || c.id) : ingName(c.id);
        return '<li class="card credit">' +
          '<p class="kicker">' + (c.type === 'recipe' ? 'Recette' : 'Ingrédient') + ' · ' + esc(target) + (c.approx ? ' · image approchante' : '') + '</p>' +
          '<p><a href="' + esc(c.source) + '" target="_blank" rel="noopener">' + esc(c.title) + '</a></p>' +
          '<p class="small">Auteur\u00a0: ' + esc(c.author) + '</p>' +
          '<p class="small">Licence\u00a0: <a href="' + esc(c.licenseUrl) + '" target="_blank" rel="noopener">' + esc(c.license) + '</a></p>' +
          (c.approx ? '<p class="small muted">' + esc(c.approxNote || 'Photo d’un plat proche ou de l’ingrédient principal.') + '</p>' : '') +
          '<p class="small muted">' + esc(c.changes || 'Image redimensionnée et recadrée.') + '</p></li>';
      }).join('') + '</ul>'
        : '<div class="empty empty-left"><span class="empty-icon">' + ic('image') + '</span><h2>Aucune photo pour l’instant</h2>' +
          '<p>Les recettes s’affichent avec leur nom sur un fond uni. Les crédits de chaque photo ajoutée apparaîtront ici.</p></div>') +
      '</div>';
  }

  /* ---------- Accueil (présentation en 3 étapes) ---------- */
  var ONBOARDING = [
    { icon: 'refrigerator', title: 'Note ce qu’il te reste', text: 'Ajoute les ingrédients de ton frigo et de tes placards, par la recherche ou par catégorie.' },
    { icon: 'sliders-horizontal', title: 'Règle tes filtres', text: 'Régime, temps, difficulté, originalité et nombre de personnes\u00a0: les recettes s’adaptent.' },
    { icon: 'chef-hat', title: 'Cuisine et progresse', text: '64 recettes en 4 univers. Chaque plat cuisiné rapporte de l’XP, des badges et un tampon dans ton passeport.' }
  ];

  function openOnboarding() {
    ui.onbStep = 0;
    renderOnboarding();
    openOverlay($('#onboarding'));
  }

  function renderOnboarding() {
    var i = ui.onbStep, st = ONBOARDING[i], last = i === ONBOARDING.length - 1;
    $('#onboarding').innerHTML = '<div class="onb-inner">' +
      '<div class="onb-top"><img src="icons/logo.svg" alt="Rest’eco" class="logo" width="113" height="24">' +
      (last ? '' : '<button type="button" class="btn btn-text" data-action="onb-done">Passer</button>') + '</div>' +
      '<div class="onb-slide" aria-live="polite">' +
      '<div class="onb-illu" aria-hidden="true">' + ic(st.icon) + '</div>' +
      '<p class="kicker">Étape ' + (i + 1) + ' sur ' + ONBOARDING.length + '</p>' +
      '<h1 id="onb-title">' + esc(st.title) + '</h1>' +
      '<p class="onb-text">' + esc(st.text) + '</p>' +
      (i === 0 ? '<p class="onb-fact">En France, environ 10 millions de tonnes de nourriture sont perdues ou gaspillées chaque année. <span class="small">Source\u00a0: ADEME, 2016.</span></p>' : '') +
      '</div>' +
      '<div class="onb-dots" aria-hidden="true">' + ONBOARDING.map(function (x, k) { return '<span class="' + (k === i ? 'on' : '') + '"></span>'; }).join('') + '</div>' +
      '<div class="onb-actions">' +
      (i > 0 ? '<button type="button" class="btn btn-secondary" data-action="onb-prev" aria-label="Étape précédente">' + ic('arrow-left') + '</button>' : '') +
      (last ? '<button type="button" class="btn btn-primary btn-block" data-action="onb-done" data-autofocus>Commencer</button>'
        : '<button type="button" class="btn btn-primary btn-block" data-action="onb-next" data-autofocus>Continuer</button>') +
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
      navigator.serviceWorker.register('sw.js').catch(function () { /* l'appli fonctionne aussi sans */ });
    });
  }

  /** Ouvre une recette si l'adresse contient ?recette=id (lien « Défier un ami »). */
  function openFromLink() {
    var id = null;
    try { id = new URLSearchParams(location.search).get('recette'); } catch (e) { id = null; }
    if (!id) return false;
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* rien */ }
    if (!REC.byId[id]) { toast('Cette recette est introuvable.'); return false; }
    openRecipe(id);
    toast('Un ami te propose de cuisiner cette recette.');
    return true;
  }

  function init() {
    // icônes statiques de la page (barre d'onglets, en-tête)
    $all('[data-icon]').forEach(function (el) { el.outerHTML = ic(el.getAttribute('data-icon')); });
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
