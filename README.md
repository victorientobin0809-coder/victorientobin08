# Rest’eco, cuisine ce qu’il te reste

Rest’eco propose des recettes à partir des ingrédients qu’il te reste dans ton frigo et tes placards. L’application a été réalisée pour un projet d’école. Elle fonctionne sur téléphone et sur ordinateur, s’installe comme une application et reste utilisable sans connexion.

## 1. Présentation

### Le constat
Le soir, il reste souvent quelques produits dans le frigo, pas assez pour une idée de repas. On finit par commander. Des aliments sont jetés et le budget en pâtit.

En France, environ **10 millions de tonnes** de nourriture sont perdues ou gaspillées chaque année, soit près de **150 kg par habitant**. Leur valeur théorique est estimée à **16 milliards d’euros**. Leur production représente **15,3 millions de tonnes d’équivalent CO₂**, soit environ 3 % des émissions du pays (ADEME, 2016 ; sources en partie 9).

### Ce que fait l’appli
Tu indiques ce que tu as. Rest’eco affiche les recettes que tu peux préparer tout de suite, ou presque, et t’indique ce qu’il manque. Les recettes viennent de quatre univers : cuisines du monde, cuisine française revisitée, street food maison, healthy. Des niveaux, des badges et des défis hebdomadaires suivent ta progression.

## 2. Fonctionnalités

**Mon frigo**
- Recherche avec suggestions dans un référentiel de 186 ingrédients classés en 8 catégories.
- Synonymes reconnus, sans tenir compte des accents ni des majuscules. « Spaghetti » ou « penne » comptent comme « pâtes ».
- Ajout rapide par catégorie, suppression d’un ingrédient ou du frigo entier.
- Basiques toujours disponibles (sel, poivre, huile, eau, sucre, farine), modifiables. Ils ne sont jamais comptés comme manquants.

**Recettes**
- 64 recettes, 16 par univers, rédigées comme dans un livre de cuisine : quantités, durées et repères de cuisson.
- Les ingrédients principaux comptent trois fois plus que les facultatifs. Une recette s’affiche s’il lui manque au plus deux ingrédients principaux. Le tri se fait par score, puis par originalité.
- Filtres enregistrés : régime, temps, difficulté, originalité de 1 à 5, nombre de personnes de 1 à 8 et équipement.
- Sans résultat, l’appli propose un filtre à assouplir ou l’ingrédient qui débloque le plus de recettes.
- « Surprends-moi » tire au sort une recette d’originalité 4 ou 5.

**Fiche recette**
- Grande photo, puis une ligne d’informations : temps, personnes, difficulté.
- Onglets « Ingrédients » et « Étapes ». Les quantités suivent le nombre de personnes. Chaque ingrédient indique « Dans ton frigo », « À acheter » ou « Facultatif ».
- Encadrés « Anti-gaspi » et « Astuce ».
- Mode cuisson : une étape par écran en grand texte. L’écran reste allumé si le navigateur le permet.
- Favoris, ajout des manquants à la liste de courses, « J’ai cuisiné ce plat » et « Défier un ami ».

**Favoris, historique et courses**
- Recettes favorites, 20 dernières recettes consultées et plats cuisinés avec leur date.
- Liste de courses sans doublon : cocher, supprimer, ajouter, copier, partager et ranger les articles achetés dans le frigo.

**Mon bilan**
- Repas faits maison, euros économisés, origines découvertes et série de jours consécutifs. Les économies se calculent ainsi : prix d’un menu fast-food (12 € par défaut, modifiable) moins le coût de la recette, multiplié par le nombre de personnes.
- Sept niveaux, de Commis à Chef étoilé.
  - 50 XP par recette, 20 de plus si son originalité est de 4 ou 5, 10 par ingrédient du frigo utilisé, 30 pour une nouvelle origine, 100 par défi réussi.
  - Seuls 3 plats par jour rapportent de l’XP.
