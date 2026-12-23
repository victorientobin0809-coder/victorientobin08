/* Rest'eco : référentiel d'ingrédients
 * Chaque ingrédient : id (unique), name (affiché), cat (catégorie),
 * syn (synonymes et variantes reconnus à la saisie), f (drapeaux régime),
 * icon (icône Lucide, par défaut celle de la catégorie) :
 *   m = viande ou poisson (pas végétarien)   a = produit animal (pas vegan)
 *   g = contient du gluten                    l = contient du lactose
 *   p = contient du porc
 */
(function (root) {
  'use strict';

  var CATEGORIES = [
    { id: 'legumes', name: 'Légumes', icon: 'carrot' },
    { id: 'fruits', name: 'Fruits', icon: 'apple' },
    { id: 'viandes', name: 'Viandes et poissons', icon: 'drumstick' },
    { id: 'laitiers', name: 'Produits laitiers et œufs', icon: 'milk' },
    { id: 'feculents', name: 'Féculents', icon: 'wheat' },
    { id: 'epicerie', name: 'Conserves et épicerie', icon: 'package' },
    { id: 'herbes', name: 'Herbes et épices', icon: 'leaf' },
    { id: 'condiments', name: 'Condiments et sauces', icon: 'amphora' }
  ];
  var CAT_ICON = {};
  CATEGORIES.forEach(function (c) { CAT_ICON[c.id] = c.icon; });

  // icon : icône Lucide propre à l'ingrédient (sinon celle de sa catégorie)
  function I(id, name, cat, syn, f, icon) {
    return { id: id, name: name, cat: cat, syn: syn || [], f: f || '', icon: icon || CAT_ICON[cat] };
  }

  var LIST = [
    // ---- Légumes ----
    I('carotte', 'Carotte', 'legumes', ['carottes', 'fanes de carotte'], '', 'carrot'),
    I('oignon', 'Oignon', 'legumes', ['oignons', 'oignon jaune', 'oignon blanc']),
    I('oignon_rouge', 'Oignon rouge', 'legumes', ['oignons rouges']),
    I('oignon_vert', 'Oignon vert', 'legumes', ['cebette', 'ciboule', 'oignon nouveau', 'oignons verts']),
    I('echalote', 'Échalote', 'legumes', ['echalotes']),
    I('ail', 'Ail', 'legumes', ['gousse d ail', 'gousses d ail', 'ail frais']),
    I('pomme_de_terre', 'Pomme de terre', 'legumes', ['pommes de terre', 'patate', 'patates', 'grenaille']),
    I('patate_douce', 'Patate douce', 'legumes', ['patates douces']),
    I('tomate', 'Tomate', 'legumes', ['tomates', 'tomate cerise', 'tomates cerises', 'tomate grappe']),
    I('courgette', 'Courgette', 'legumes', ['courgettes']),
    I('aubergine', 'Aubergine', 'legumes', ['aubergines']),
    I('poivron', 'Poivron', 'legumes', ['poivrons', 'poivron rouge', 'poivron vert', 'poivron jaune']),
    I('concombre', 'Concombre', 'legumes', ['concombres']),
    I('salade', 'Salade verte', 'legumes', ['salade', 'laitue', 'batavia', 'mache', 'sucrine', 'iceberg', 'feuille de chene'], '', 'leafy-green'),
    I('roquette', 'Roquette', 'legumes', [], '', 'leafy-green'),
    I('epinards', 'Épinards', 'legumes', ['epinard', 'pousses d epinard', 'jeunes pousses'], '', 'leafy-green'),
    I('chou', 'Chou blanc ou vert', 'legumes', ['chou', 'chou blanc', 'chou vert', 'chou pointu', 'chou frise'], '', 'leafy-green'),
    I('chou_rouge', 'Chou rouge', 'legumes', [], '', 'leafy-green'),
    I('chou_fleur', 'Chou-fleur', 'legumes', ['chou fleur', 'choux fleurs'], '', 'leafy-green'),
    I('brocoli', 'Brocoli', 'legumes', ['brocolis'], '', 'leafy-green'),
    I('poireau', 'Poireau', 'legumes', ['poireaux'], '', 'leafy-green'),
    I('champignon', 'Champignons', 'legumes', ['champignon', 'champignons de paris', 'champignon de paris', 'pleurotes', 'shiitake']),
    I('celeri', 'Céleri', 'legumes', ['celeri branche', 'celeri rave'], '', 'leafy-green'),
    I('fenouil', 'Fenouil', 'legumes', []),
    I('betterave', 'Betterave', 'legumes', ['betteraves', 'betterave cuite']),
    I('radis', 'Radis', 'legumes', ['radis rose', 'fanes de radis']),
    I('petits_pois', 'Petits pois', 'legumes', ['petit pois', 'pois'], '', 'bean'),
    I('haricots_verts', 'Haricots verts', 'legumes', ['haricot vert'], '', 'bean'),
    I('mais', 'Maïs', 'legumes', ['mais doux', 'epi de mais']),
    I('avocat', 'Avocat', 'legumes', ['avocats'], '', 'avocado'),
    I('potiron', 'Courge', 'legumes', ['potiron', 'butternut', 'potimarron', 'citrouille', 'courge']),
    I('navet', 'Navet', 'legumes', ['navets']),
    I('panais', 'Panais', 'legumes', [], '', 'carrot'),
    I('asperge', 'Asperges', 'legumes', ['asperge']),
    I('pousses_soja', 'Pousses de soja', 'legumes', ['germes de soja', 'pousse de soja', 'soja frais']),
    I('artichaut', 'Artichaut', 'legumes', ['coeurs d artichaut', 'artichauts']),

    // ---- Fruits ----
    I('pomme', 'Pomme', 'fruits', ['pommes'], '', 'apple'),
    I('poire', 'Poire', 'fruits', ['poires']),
    I('banane', 'Banane', 'fruits', ['bananes'], '', 'banana'),
    I('citron', 'Citron', 'fruits', ['citrons', 'citron jaune', 'jus de citron'], '', 'citrus'),
    I('citron_vert', 'Citron vert', 'fruits', ['citrons verts', 'lime'], '', 'citrus'),
    I('orange', 'Orange', 'fruits', ['oranges', 'jus d orange', 'clementine', 'mandarine'], '', 'citrus'),
    I('pamplemousse', 'Pamplemousse', 'fruits', [], '', 'citrus'),
    I('fraise', 'Fraises', 'fruits', ['fraise'], '', 'cherry'),
    I('framboise', 'Framboises', 'fruits', ['framboise'], '', 'cherry'),
    I('fruits_rouges', 'Fruits rouges', 'fruits', ['myrtilles', 'myrtille', 'mures', 'cassis', 'fruits des bois', 'groseilles'], '', 'cherry'),
    I('mangue', 'Mangue', 'fruits', ['mangues']),
    I('ananas', 'Ananas', 'fruits', []),
    I('kiwi', 'Kiwi', 'fruits', ['kiwis']),
    I('raisin', 'Raisin', 'fruits', ['raisins', 'raisin blanc', 'raisin noir'], '', 'grape'),
    I('peche', 'Pêche', 'fruits', ['peches', 'nectarine', 'brugnon']),
    I('abricot', 'Abricots', 'fruits', ['abricot', 'abricots secs', 'abricot sec']),
    I('figue', 'Figues', 'fruits', ['figue', 'figues seches']),
    I('grenade', 'Grenade', 'fruits', [], '', 'cherry'),
    I('datte', 'Dattes', 'fruits', ['datte']),
    I('melon', 'Melon', 'fruits', ['pasteque']),

    // ---- Viandes et poissons ----
    I('poulet', 'Poulet', 'viandes', ['blanc de poulet', 'filet de poulet', 'cuisse de poulet', 'escalope de poulet', 'pilons'], 'ma', 'drumstick'),
    I('dinde', 'Dinde', 'viandes', ['escalope de dinde', 'blanc de dinde'], 'ma', 'drumstick'),
    I('boeuf', 'Bœuf', 'viandes', ['steak', 'boeuf', 'bavette', 'rumsteck', 'entrecote'], 'ma', 'beef'),
    I('boeuf_hache', 'Bœuf haché', 'viandes', ['viande hachee', 'steak hache', 'hache'], 'ma', 'beef'),
    I('porc', 'Porc', 'viandes', ['echine de porc', 'filet mignon', 'cote de porc', 'roti de porc'], 'map', 'ham'),
    I('lardons', 'Lardons', 'viandes', ['lardon', 'bacon', 'poitrine fumee', 'allumettes'], 'map', 'ham'),
    I('jambon', 'Jambon', 'viandes', ['jambon blanc', 'jambon cru', 'jambon de paris'], 'map', 'ham'),
    I('chorizo', 'Chorizo', 'viandes', [], 'map'),
    I('saucisse', 'Saucisses', 'viandes', ['saucisse', 'knacki', 'saucisse de strasbourg', 'chipolata', 'saucisse de toulouse'], 'map'),
    I('merguez', 'Merguez', 'viandes', [], 'ma'),
    I('agneau', 'Agneau', 'viandes', ['gigot', 'epaule d agneau'], 'ma', 'beef'),
    I('canard', 'Canard', 'viandes', ['magret', 'magret de canard'], 'ma', 'drumstick'),
    I('saumon', 'Saumon', 'viandes', ['pave de saumon', 'filet de saumon'], 'ma', 'fish'),
    I('saumon_fume', 'Saumon fumé', 'viandes', ['truite fumee'], 'ma', 'fish'),
    I('poisson_blanc', 'Poisson blanc', 'viandes', ['cabillaud', 'colin', 'merlu', 'lieu', 'dos de cabillaud', 'filet de poisson', 'poisson'], 'ma', 'fish'),
    I('thon', 'Thon', 'viandes', ['thon en boite', 'thon au naturel', 'miettes de thon'], 'ma', 'fish'),
    I('sardines', 'Sardines', 'viandes', ['sardine', 'sardines en boite', 'maquereau', 'maquereaux'], 'ma', 'fish'),
    I('crevettes', 'Crevettes', 'viandes', ['crevette', 'gambas'], 'ma', 'shrimp'),
    I('moules', 'Moules', 'viandes', ['moule'], 'ma', 'shell'),
    I('surimi', 'Surimi', 'viandes', ['batonnets de surimi'], 'ma', 'fish'),

    // ---- Produits laitiers et œufs ----
    I('oeuf', 'Œufs', 'laitiers', ['oeufs', 'oeuf', 'jaune d oeuf', 'blanc d oeuf'], 'a', 'egg'),
    I('lait', 'Lait', 'laitiers', ['lait demi ecreme', 'lait entier', 'lait ecreme'], 'al', 'milk'),
    I('beurre', 'Beurre', 'laitiers', ['beurre doux', 'beurre demi sel'], 'al'),
    I('creme', 'Crème', 'laitiers', ['creme fraiche', 'creme liquide', 'creme epaisse', 'creme entiere', 'creme semi epaisse'], 'al', 'milk'),
    I('yaourt', 'Yaourt nature', 'laitiers', ['yaourt', 'yaourt grec', 'yogourt', 'yaourt nature', 'skyr'], 'al', 'milk'),
    I('fromage_blanc', 'Fromage blanc', 'laitiers', ['faisselle', 'petit suisse'], 'al', 'milk'),
    I('fromage_rape', 'Fromage râpé', 'laitiers', ['emmental', 'gruyere', 'comte', 'fromage rape', 'fromage', 'beaufort'], 'al', 'cheese'),
    I('parmesan', 'Parmesan', 'laitiers', ['grana padano', 'pecorino'], 'al', 'cheese'),
    I('mozzarella', 'Mozzarella', 'laitiers', ['burrata'], 'al', 'cheese'),
    I('feta', 'Feta', 'laitiers', ['fromage de brebis'], 'al', 'cheese'),
    I('chevre', 'Fromage de chèvre', 'laitiers', ['chevre', 'buche de chevre', 'crottin'], 'al', 'cheese'),
    I('cheddar', 'Cheddar', 'laitiers', ['tranche de cheddar', 'gouda', 'edam'], 'al', 'cheese'),
    I('ricotta', 'Ricotta', 'laitiers', ['fromage frais', 'saint moret', 'philadelphia', 'cream cheese'], 'al', 'cheese'),
    I('camembert', 'Camembert', 'laitiers', ['brie', 'reblochon', 'coulommiers'], 'al', 'cheese'),
    I('mascarpone', 'Mascarpone', 'laitiers', [], 'al', 'cheese'),
    I('raclette', 'Fromage à raclette', 'laitiers', ['raclette', 'morbier'], 'al', 'cheese'),

    // ---- Féculents ----
    I('pates', 'Pâtes', 'feculents', ['pate', 'spaghetti', 'spaghettis', 'penne', 'pennes', 'tagliatelles', 'fusilli', 'coquillettes', 'macaroni', 'farfalle', 'linguine', 'rigatoni', 'torsades'], 'g'),
    I('riz', 'Riz', 'feculents', ['riz basmati', 'riz thai', 'riz rond', 'riz complet', 'riz long', 'riz arborio', 'riz cuit']),
    I('semoule', 'Semoule', 'feculents', ['couscous', 'graine de couscous'], 'g'),
    I('quinoa', 'Quinoa', 'feculents', []),
    I('boulgour', 'Boulgour', 'feculents', ['bulgur', 'blé', 'ebly'], 'g'),
    I('lentilles', 'Lentilles', 'feculents', ['lentilles vertes', 'lentilles du puy', 'lentilles brunes', 'lentille'], '', 'bean'),
    I('lentilles_corail', 'Lentilles corail', 'feculents', ['lentilles rouges', 'lentille corail'], '', 'bean'),
    I('pois_chiches', 'Pois chiches', 'feculents', ['pois chiche'], '', 'bean'),
    I('haricots_rouges', 'Haricots rouges', 'feculents', ['haricot rouge', 'haricots noirs', 'red kidney'], '', 'bean'),
    I('haricots_blancs', 'Haricots blancs', 'feculents', ['haricot blanc', 'lingots', 'flageolets', 'cocos'], '', 'bean'),
    I('pain', 'Pain', 'feculents', ['baguette', 'pain rassis', 'pain de campagne', 'pain complet', 'miche'], 'g', 'croissant'),
    I('pain_mie', 'Pain de mie', 'feculents', ['pain toast', 'pain de mie complet'], 'g', 'croissant'),
    I('pain_burger', 'Pains à burger', 'feculents', ['buns', 'bun', 'pain burger', 'pain a hamburger', 'pain hot dog'], 'g', 'hamburger'),
    I('pain_pita', 'Pain pita', 'feculents', ['pita', 'pitas', 'pain libanais', 'naan'], 'g', 'croissant'),
    I('tortillas', 'Tortillas', 'feculents', ['tortilla', 'wraps', 'wrap', 'galettes de ble', 'fajitas'], 'g', 'croissant'),
    I('nouilles', 'Nouilles', 'feculents', ['nouilles chinoises', 'ramen', 'udon', 'nouilles aux oeufs', 'nouilles de ble'], 'g'),
    I('nouilles_riz', 'Nouilles de riz', 'feculents', ['vermicelles de riz', 'pates de riz', 'pad thai']),
    I('farine', 'Farine', 'feculents', ['farine de ble', 'farine t45', 'farine t55'], 'g'),
    I('flocons_avoine', "Flocons d’avoine", 'feculents', ['avoine', 'flocons d avoine', 'porridge'], 'g', 'wheat'),
    I('polenta', 'Polenta', 'feculents', ['semoule de mais']),
    I('gnocchi', 'Gnocchis', 'feculents', ['gnocchi'], 'g'),
    I('pate_tarte', 'Pâte à tarte', 'feculents', ['pate feuilletee', 'pate brisee', 'pate sablee', 'rouleau de pate'], 'gl', 'croissant'),

    // ---- Conserves et épicerie ----
    I('tomates_concassees', 'Coulis de tomate', 'epicerie', ['tomates concassees', 'sauce tomate', 'passata', 'pulpe de tomate', 'tomates pelees', 'coulis de tomate']),
    I('concentre_tomate', 'Concentré de tomate', 'epicerie', ['double concentre', 'puree de tomate']),
    I('lait_coco', 'Lait de coco', 'epicerie', ['creme de coco', 'lait coco'], '', 'milk'),
    I('bouillon', 'Bouillon', 'epicerie', ['cube de bouillon', 'bouillon cube', 'bouillon de legumes', 'bouillon de volaille', 'fond de volaille'], '', 'soup'),
    I('olives', 'Olives', 'epicerie', ['olive', 'olives noires', 'olives vertes']),
    I('capres', 'Câpres', 'epicerie', ['capre']),
    I('sucre', 'Sucre', 'epicerie', ['sucre en poudre', 'sucre roux', 'cassonade', 'sucre blanc'], '', 'candy'),
    I('miel', 'Miel', 'epicerie', [], 'a', 'droplet'),
    I('sirop_erable', "Sirop d’érable", 'epicerie', ['sirop d agave', 'sirop d erable'], '', 'droplet'),
    I('chocolat', 'Chocolat noir', 'epicerie', ['chocolat', 'chocolat patissier', 'pepites de chocolat'], '', 'candy'),
    I('cacao', 'Cacao en poudre', 'epicerie', ['cacao', 'cacao non sucre'], '', 'candy'),
    I('levure', 'Levure chimique', 'epicerie', ['levure', 'poudre a lever', 'bicarbonate']),
    I('eau', 'Eau', 'epicerie', [], '', 'droplet'),
    I('tofu', 'Tofu', 'epicerie', ['tofu ferme', 'tofu fume', 'tofu soyeux']),
    I('noix', 'Noix', 'epicerie', ['cerneaux de noix', 'noix de pecan', 'noix de cajou'], '', 'nut'),
    I('amandes', 'Amandes', 'epicerie', ['amande', 'poudre d amande', 'amandes effilees'], '', 'nut'),
    I('noisettes', 'Noisettes', 'epicerie', ['noisette'], '', 'nut'),
    I('cacahuetes', 'Cacahuètes', 'epicerie', ['cacahuete', 'arachides'], '', 'nut'),
    I('graines_sesame', 'Graines de sésame', 'epicerie', ['sesame']),
    I('graines', 'Graines (courge, tournesol)', 'epicerie', ['graines de courge', 'graines de tournesol', 'graines de lin', 'graines de chia']),
    I('raisins_secs', 'Raisins secs', 'epicerie', ['raisin sec', 'cranberries sechees'], '', 'grape'),
    I('chapelure', 'Chapelure', 'epicerie', ['panure', 'panko', 'biscottes'], 'g'),
    I('fecule', 'Fécule de maïs', 'epicerie', ['maizena', 'fecule', 'fecule de pomme de terre']),
    I('confiture', 'Confiture', 'epicerie', ['confitures', 'marmelade'], '', 'cherry'),
    I('biscuits', 'Biscuits secs', 'epicerie', ['speculoos', 'petit beurre', 'biscuits'], 'g', 'cookie'),
    I('vin_blanc', 'Vin blanc', 'epicerie', [], '', 'wine'),
    I('corn_flakes', 'Céréales (corn-flakes)', 'epicerie', ['corn flakes', 'cereales', 'cornflakes'], '', 'wheat'),

    // ---- Herbes et épices ----
    I('sel', 'Sel', 'herbes', ['fleur de sel', 'gros sel']),
    I('poivre', 'Poivre', 'herbes', ['poivre noir', 'poivre moulu']),
    I('persil', 'Persil', 'herbes', ['persil plat', 'persil frise']),
    I('coriandre', 'Coriandre', 'herbes', ['coriandre fraiche']),
    I('basilic', 'Basilic', 'herbes', ['basilic frais']),
    I('menthe', 'Menthe', 'herbes', ['menthe fraiche']),
    I('ciboulette', 'Ciboulette', 'herbes', []),
    I('aneth', 'Aneth', 'herbes', []),
    I('thym', 'Thym', 'herbes', []),
    I('romarin', 'Romarin', 'herbes', []),
    I('laurier', 'Laurier', 'herbes', ['feuille de laurier']),
    I('origan', 'Origan', 'herbes', []),
    I('herbes_provence', 'Herbes de Provence', 'herbes', ['herbes de provence', 'herbes sechees']),
    I('cumin', 'Cumin', 'herbes', ['graines de cumin']),
    I('paprika', 'Paprika', 'herbes', ['paprika fume', 'piment doux']),
    I('curry', 'Curry', 'herbes', ['curry en poudre', 'garam masala', 'colombo']),
    I('curcuma', 'Curcuma', 'herbes', []),
    I('cannelle', 'Cannelle', 'herbes', []),
    I('gingembre', 'Gingembre', 'herbes', ['gingembre frais', 'gingembre moulu']),
    I('piment', 'Piment', 'herbes', ['piment rouge', 'piment frais', 'piment d espelette', 'piment de cayenne', 'flocons de piment', 'chili'], '', 'flame'),
    I('ras_el_hanout', 'Ras el-hanout', 'herbes', ['ras el hanout', 'epices tajine', 'epices couscous']),
    I('muscade', 'Noix de muscade', 'herbes', ['muscade']),
    I('vanille', 'Vanille', 'herbes', ['sucre vanille', 'extrait de vanille', 'gousse de vanille']),
    I('zaatar', "Za’atar", 'herbes', ['zaatar', 'zahtar']),
    I('citronnelle', 'Citronnelle', 'herbes', []),
    I('cinq_epices', 'Cinq-épices', 'herbes', ['cinq epices', '5 epices']),

    // ---- Condiments et sauces ----
    I('huile', 'Huile', 'condiments', ['huile d olive', 'huile de tournesol', 'huile de colza', 'huile neutre', 'huile vegetale'], '', 'droplet'),
    I('huile_sesame', 'Huile de sésame', 'condiments', ['huile de sesame grille'], '', 'droplet'),
    I('vinaigre', 'Vinaigre', 'condiments', ['vinaigre de vin', 'vinaigre de cidre', 'vinaigre de riz', 'vinaigre blanc'], '', 'amphora'),
    I('vinaigre_balsamique', 'Vinaigre balsamique', 'condiments', ['balsamique', 'creme de balsamique']),
    I('moutarde', 'Moutarde', 'condiments', ['moutarde de dijon', 'moutarde a l ancienne']),
    I('mayonnaise', 'Mayonnaise', 'condiments', ['mayo'], 'a', 'egg'),
    I('ketchup', 'Ketchup', 'condiments', []),
    I('sauce_soja', 'Sauce soja', 'condiments', ['soja', 'shoyu', 'sauce soja salee', 'sauce soja sucree'], 'g'),
    I('sriracha', 'Sauce piquante', 'condiments', ['sriracha', 'tabasco', 'gochujang', 'sauce pimentee'], '', 'flame'),
    I('harissa', 'Harissa', 'condiments', [], '', 'flame'),
    I('pesto', 'Pesto', 'condiments', ['pesto vert', 'pesto rouge'], 'al'),
    I('tahini', 'Tahini', 'condiments', ['puree de sesame', 'tahin', 'tahine']),
    I('beurre_cacahuete', 'Beurre de cacahuète', 'condiments', ['beurre de cacahuetes', 'puree d arachide', 'beurre d arachide', 'pate d arachide'], '', 'nut'),
    I('nuoc_mam', 'Nuoc-mâm', 'condiments', ['nuoc mam', 'sauce poisson', 'sauce nuoc mam'], 'ma'),
    I('sauce_barbecue', 'Sauce barbecue', 'condiments', ['barbecue', 'bbq']),
    I('pate_curry', 'Pâte de curry', 'condiments', ['pate de curry rouge', 'pate de curry vert', 'pate de curry jaune']),
    I('cornichons', 'Cornichons', 'condiments', ['cornichon', 'pickles']),
    I('sauce_huitre', 'Sauce huître', 'condiments', ['sauce aux huitres'], 'ma'),
    I('wasabi', 'Wasabi', 'condiments', [])
  ];

  var BY_ID = {};
  LIST.forEach(function (ing) { BY_ID[ing.id] = ing; });

  // Basiques « toujours dispo » par défaut
  var DEFAULT_BASICS = ['sel', 'poivre', 'huile', 'eau', 'sucre', 'farine'];

  root.RestecoIngredients = {
    categories: CATEGORIES,
    list: LIST,
    byId: BY_ID,
    defaultBasics: DEFAULT_BASICS
  };
})(typeof window !== 'undefined' ? window : globalThis);
