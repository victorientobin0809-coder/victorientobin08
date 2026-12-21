# 🥕 Rest'eco — Cuisine ce qu'il te reste

> Des recettes originales avec les restes de ton frigo : moins de gaspillage, moins de fast-food, plus de plaisir.

Rest'eco est une application web réalisée dans le cadre d'un projet d'école. Elle fonctionne sur téléphone et sur ordinateur, s'installe comme une vraie application et marche même sans connexion.

---

## 1. Présentation

### Le problème
Le soir, on ouvre le frigo, on voit « trois trucs qui traînent » et on finit par commander un fast-food. Résultat : des aliments jetés, de l'argent dépensé et des repas toujours pareils.

En France, environ **10 millions de tonnes** de nourriture sont perdues ou gaspillées chaque année, soit à peu près **150 kg par habitant**. Leur valeur théorique est estimée à **16 milliards d'euros**, et leur production représente **15,3 millions de tonnes d'équivalent CO₂**, soit environ 3 % des émissions du pays *(ADEME, 2016 ; voir les sources plus bas)*.

### La solution
Tu indiques ce qu'il te reste. Rest'eco te propose des recettes **réalisables tout de suite**, **originales** (cuisines du monde, classiques français revisités, street food maison, idées healthy) et **adaptées à tes envies** (régime, temps, matériel…). Un petit système de jeu (XP, niveaux, badges, défis) donne envie de revenir cuisiner.

### Pour qui ?
Pour tout le monde : étudiants, actifs pressés, familles… bref, toute personne qui a un frigo et l'envie de mieux manger sans se compliquer la vie.

---

## 2. Fonctionnalités

**Mon frigo**
- Recherche d'ingrédients avec **autocomplétion** sur un référentiel de 186 ingrédients, classés en 8 catégories.
- Reconnaissance des **synonymes et variantes**, sans tenir compte des accents ni des majuscules (« spaghetti » ou « penne » comptent comme « pâtes », « crème fraîche » comme « crème »…).
- Ajout rapide par grille de boutons, étiquettes supprimables, bouton « Vider le frigo ».
- Liste « **Basiques toujours dispo** » (sel, poivre, huile, eau, sucre, farine) modifiable : ces produits ne sont jamais comptés comme manquants.

**Recettes**
- **64 recettes** réelles et réalisables, 16 par univers : Cuisines du monde, Cuisine française revisitée, Street food maison, Healthy et créatif.
- Algorithme de correspondance : les ingrédients principaux comptent 3 fois plus que les optionnels. Seules les recettes auxquelles il manque **2 ingrédients principaux au maximum** s'affichent, triées par score puis par originalité. Chaque carte indique « Tu as tout ! » ou « Il te manque 1 ingrédient ».
- **Filtres** mémorisés : régime (végétarien, vegan, sans gluten, sans lactose, sans porc), temps, difficulté, niveau d'originalité de 1 à 5, nombre de personnes de 1 à 8 (les quantités s'ajustent) et équipement.
- Aucun résultat ? L'appli propose un filtre à assouplir ou l'ingrédient précis qui débloquerait le plus de recettes.
- Bouton **🎲 Surprends-moi**, qui tire au sort une recette très originale (niveau 4 ou 5) avec une animation de révélation.

**Fiche recette**
- Ingrédients en couleur (possédé, manquant, optionnel) et quantités ajustées au nombre de personnes.
- Étapes à cocher, encadrés « Pourquoi ça change » et « Astuce anti-gaspi ».
- **Mode cuisine** : gros texte, une étape par écran, écran qui reste allumé si le navigateur le permet.
- Favoris, ajout des manquants à la liste de courses, « J'ai cuisiné ça ! » et « Défier un ami ».

**Favoris, historique et courses**
- Recettes favorites, les 20 dernières recettes consultées et les recettes cuisinées, avec la date.
- Liste de courses sans doublons : cocher, supprimer, ajouter un article, **copier**, **partager**, ranger les articles achetés dans le frigo.