- Trois défis par semaine, tirés chaque lundi parmi 21.
- Passeport culinaire : un tampon par origine, 28 au total.
- Album des 64 recettes, avec le pourcentage complété par univers.
- Sept badges à paliers bronze, argent et or, dessinés en SVG.
- Note de 1 à 5 étoiles, case « Je referais cette recette » et classement personnel.

**Partage et preuve sociale**
- Encart sur le gaspillage alimentaire en France, avec des chiffres sourcés.
- Image au format story (1080 × 1920) pour partager un plat, un badge ou un niveau.
- Lien « Défier un ami » qui ouvre directement la recette (`?recette=identifiant`).
- Mode démo communauté, désactivé par défaut, pour la présentation orale. Les notes, classements et activités y sont fictifs et signalés comme tels sur chaque écran, avec un bandeau permanent. L’appli n’a ni serveur ni vrais utilisateurs : en dehors de ce mode, elle n’affiche aucun avis ni compteur d’utilisateurs.

**Réglages** : prix du menu fast-food, basiques, mode démo, crédits photos, présentation et réinitialisation des données (avec confirmation).

## 3. Utilisation

1. Ouvre l’appli et lis les trois écrans de présentation. Ils ne s’affichent qu’une fois.
2. Dans **Mon frigo**, ajoute les ingrédients que tu as.
3. Dans **Recettes**, règle les filtres si besoin, ou touche « Surprends-moi ».
4. Ouvre une recette, touche « Lancer la cuisson », puis « J’ai cuisiné ce plat ».
5. Suis ta progression dans **Mon bilan** : niveau, défis, badges, passeport et album.

Pour tester sur ordinateur sans rien installer, double-clique sur `index.html`. Tout fonctionne, sauf le mode hors connexion, qui demande une adresse web (GitHub Pages).

## 4. Mise en ligne avec GitHub Pages

1. Sur GitHub, ouvre le dépôt, puis l’onglet **Settings**.
2. Dans le menu de gauche, clique sur **Pages**.
3. Dans **Build and deployment**, choisis la source **Deploy from a branch**.
4. Dans **Branch**, choisis **main** et le dossier **/ (root)**, puis **Save**.
5. Après une ou deux minutes, GitHub affiche l’adresse du site, du type `https://ton-pseudo.github.io/nom-du-depot/`.
6. Sur ton téléphone, ouvre cette adresse et choisis « Ajouter à l’écran d’accueil ».

Tous les chemins sont relatifs : l’appli fonctionne dans le sous-dossier du dépôt.

Après une modification, change le numéro `CACHE = 'resteco-v2'` dans `sw.js` (par exemple en `v3`) pour que les téléphones chargent la nouvelle version.

## 5. Design

