/* Rest'eco : mode démo communauté (pour la présentation orale)
 * Attention : toutes ces valeurs sont FICTIVES. Elles sont générées de façon stable
 * (mêmes valeurs à chaque visite) et toujours affichées avec l'étiquette
 * « Données fictives de démonstration ».
 */
(function (root) {
  'use strict';

  var LABEL = 'Données fictives de démonstration';

  // Prénoms génériques, clairement fictifs
  var NAMES = ['Camille', 'Sacha', 'Noa', 'Lou', 'Alex', 'Charlie', 'Maé', 'Eden', 'Andrea', 'Sasha', 'Robin', 'Jules'];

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

  /** Note moyenne et nombre de personnes fictifs pour une recette. */
  function recipeStats(id) {
    var rnd = seeded('demo-recipe-' + id);
    return {
      rating: Math.round((3.8 + rnd() * 1.1) * 10) / 10,
      cooks: 12 + Math.floor(rnd() * 470)
    };
  }

  /** Classement fictif « Recettes de la semaine » (stable pour une semaine donnée). */
  function weekTop(recipes, week, n) {
    var rnd = seeded('demo-week-' + week);
    return recipes
      .map(function (r) { return { recipe: r, score: recipeStats(r.id).cooks * (0.4 + rnd()) }; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, n || 5)
      .map(function (x) { return { recipe: x.recipe, cooks: Math.round(x.score / 6) + 8 }; });
  }

  /** Fil fictif « Cuisiné récemment » (stable pour une journée donnée). */
  function feed(recipes, day, n) {
    var rnd = seeded('demo-feed-' + day);
    var out = [], minutes = 2;
    for (var i = 0; i < (n || 6); i++) {
      minutes += 3 + Math.floor(rnd() * 25);
      out.push({
        name: NAMES[Math.floor(rnd() * NAMES.length)],
        recipe: recipes[Math.floor(rnd() * recipes.length)],
        minutes: minutes
      });
    }
    return out;
  }

  root.RestecoDemo = { LABEL: LABEL, recipeStats: recipeStats, weekTop: weekTop, feed: feed };
})(typeof window !== 'undefined' ? window : globalThis);