**Mon bilan et gamification**
- Compteur anti-fast-food : repas faits maison, **euros économisés** (prix d'un menu fast-food, 12 € par défaut et modifiable, moins le coût de la recette, multiplié par le nombre de personnes), cuisines du monde explorées et série de jours consécutifs.
- **XP et 7 niveaux** (Commis, Apprenti, Cuisinier, Chef de partie, Sous-chef, Chef, Chef étoilé) avec une jauge dans l'en-tête.
  - +50 XP par recette, +20 si son originalité est de 4 ou 5, +10 par ingrédient du frigo utilisé, +30 pour une nouvelle origine, +100 par défi réussi.
  - Anti-triche : 3 plats par jour maximum rapportent de l'XP.
- **Défis de la semaine** : 3 défis tirés chaque lundi parmi 21. Les 3 réussis débloquent le badge « Semaine parfaite ».
- **Passeport culinaire** : un tampon par origine (28 au total).
- **Album** de toutes les recettes, avec le pourcentage complété, global et par univers.
- **Badges à paliers** bronze, argent et or.
- Note personnelle de 1 à 5 étoiles, case « Je la referais » et classement « Tes meilleures recettes ».
- Messages « +50 XP » et confettis, qui respectent le réglage « réduire les animations » du téléphone.

**Partage et preuve sociale honnête**
- Encart « **Pourquoi c'est important** » avec des chiffres réels et leur source.
- « **Partager ma réussite** » : image au format story (1080 × 1920) générée par l'appli. Même système pour un badge ou un niveau.
- « **Défier un ami** » : lien qui ouvre directement la recette (`?recette=identifiant`).
- **Mode démo communauté** (désactivé par défaut, à activer dans les réglages) pour la présentation orale. Toutes les notes, tous les classements et tout le fil d'activité y sont **fictifs** et étiquetés « Données fictives de démonstration ». Un bandeau rappelle que le mode est actif.

**Réglages** : prix du fast-food, basiques, mode démo, revoir l'accueil, réinitialiser toutes les données (avec confirmation).

**Technique** : site 100 % statique (HTML, CSS, JavaScript sans framework), sans serveur ni clé API. Les données sont enregistrées dans le navigateur (localStorage, avec un numéro de version et une migration automatique). L'appli est une **PWA** installable et utilisable hors connexion. Elle est pensée pour l'**accessibilité** : contrastes vérifiés, boutons d'au moins 44 px, navigation au clavier et libellés pour les lecteurs d'écran.

---

## 3. Comment l'utiliser

1. Ouvre l'appli et lis les 3 écrans d'accueil (ils ne réapparaissent plus ensuite).
2. Dans **Mon frigo**, tape ou clique sur les ingrédients que tu as.
3. Va dans **Recettes**, ajuste les **Filtres** si tu veux, ou tente **Surprends-moi**.
4. Ouvre une recette, lance le **mode cuisine**, puis touche **« J'ai cuisiné ça ! »**.
5. Regarde tes progrès dans **Mon bilan** : niveau, défis, badges, passeport, album.

Pour tester sur ton ordinateur sans rien installer, double-clique sur `index.html`. Tout fonctionne, sauf le mode hors connexion, qui demande une vraie adresse web (GitHub Pages).

---

## 4. Mettre l'appli en ligne avec GitHub Pages

1. Sur GitHub, ouvre ton dépôt, puis l'onglet **Settings** (Paramètres).
2. Dans le menu de gauche, clique sur **Pages**.
3. Dans **Build and deployment › Source**, choisis **Deploy from a branch**.
4. Dans **Branch**, choisis **main** et le dossier **/ (root)**, puis clique sur **Save**.
5. Attends une à deux minutes et recharge la page : GitHub affiche l'adresse de ton site, du type `https://ton-pseudo.github.io/nom-du-depot/`.
6. Sur ton téléphone, ouvre cette adresse puis « Ajouter à l'écran d'accueil » pour installer Rest'eco comme une application.

Comme tous les chemins sont relatifs, l'appli fonctionne directement dans le sous-dossier du dépôt.

> 💡 Si tu modifies un fichier après la mise en ligne, change le numéro `CACHE = 'resteco-v1'` dans `sw.js` (par exemple en `v2`) pour que les téléphones récupèrent la nouvelle version.

---

## 5. Organisation des fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page unique de l'application |
| `css/styles.css` | Tout le design (couleurs, typographies, mise en page mobile et ordinateur) |
| `js/ingredients.js` | Le référentiel de 186 ingrédients, leurs catégories et leurs synonymes |
| `js/recipes.js` | La base de 64 recettes |
| `js/matching.js` | L'algorithme de correspondance, les filtres et les suggestions |
| `js/gamification.js` | XP, niveaux, badges, défis, passeport et album |
| `js/share.js` | L'image de partage et le lien « Défier un ami » |
| `js/demo.js` | Les données fictives du mode démo |
| `js/app.js` | La logique de l'appli : stockage, navigation et affichage |
| `manifest.json`, `sw.js`, `icons/` | L'installation sur téléphone et le mode hors connexion |

---

## 6. Sources des chiffres

Les chiffres sur le gaspillage alimentaire viennent de l'étude de l'**ADEME** publiée en 2016, *« Pertes et gaspillages alimentaires : l'état des lieux et leur gestion par étapes de la chaîne alimentaire »*. Pages pour vérifier :

- Ministère de la Transition écologique, données sur l'économie circulaire, « Gaspillage alimentaire » : https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/economie-circulaire/9-gaspillage-alimentaire.php
- Techniques de l'Ingénieur, « L'ADEME décortique le gaspillage alimentaire » : https://www.techniques-ingenieur.fr/actualite/articles/lademe-decortique-le-gaspillage-alimentaire-34277/
- Banque des Territoires, « Gaspillage alimentaire : l'ADEME en campagne contre le gâchis » : https://www.banquedesterritoires.fr/gaspillage-alimentaire-lademe-en-campagne-contre-le-gachis

Le prix du menu fast-food (12 € par défaut) et le coût des recettes sont des **estimations** propres à l'appli, modifiables dans les réglages.

---

## 7. Évolutions futures

- 📸 **Reconnaissance des aliments par photo** grâce à une IA : photographier son frigo pour le remplir automatiquement.
- 👤 **Comptes utilisateurs**, pour retrouver ses données sur tous ses appareils.
- 🌐 **Vraie communauté** avec une base de données en ligne (par exemple Supabase ou Firebase).
- ⭐ **Avis réels** sur les recettes, à la place des données fictives du mode démo.
- 🏆 **Classement entre amis** et défis partagés.
- 🍲 **Recettes proposées par la communauté**, avec modération.
