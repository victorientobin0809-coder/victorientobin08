/* Rest'eco : photos disponibles dans images/ et leurs crédits.
 * Ce fichier reprend le contenu de images/credits.json pour que l'appli fonctionne
 * aussi hors serveur (ouverture directe de index.html).
 *
 * recipes     : { idRecette: { approx: true|false } }
 *               fichiers images/recipes/<id>-600.webp et <id>-1200.webp (4:3)
 * ingredients : { idIngredient: true }  fichier images/ingredients/<id>.webp (240 × 240)
 * credits     : [{ type, id, title, author, license, licenseUrl, source, changes, approx, approxNote }]
 *
 * Seules les licences CC0, domaine public, CC BY et CC BY-SA sont acceptées.
 * Sans photo, l'appli affiche un aplat de couleur avec le nom de la recette.
 */
(function (root) {
  'use strict';
  root.RestecoPhotos = {
    recipes: {},
    ingredients: {},
    credits: []
  };
})(typeof window !== 'undefined' ? window : globalThis);
