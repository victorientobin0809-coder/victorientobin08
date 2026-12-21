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

  root.RestecoGame = {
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