- Fond crème, textes brun chocolat, un seul accent terracotta (#A84E2F). Contrastes vérifiés au niveau AA.
- Couleurs à plat, sans dégradé, avec une seule ombre douce réservée aux éléments flottants.
- Espacements en multiples de 4 px, tailles de texte de 12, 14, 16, 20, 24 et 32 px.
- Titres en Fraunces, textes en Nunito (Google Fonts).
- Icônes Lucide, au même trait fin partout. Aucun emoji.
- Boutons d’au moins 44 px, navigation au clavier, libellés pour les lecteurs d’écran. Les animations respectent le réglage « réduire les animations ».

## 6. Photos et crédits

Les photos de recettes doivent venir de **Wikimedia Commons** et d’**Openverse**, sous licence CC0, domaine public, CC BY ou CC BY-SA uniquement. Elles sont rangées dans `images/recipes/` (WebP de 600 et 1 200 px de large, format 4:3) et `images/ingredients/` (240 px). Chaque image est listée dans `images/credits.json` avec son titre, son auteur, sa licence, le lien de la licence, sa page source et la mention « image redimensionnée ». La page « Crédits photos » des réglages affiche ces informations.

**État actuel : aucune photo n’est encore intégrée.** Les sites d’images n’étaient pas accessibles depuis l’environnement de développement. En attendant, chaque recette s’affiche sur un aplat beige avec son origine et son nom. L’appli ne montre jamais d’image cassée. Le service worker met les photos en cache au fil de la consultation, sans téléchargement préalable.

Pour ajouter une photo : place `<id>-600.webp` et `<id>-1200.webp` dans `images/recipes/`, ajoute son crédit dans `images/credits.json` et l’entrée correspondante dans `js/photos.js`.

## 7. Organisation des fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page unique de l’application |
| `css/styles.css` | Le design : couleurs, typographie, mise en page mobile et ordinateur |
| `js/ingredients.js` | Les 186 ingrédients, leurs catégories, synonymes et icônes |
| `js/recipes.js` | Les 64 recettes |
| `js/matching.js` | La correspondance frigo et recettes, les filtres et les suggestions |
| `js/gamification.js` | XP, niveaux, badges, défis, passeport et album |
| `js/share.js` | L’image de partage et le lien « Défier un ami » |
| `js/demo.js` | Les données fictives du mode démo |
| `js/icons.js`, `icons/lucide/` | Les icônes Lucide utilisées |
| `js/photos.js`, `images/` | Les photos et leurs crédits |
| `js/app.js` | Stockage, navigation et affichage |
| `manifest.json`, `sw.js`, `icons/` | Installation sur téléphone, mode hors connexion, logo |
| `outils/verifier.js` | Le script de contrôle |

## 8. Contrôle qualité

Le script `outils/verifier.js` se lance avec Node.js, sans installation :

```bash
node outils/verifier.js
```

Il vérifie que chaque recette a sa photo, que les crédits sont complets avec une licence autorisée, qu’il n’y a aucun emoji, aucun tiret long, point d’exclamation ni points de suspension dans les textes affichés, aucune clé API ni donnée sensible, et que les données et les chemins sont cohérents. Tant que les photos manquent, le premier contrôle reste en échec.

## 9. Sources des chiffres

Les chiffres sur le gaspillage alimentaire viennent de l’étude de l’**ADEME** publiée en 2016, « Pertes et gaspillages alimentaires : l’état des lieux et leur gestion par étapes de la chaîne alimentaire ». Pages de vérification :

- Ministère de la Transition écologique, « Gaspillage alimentaire » : https://www.statistiques.developpement-durable.gouv.fr/edition-numerique/economie-circulaire/9-gaspillage-alimentaire.php
- Techniques de l’Ingénieur, « L’ADEME décortique le gaspillage alimentaire » : https://www.techniques-ingenieur.fr/actualite/articles/lademe-decortique-le-gaspillage-alimentaire-34277/
- Banque des Territoires, « Gaspillage alimentaire : l’ADEME en campagne contre le gâchis » : https://www.banquedesterritoires.fr/gaspillage-alimentaire-lademe-en-campagne-contre-le-gachis

Le prix du menu fast-food (12 € par défaut) et le coût des recettes sont des estimations propres à l’appli, modifiables dans les réglages.

## 10. Licences des ressources

- **Icônes** : [Lucide](https://lucide.dev), licence ISC. Le texte de la licence est dans `icons/lucide/LICENSE`.
- **Polices** : Fraunces et Nunito, licence SIL Open Font License 1.1, chargées depuis Google Fonts. Le logo reprend les lettres de Fraunces converties en tracés.
- **Photos** : voir la partie 6 et `images/credits.json`.

## 11. Évolutions possibles

- Reconnaissance des aliments par photo pour remplir le frigo.
- Comptes utilisateurs pour retrouver ses données sur plusieurs appareils.
- Une vraie communauté avec une base de données en ligne, par exemple Supabase ou Firebase.
- Des avis réels sur les recettes, à la place des données fictives du mode démo.
- Des défis entre amis et des recettes proposées par les utilisateurs, avec modération.
