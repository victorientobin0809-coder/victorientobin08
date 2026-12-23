/* Rest'eco : base de recettes
 * Quantités pour 2 personnes. Ingrédient : [id, quantité, unité, optionnel ?]
 *   quantité null = selon ton goût. Unité vide = à l'unité.
 * diff : 1 facile, 2 moyen, 3 chef. orig : originalité de 1 à 5.
 * equip : équipement nécessaire (tableau vide = sans cuisson).
 * Les régimes compatibles sont calculés automatiquement à partir des ingrédients
 * (voir en bas du fichier).
 * Photos : voir js/photos.js (généré à partir de images/credits.json).
 */
(function (root) {
  'use strict';

  var UNIVERSES = [
    { id: 'monde', name: 'Cuisines du monde', short: 'Monde', icon: 'globe' },
    { id: 'france', name: 'Cuisine française revisitée', short: 'France', icon: 'croissant' },
    { id: 'street', name: 'Street food maison', short: 'Street food', icon: 'sandwich' },
    { id: 'healthy', name: 'Healthy et créatif', short: 'Healthy', icon: 'salad' }
  ];

  // Code court affiché sur les tampons du passeport
  var ORIGIN_CODES = { "Tunisie": "TUN", "Inde": "IND", "Japon": "JPN", "Sénégal": "SEN", "Mexique": "MEX", "Corée du Sud": "KOR", "Thaïlande": "THA", "Mali": "MLI", "Liban": "LBN", "Indonésie": "IDN", "Égypte": "EGY", "Cuba": "CUB", "Maroc": "MAR", "Espagne": "ESP", "Pérou": "PER", "France": "FRA", "Royaume-Uni": "GBR", "États-Unis": "USA", "Turquie": "TUR", "Italie": "ITA", "Allemagne": "DEU", "Vietnam": "VNM", "Belgique": "BEL", "Grèce": "GRC", "Israël": "ISR", "Écosse": "SCO", "Chine": "CHN", "Hawaï": "HAW", "Canada": "CAN", "Suède": "SWE" };

  var R = [
    /* ================= 1. CUISINES DU MONDE ================= */
    {
      id: "shakshuka", name: "Shakshuka épicée", u: "monde", origin: "Tunisie",
      tagline: "Œufs pochés dans une sauce tomate au poivron, relevée au cumin et au paprika.",
      ing: [["oeuf", 4, ""], ["tomates_concassees", 400, "g"], ["poivron", 1, ""], ["oignon", 1, ""], ["ail", 2, "gousse"],
        ["cumin", 1, "c. à c."], ["paprika", 1, "c. à c."], ["huile", 2, "c. à s."], ["feta", 60, "g", 1],
        ["coriandre", null, "", 1], ["pain", null, "", 1]],
      steps: [
        "Émince l’oignon et le poivron en fines lamelles. Hache l’ail.",
        "Fais chauffer 2 c. à s. d’huile dans une grande poêle à feu moyen. Fais revenir l’oignon et le poivron 8\u00a0min, jusqu’à ce qu’ils soient tendres.",
        "Ajoute l’ail, le cumin et le paprika. Remue 30 secondes, le temps que les épices embaument.",
        "Verse le coulis de tomate, sale, poivre et laisse mijoter 10\u00a0min à découvert. La sauce doit napper la cuillère.",
        "Creuse 4 puits avec le dos d’une cuillère et casse un œuf dans chacun.",
        "Couvre et laisse cuire 5 à 7\u00a0min à feu doux. Le blanc doit être pris, le jaune encore coulant.",
        "Parsème de feta émiettée et de coriandre. Sers dans la poêle, avec du pain pour saucer."
      ],
      prep: 10, cook: 25, diff: 1, orig: 2, equip: ["plaques"], cost: 1.8,
      why: "Utilise un poivron ou des tomates un peu fatigués, et les œufs qui approchent de leur date.",
      tip: "Pour vérifier la cuisson, secoue doucement la poêle\u00a0: le blanc ne doit plus trembler autour du jaune."
    },
    {
      id: "dal-coco", name: "Dal de lentilles corail au coco", u: "monde", origin: "Inde",
      tagline: "Lentilles corail fondues dans le lait de coco, parfumées au curry et au gingembre.",
      ing: [["lentilles_corail", 150, "g"], ["lait_coco", 200, "ml"], ["oignon", 1, ""], ["ail", 2, "gousse"],
        ["gingembre", 1, "c. à c."], ["curry", 2, "c. à c."], ["curcuma", 1, "c. à c.", 1], ["tomate", 1, "", 1],
        ["eau", 400, "ml"], ["huile", 1, "c. à s."], ["riz", 120, "g", 1], ["coriandre", null, "", 1]],
      steps: [
        "Rince les lentilles corail à l’eau froide dans une passoire, jusqu’à ce que l’eau soit claire.",
        "Émince l’oignon et hache l’ail. Fais-les revenir 5\u00a0min dans l’huile à feu moyen avec le gingembre.",
        "Ajoute le curry et le curcuma. Remue 1\u00a0min.",
        "Ajoute les lentilles, la tomate coupée en dés et 400\u00a0ml d’eau. Laisse cuire 15\u00a0min à petits bouillons en remuant souvent\u00a0: les lentilles se défont.",
        "Verse le lait de coco, sale et laisse épaissir 5\u00a0min.",
        "Sers avec du riz et quelques feuilles de coriandre."
      ],
      prep: 10, cook: 25, diff: 1, orig: 2, equip: ["plaques"], cost: 1.5,
      why: "Les lentilles corail cuisent en 15\u00a0min sans trempage. Une boîte de lait de coco entamée trouve ici son usage.",
      tip: "Le reste de lait de coco se congèle dans un bac à glaçons. Un cube suffit pour adoucir une soupe."
    },
    {
      id: "okonomiyaki", name: "Okonomiyaki au chou", u: "monde", origin: "Japon",
      tagline: "Galette de chou émincé, nappée de sauce sucrée-salée et de mayonnaise.",
      ing: [["chou", 250, "g"], ["oeuf", 2, ""], ["farine", 80, "g"], ["eau", 80, "ml"], ["oignon_vert", 2, ""],
        ["mayonnaise", 2, "c. à s."], ["ketchup", 2, "c. à s."], ["sauce_soja", 1, "c. à s."], ["huile", 1, "c. à s."],
        ["lardons", 80, "g", 1], ["graines_sesame", null, "", 1]],
      steps: [
        "Émince le chou très finement, en lanières de 2 à 3 mm. Cisèle les oignons verts.",
        "Dans un saladier, fouette les œufs avec la farine et 80\u00a0ml d’eau jusqu’à obtenir une pâte lisse.",
        "Ajoute le chou et les oignons verts. Mélange\u00a0: le chou doit être juste enrobé de pâte.",
        "Fais chauffer l’huile dans une poêle de 24 cm. Fais dorer les lardons 2\u00a0min si tu en as, puis verse la pâte et tasse-la en galette de 2 cm d’épaisseur.",
        "Couvre et cuis 6\u00a0min à feu moyen. Fais glisser la galette sur une assiette, retourne-la dans la poêle et cuis encore 6\u00a0min.",
        "Mélange le ketchup et la sauce soja.",
        "Nappe la galette de cette sauce, trace des lignes de mayonnaise et parsème de sésame."
      ],
      prep: 15, cook: 15, diff: 2, orig: 4, equip: ["plaques"], cost: 1.4,
      why: "Un quart de chou oublié au fond du bac suffit pour deux galettes.",
      tip: "Une carotte râpée ou un poireau émincé peuvent remplacer une partie du chou."
    },
    {
      id: "yassa", name: "Poulet yassa", u: "monde", origin: "Sénégal",
      tagline: "Poulet mariné au citron et à la moutarde, sur un lit d’oignons confits.",
      ing: [["poulet", 300, "g"], ["oignon", 3, ""], ["citron", 2, ""], ["moutarde", 1, "c. à s."], ["ail", 2, "gousse"],
        ["huile", 2, "c. à s."], ["riz", 150, "g"], ["piment", null, "", 1], ["olives", null, "", 1]],
      steps: [
        "Coupe le poulet en morceaux de 4 cm. Émince les oignons en fines lamelles.",
        "Dans un saladier, mélange le jus des 2 citrons, la moutarde, l’ail écrasé, du sel et du poivre. Ajoute le poulet et les oignons, puis laisse mariner au moins 15\u00a0min.",
        "Égoutte le poulet et fais-le dorer 5\u00a0min dans l’huile chaude, dans une cocotte. Réserve-le.",
        "Mets les oignons égouttés dans la cocotte et fais-les fondre 15\u00a0min à feu doux. Ils doivent être translucides et légèrement dorés.",
        "Remets le poulet, ajoute le reste de marinade et 150\u00a0ml d’eau. Couvre et laisse mijoter 15\u00a0min.",
        "Pendant ce temps, fais cuire le riz. Sers avec du piment et quelques olives si tu aimes."
      ],
      prep: 20, cook: 35, diff: 2, orig: 3, equip: ["plaques"], cost: 2.6,
      why: "Trois oignons et deux citrons suffisent pour faire la sauce. Rien d’autre à acheter.",
      tip: "Lance la marinade le matin et garde-la au frais\u00a0: le poulet sera plus tendre le soir."
    },
    {
      id: "huevos-rancheros", name: "Huevos rancheros", u: "monde", origin: "Mexique",
      tagline: "Tortillas grillées, haricots rouges écrasés, œufs au plat et salsa crue.",
      ing: [["tortillas", 4, ""], ["oeuf", 4, ""], ["haricots_rouges", 250, "g"], ["tomate", 2, ""], ["oignon", 1, ""],
        ["piment", null, ""], ["cumin", 1, "c. à c."], ["huile", 2, "c. à s."], ["avocat", 1, "", 1],
        ["coriandre", null, "", 1], ["citron_vert", 1, "", 1]],
      steps: [
        "Coupe les tomates et l’oignon en petits dés. Mets un tiers de côté avec un filet de citron vert et du sel\u00a0: c’est la salsa.",
        "Fais revenir le reste 5\u00a0min dans 1 c. à s. d’huile. Ajoute les haricots égouttés et le cumin, puis écrase-les grossièrement à la fourchette.",
        "Fais griller les tortillas 1\u00a0min de chaque côté dans une poêle sèche.",
        "Fais cuire les œufs au plat dans le reste d’huile, 3\u00a0min à feu moyen.",
        "Garnis chaque tortilla de haricots, d’un œuf et de salsa. Ajoute l’avocat en tranches, la coriandre et du piment."
      ],
      prep: 10, cook: 15, diff: 1, orig: 3, equip: ["plaques"], cost: 1.9,
      why: "Des tortillas qui commencent à sécher deviennent plus croustillantes une fois grillées.",
      tip: "Rince les haricots en conserve sous l’eau froide\u00a0: ils perdent leur goût de jus de boîte."
    },
    {
      id: "bibimbap", name: "Bibimbap express", u: "monde", origin: "Corée du Sud",
      tagline: "Bol de riz garni de légumes sautés et d’un œuf, avec une sauce soja pimentée.",
      ing: [["riz", 150, "g"], ["oeuf", 2, ""], ["carotte", 1, ""], ["courgette", 1, ""], ["epinards", 100, "g"],
        ["sauce_soja", 2, "c. à s."], ["huile_sesame", 1, "c. à s."], ["ail", 1, "gousse"], ["sriracha", 1, "c. à c."],
        ["boeuf_hache", 150, "g", 1], ["graines_sesame", null, "", 1]],
      steps: [
        "Fais cuire le riz.",
        "Coupe la carotte et la courgette en bâtonnets de 5 mm.",
        "Fais sauter chaque légume séparément 3\u00a0min avec un peu d’huile de sésame et d’ail. Fais tomber les épinards 1\u00a0min à la fin.",
        "Si tu as de la viande hachée, fais-la dorer 5\u00a0min avec 1 c. à s. de sauce soja.",
        "Fais cuire les œufs au plat, en gardant le jaune coulant.",
        "Répartis le riz dans deux bols et dispose les légumes en petits tas, puis la viande et l’œuf. Mélange le reste de sauce soja avec la sauce piquante et verse-la dessus."
      ],
      prep: 15, cook: 20, diff: 2, orig: 3, equip: ["plaques"], cost: 2.2,
      why: "Un bon moyen d’écouler les petites quantités de légumes\u00a0: chacun a sa place dans le bol.",
      tip: "Le riz cuit la veille colle moins. Réchauffe-le 2\u00a0min à la poêle avant de garnir."
    },
    {
      id: "pad-thai", name: "Pad thaï maison", u: "monde", origin: "Thaïlande",
      tagline: "Nouilles de riz sautées à l’œuf, sauce soja et citron vert, cacahuètes concassées.",
      ing: [["nouilles_riz", 150, "g"], ["oeuf", 2, ""], ["cacahuetes", 40, "g"], ["citron_vert", 1, ""],
        ["sauce_soja", 3, "c. à s."], ["sucre", 1, "c. à s."], ["oignon_vert", 2, ""], ["ail", 1, "gousse"],
        ["huile", 2, "c. à s."], ["crevettes", 150, "g", 1], ["pousses_soja", 100, "g", 1], ["tofu", 100, "g", 1]],
      steps: [
        "Fais tremper les nouilles de riz 10\u00a0min dans de l’eau très chaude, puis égoutte-les.",
        "Mélange la sauce soja, le sucre et le jus d’un demi-citron vert.",
        "Fais chauffer l’huile dans une grande poêle à feu vif. Fais sauter l’ail haché avec les crevettes ou le tofu en dés pendant 3\u00a0min.",
        "Pousse le tout sur le côté, casse les œufs et brouille-les 1\u00a0min.",
        "Ajoute les nouilles et la sauce. Mélange 2\u00a0min à feu vif.",
        "Ajoute les pousses de soja et les oignons verts. Sers avec les cacahuètes concassées et un quartier de citron vert."
      ],
      prep: 15, cook: 10, diff: 2, orig: 3, equip: ["plaques"], cost: 2.4,
      why: "Prêt en 25\u00a0min avec des produits de placard. Les crevettes ou le tofu sont facultatifs.",
      tip: "Un reste de chou émincé finement remplace les pousses de soja."
    },
    {
      id: "mafe", name: "Mafé de poulet", u: "monde", origin: "Mali",
      tagline: "Poulet et légumes mijotés dans une sauce à l’arachide et à la tomate.",
      ing: [["poulet", 300, "g"], ["beurre_cacahuete", 3, "c. à s."], ["concentre_tomate", 2, "c. à s."],
        ["oignon", 1, ""], ["carotte", 2, ""], ["ail", 2, "gousse"], ["huile", 1, "c. à s."], ["eau", 400, "ml"],
        ["riz", 150, "g"], ["patate_douce", 1, "", 1], ["piment", null, "", 1]],
      steps: [
        "Coupe le poulet en morceaux, l’oignon en lamelles, les carottes et la patate douce en dés de 2 cm.",
        "Fais dorer le poulet 5\u00a0min dans l’huile, dans une cocotte. Ajoute l’oignon et l’ail, puis cuis encore 5\u00a0min.",
        "Ajoute le concentré de tomate et remue 1\u00a0min.",
        "Délaye le beurre de cacahuète dans 400\u00a0ml d’eau chaude et verse dans la cocotte.",
        "Ajoute les légumes et sale. Couvre et laisse mijoter 25\u00a0min en remuant de temps en temps. La sauce doit être épaisse et brillante.",
        "Sers sur du riz, avec un peu de piment si tu aimes."
      ],
      prep: 15, cook: 35, diff: 1, orig: 3, equip: ["plaques"], cost: 2.3,
      why: "Le pot de beurre de cacahuète sert de base à la sauce. Les carottes molles y cuisent très bien.",
      tip: "Une courge ou un navet peuvent remplacer la patate douce."
    },
    {
      id: "mujadara", name: "Mujadara aux oignons croustillants", u: "monde", origin: "Liban",
      tagline: "Riz et lentilles au cumin, servis avec des oignons frits bien dorés.",
      ing: [["lentilles", 120, "g"], ["riz", 100, "g"], ["oignon", 3, ""], ["cumin", 1, "c. à c."], ["huile", 4, "c. à s."],
        ["eau", 600, "ml"], ["yaourt", 125, "g", 1], ["concombre", 1, "", 1]],
      steps: [
        "Fais cuire les lentilles 15\u00a0min dans 600\u00a0ml d’eau salée, sans égoutter.",
        "Pendant ce temps, émince finement les oignons. Fais-les frire 20\u00a0min à feu moyen dans l’huile, en remuant, jusqu’à ce qu’ils soient brun foncé.",
        "Ajoute le riz et le cumin aux lentilles, avec un peu d’eau si elles sont à sec. Couvre et cuis 15\u00a0min à feu doux.",
        "Mélange la moitié des oignons au riz et aux lentilles.",
        "Sers avec le reste des oignons dessus. Accompagne d’un yaourt mélangé au concombre râpé."
      ],
      prep: 10, cook: 35, diff: 1, orig: 3, equip: ["plaques"], cost: 0.9,
      why: "Moins d’un euro par personne, avec des produits secs qui se gardent des mois.",
      tip: "Garde l’huile de cuisson des oignons\u00a0: elle parfume une vinaigrette."
    },
    {
      id: "nasi-goreng", name: "Nasi goreng", u: "monde", origin: "Indonésie",
      tagline: "Riz sauté à la sauce soja avec légumes, servi avec un œuf au plat.",
      ing: [["riz", 150, "g"], ["oeuf", 2, ""], ["oignon", 1, ""], ["ail", 2, "gousse"], ["sauce_soja", 3, "c. à s."],
        ["carotte", 1, ""], ["petits_pois", 80, "g", 1], ["poulet", 150, "g", 1], ["piment", null, "", 1],
        ["huile", 2, "c. à s."], ["concombre", 1, "", 1]],
      steps: [
        "Prends du riz cuit la veille. Sinon, fais-le cuire et étale-le sur une assiette pour qu’il refroidisse.",
        "Fais chauffer l’huile à feu vif. Fais revenir l’oignon, l’ail et le piment hachés pendant 3\u00a0min.",
        "Ajoute la carotte en petits dés, les petits pois et le poulet en lamelles. Fais sauter 5\u00a0min.",
        "Ajoute le riz et la sauce soja. Fais sauter 4\u00a0min en remuant sans arrêt.",
        "Fais cuire les œufs au plat. Sers chaque assiette avec un œuf et quelques rondelles de concombre."
      ],
      prep: 10, cook: 15, diff: 1, orig: 3, equip: ["plaques"], cost: 1.6,
      why: "Conçu pour le riz de la veille. Les restes de légumes et de viande y trouvent leur place.",
      tip: "Le riz froid saute mieux\u00a0: ses grains restent séparés."
    },
    {
      id: "falafels-four", name: "Falafels au four", u: "monde", origin: "Égypte",
      tagline: "Boulettes de pois chiches aux herbes et au cumin, dorées au four.",
      ing: [["pois_chiches", 250, "g"], ["oignon", 1, ""], ["ail", 2, "gousse"], ["persil", 1, "poignée"],
        ["cumin", 2, "c. à c."], ["farine", 2, "c. à s."], ["huile", 2, "c. à s."], ["coriandre", 1, "poignée", 1],
        ["tahini", 2, "c. à s.", 1], ["citron", 1, "", 1], ["pain_pita", 2, "", 1]],
      steps: [
        "Préchauffe le four à 200\u00a0°C.",
        "Égoutte les pois chiches et sèche-les dans un torchon propre.",
        "Mixe-les ou écrase-les avec l’oignon, l’ail, le persil, la coriandre, le cumin, la farine, du sel et du poivre. La pâte doit se tenir quand tu la presses.",
        "Forme 12 boulettes légèrement aplaties et pose-les sur une plaque huilée.",
        "Badigeonne-les d’huile et enfourne 25\u00a0min. Retourne-les à mi-cuisson.",
        "Mélange le tahini, le jus de citron et 2 c. à s. d’eau pour la sauce. Sers dans un pain pita."
      ],
      prep: 20, cook: 25, diff: 2, orig: 3, equip: ["four"], cost: 1.2,
      why: "Une boîte de pois chiches et une poignée d’herbes un peu fanées suffisent.",
      tip: "Garde le jus des pois chiches\u00a0: il se monte en neige comme un blanc d’œuf."
    },
    {
      id: "picadillo", name: "Picadillo cubain", u: "monde", origin: "Cuba",
      tagline: "Bœuf haché mijoté à la tomate, avec olives et raisins secs.",
      ing: [["boeuf_hache", 300, "g"], ["tomates_concassees", 200, "g"], ["oignon", 1, ""], ["poivron", 1, ""],
        ["olives", 50, "g"], ["raisins_secs", 30, "g"], ["cumin", 1, "c. à c."], ["ail", 2, "gousse"],
        ["huile", 1, "c. à s."], ["riz", 150, "g"], ["capres", 1, "c. à s.", 1]],
      steps: [
        "Fais cuire le riz.",
        "Hache l’oignon, le poivron et l’ail. Fais-les revenir 5\u00a0min dans l’huile.",
        "Ajoute la viande et fais-la dorer 5\u00a0min en l’émiettant à la spatule.",
        "Ajoute le cumin, le coulis de tomate, les olives coupées en rondelles, les raisins secs et les câpres.",
        "Laisse mijoter 15\u00a0min à feu doux. Rectifie l’assaisonnement et sers avec le riz."
      ],
      prep: 10, cook: 25, diff: 1, orig: 4, equip: ["plaques"], cost: 2.5,
      why: "Un fond de sachet de raisins secs et quelques olives suffisent pour changer un plat de viande hachée.",
      tip: "Le reste fait une garniture de tacos pour le lendemain."
    },
    {
      id: "tajine-legumes", name: "Tajine de légumes aux abricots", u: "monde", origin: "Maroc",
      tagline: "Légumes et pois chiches mijotés au ras el-hanout, avec des abricots.",
      ing: [["carotte", 2, ""], ["courgette", 1, ""], ["pois_chiches", 200, "g"], ["oignon", 1, ""], ["abricot", 6, ""],
        ["ras_el_hanout", 2, "c. à c."], ["huile", 2, "c. à s."], ["eau", 300, "ml"], ["semoule", 120, "g"],
        ["coriandre", null, "", 1], ["amandes", 30, "g", 1]],
      steps: [
        "Coupe les carottes, la courgette et l’oignon en gros morceaux.",
        "Fais revenir l’oignon 3\u00a0min dans l’huile, dans une cocotte. Ajoute le ras el-hanout et remue 30 secondes.",
        "Ajoute les carottes, 300\u00a0ml d’eau et du sel. Couvre et cuis 15\u00a0min.",
        "Ajoute la courgette, les pois chiches égouttés et les abricots coupés en deux. Cuis encore 15\u00a0min à couvert.",
        "Prépare la semoule\u00a0: verse dessus le même volume d’eau bouillante salée, couvre 5\u00a0min puis égraine à la fourchette.",
        "Sers avec de la coriandre et des amandes grillées 3\u00a0min à la poêle sèche."
      ],
      prep: 15, cook: 30, diff: 1, orig: 3, equip: ["plaques"], cost: 1.7,
      why: "Une cocotte suffit, pas besoin de plat à tajine. Les légumes racines du bac y cuisent tous.",
      tip: "Sans abricots secs, une poignée de raisins secs apporte la même douceur."
    },
    {
      id: "gado-gado", name: "Gado-gado", u: "monde", origin: "Indonésie",
      tagline: "Légumes tièdes et œufs durs, nappés d’une sauce à la cacahuète.",
      ing: [["pomme_de_terre", 2, ""], ["haricots_verts", 150, "g"], ["oeuf", 2, ""], ["chou", 100, "g"],
        ["concombre", 0.5, ""], ["beurre_cacahuete", 3, "c. à s."], ["sauce_soja", 1, "c. à s."], ["citron_vert", 1, ""],
        ["sriracha", 1, "c. à c.", 1], ["tofu", 100, "g", 1]],
      steps: [
        "Coupe les pommes de terre en morceaux et fais-les cuire 15\u00a0min dans l’eau salée. Ajoute les haricots verts pour les 6 dernières minutes.",
        "Fais cuire les œufs 9\u00a0min dans l’eau bouillante. Passe-les sous l’eau froide et écale-les.",
        "Émince finement le chou et coupe le concombre en rondelles.",
        "Mélange le beurre de cacahuète, la sauce soja, le jus du citron vert, la sauce piquante et 4 c. à s. d’eau chaude.",
        "Dispose les légumes et les œufs coupés en deux dans les assiettes. Nappe de sauce."
      ],
      prep: 15, cook: 20, diff: 1, orig: 4, equip: ["plaques"], cost: 1.6,
      why: "La sauce transforme des légumes cuits ordinaires en plat complet.",
      tip: "Cette sauce se garde 3 jours au frais et accompagne n’importe quel reste de légumes."
    },
    {
      id: "patatas-bravas", name: "Patatas bravas", u: "monde", origin: "Espagne",
      tagline: "Pommes de terre rôties au paprika, sauce tomate pimentée et mayonnaise à l’ail.",
      ing: [["pomme_de_terre", 600, "g"], ["tomates_concassees", 200, "g"], ["paprika", 2, "c. à c."], ["ail", 2, "gousse"],
        ["mayonnaise", 3, "c. à s."], ["huile", 3, "c. à s."], ["piment", null, "", 1], ["persil", null, "", 1]],
      steps: [
        "Préchauffe le four à 220\u00a0°C.",
        "Coupe les pommes de terre en cubes de 2 cm, sans les éplucher. Mélange-les avec 2 c. à s. d’huile, du sel et 1 c. à c. de paprika.",
        "Étale-les sur une plaque et enfourne 35\u00a0min. Remue à mi-cuisson.",
        "Fais réduire le coulis de tomate 10\u00a0min à feu doux avec 1 gousse d’ail hachée, le reste de paprika et le piment.",
        "Mélange la mayonnaise avec l’autre gousse d’ail râpée.",
        "Sers les pommes de terre avec les deux sauces et un peu de persil."
      ],
      prep: 10, cook: 35, diff: 1, orig: 2, equip: ["four","plaques"], cost: 1.1,
      why: "Les pommes de terre qui commencent à germer sont parfaites ici, une fois les germes retirés.",
      tip: "Garde la peau\u00a0: elle rend les cubes plus croustillants."
    },
    {
      id: "chana-masala", name: "Chana masala aux épinards", u: "monde", origin: "Inde",
      tagline: "Curry de pois chiches à la tomate, avec des épinards en fin de cuisson.",
      ing: [["pois_chiches", 400, "g"], ["tomates_concassees", 300, "g"], ["oignon", 1, ""], ["ail", 2, "gousse"],
        ["gingembre", 1, "c. à c."], ["curry", 2, "c. à c."], ["cumin", 1, "c. à c."], ["huile", 2, "c. à s."],
        ["epinards", 100, "g", 1], ["riz", 150, "g", 1], ["yaourt", 100, "g", 1], ["citron", 0.5, "", 1]],
      steps: [
        "Hache l’oignon et fais-le revenir 6\u00a0min dans l’huile, jusqu’à ce qu’il dore.",
        "Ajoute l’ail haché, le gingembre, le curry et le cumin. Remue 1\u00a0min.",
        "Ajoute le coulis de tomate et les pois chiches égouttés. Laisse mijoter 15\u00a0min à feu doux.",
        "Ajoute les épinards et laisse-les tomber 2\u00a0min. Arrose d’un filet de jus de citron.",
        "Sers avec du riz et une cuillère de yaourt."
      ],
      prep: 10, cook: 22, diff: 1, orig: 2, equip: ["plaques"], cost: 1.3,
      why: "Deux conserves et un oignon suffisent pour un plat complet.",
      tip: "Le curry est meilleur le lendemain. Prépare une double quantité."
    },

    /* ================= 2. CUISINE FRANÇAISE REVISITÉE ================= */
    {
      id: "croque-pesto", name: "Croque pesto-mozza", u: "france", origin: "France",
      tagline: "Croque-monsieur au pesto, à la tomate et à la mozzarella.",
      ing: [["pain_mie", 4, "tranche"], ["mozzarella", 125, "g"], ["pesto", 2, "c. à s."], ["tomate", 1, ""],
        ["beurre", 15, "g"], ["jambon", 2, "tranche", 1], ["roquette", 1, "poignée", 1]],
      steps: [
        "Préchauffe le four à 200\u00a0°C.",
        "Tartine 2 tranches de pain de mie avec le pesto.",
        "Ajoute la tomate en rondelles fines, le jambon si tu en as, puis la mozzarella en tranches.",
        "Referme avec les 2 autres tranches. Beurre légèrement l’extérieur.",
        "Enfourne 10\u00a0min, jusqu’à ce que le pain soit doré et la mozzarella fondue. À la poêle, compte 3\u00a0min par face à couvert.",
        "Sers avec une poignée de roquette."
      ],
      prep: 5, cook: 10, diff: 1, orig: 2, equip: ["four"], cost: 1.6,
      why: "Le pain de mie qui commence à sécher grille mieux. Un fond de pot de pesto suffit.",
      tip: "Égoutte bien la mozzarella sur du papier absorbant\u00a0: le pain restera croustillant."
    },
    {
      id: "parmentier-patate-douce", name: "Parmentier patate douce et lentilles", u: "france", origin: "France",
      tagline: "Lentilles mijotées aux légumes, sous une purée de patate douce gratinée.",
      ing: [["patate_douce", 2, ""], ["lentilles", 120, "g"], ["carotte", 1, ""], ["oignon", 1, ""], ["beurre", 20, "g"],
        ["thym", 1, "c. à c."], ["concentre_tomate", 1, "c. à s."], ["fromage_rape", 50, "g", 1], ["lait", 50, "ml", 1]],
      steps: [
        "Préchauffe le four à 200\u00a0°C. Fais cuire les lentilles 20\u00a0min dans l’eau salée.",
        "Épluche les patates douces et coupe-les en cubes. Fais-les cuire 15\u00a0min à l’eau, puis écrase-les avec le beurre et le lait.",
        "Coupe l’oignon et la carotte en petits dés. Fais-les revenir 8\u00a0min, puis ajoute le concentré de tomate, le thym et les lentilles égouttées.",
        "Étale les lentilles dans un plat à gratin. Recouvre de purée, puis de fromage râpé.",
        "Enfourne 15\u00a0min, jusqu’à ce que le dessus soit doré."
      ],
      prep: 20, cook: 35, diff: 1, orig: 3, equip: ["plaques","four"], cost: 1.5,
      why: "Une version sans viande du hachis parmentier, avec des lentilles du placard.",
      tip: "Ce plat se congèle bien en portions individuelles, jusqu’à 3 mois."
    },
    {
      id: "quiche-sans-pate", name: "Quiche sans pâte poireau-chèvre", u: "france", origin: "France",
      tagline: "Poireaux fondus et chèvre dans un appareil à quiche, cuit sans pâte.",
      ing: [["poireau", 2, ""], ["oeuf", 3, ""], ["creme", 100, "ml"], ["lait", 150, "ml"], ["chevre", 100, "g"],
        ["farine", 40, "g"], ["beurre", 10, "g"], ["muscade", null, "", 1], ["lardons", 100, "g", 1]],
      steps: [
        "Préchauffe le four à 180\u00a0°C. Beurre un plat de 22 cm.",
        "Émince les poireaux, vert compris. Fais-les fondre 10\u00a0min dans le beurre, avec les lardons si tu en as.",
        "Fouette les œufs avec la farine, puis ajoute la crème et le lait. Sale, poivre et râpe un peu de muscade.",
        "Étale les poireaux dans le plat, verse l’appareil et parsème de chèvre émietté.",
        "Enfourne 30\u00a0min. Le centre doit être pris et le dessus doré."
      ],
      prep: 15, cook: 40, diff: 1, orig: 2, equip: ["plaques","four"], cost: 2,
      why: "Sans pâte à étaler, la préparation prend 15\u00a0min. Le vert des poireaux est utilisé aussi.",
      tip: "Elle se mange froide le lendemain, en lunch box."
    },
    {
      id: "ratatouille-poele", name: "Ratatouille express et œuf coulant", u: "france", origin: "France",
      tagline: "Ratatouille à la poêle en 25\u00a0min, servie avec un œuf mollet.",
      ing: [["courgette", 1, ""], ["aubergine", 1, ""], ["poivron", 1, ""], ["tomate", 2, ""], ["oignon", 1, ""],
        ["ail", 2, "gousse"], ["herbes_provence", 1, "c. à c."], ["huile", 3, "c. à s."], ["oeuf", 2, "", 1],
        ["basilic", null, "", 1]],
      steps: [
        "Coupe tous les légumes en dés de 1 cm\u00a0: plus ils sont petits, plus ils cuisent vite.",
        "Fais revenir l’aubergine 5\u00a0min dans 2 c. à s. d’huile, à feu moyen.",
        "Ajoute le reste d’huile, l’oignon, le poivron et la courgette. Après 5\u00a0min, ajoute les tomates, l’ail et les herbes.",
        "Couvre et laisse mijoter 15\u00a0min. Sale et poivre.",
        "Fais cuire les œufs 6\u00a0min dans l’eau bouillante, passe-les sous l’eau froide et écale-les. Pose-les sur la ratatouille."
      ],
      prep: 15, cook: 25, diff: 1, orig: 1, equip: ["plaques"], cost: 1.7,
      why: "Une courgette, une aubergine et deux tomates un peu molles font un plat entier.",
      tip: "Le reste sert de sauce pour des pâtes ou de garniture de tarte."
    },
    {
      id: "gratin-choufleur-curry", name: "Gratin de chou-fleur au curry", u: "france", origin: "France",
      tagline: "Bouquets de chou-fleur gratinés sous une crème au curry.",
      ing: [["chou_fleur", 1, ""], ["creme", 200, "ml"], ["fromage_rape", 80, "g"], ["curry", 1, "c. à c."],
        ["ail", 1, "gousse"], ["amandes", 20, "g", 1], ["chapelure", 2, "c. à s.", 1]],
      steps: [
        "Préchauffe le four à 200\u00a0°C.",
        "Détaille le chou-fleur en bouquets. Fais-les cuire 8\u00a0min dans l’eau salée, puis égoutte-les bien.",
        "Mélange la crème, le curry, l’ail râpé, du sel et du poivre.",
        "Dispose le chou-fleur dans un plat. Nappe de crème, puis couvre de fromage râpé, de chapelure et d’amandes concassées.",
        "Enfourne 20\u00a0min, jusqu’à ce que le dessus soit gratiné."
      ],
      prep: 10, cook: 30, diff: 1, orig: 3, equip: ["plaques","four"], cost: 1.9,
      why: "Le trognon et les feuilles du chou-fleur se mangent aussi\u00a0: émince-les et ajoute-les au plat.",
      tip: "Égoutte le chou-fleur 5\u00a0min dans la passoire\u00a0: le gratin ne rendra pas d’eau."
    },
    {
      id: "tartiflette-pates", name: "Croziflette express aux pâtes", u: "france", origin: "France",
      tagline: "Pâtes, lardons et oignons nappés de fromage fondu, à la poêle.",
      ing: [["pates", 200, "g"], ["camembert", 150, "g"], ["oignon", 1, ""], ["creme", 100, "ml"], ["lardons", 100, "g"],
        ["vin_blanc", 50, "ml", 1], ["salade", null, "", 1]],
      steps: [
        "Fais cuire les pâtes al dente dans l’eau salée.",
        "Fais revenir les lardons et l’oignon émincé 6\u00a0min dans une grande poêle.",
        "Verse le vin blanc et gratte le fond. Ajoute la crème et la moitié du fromage en morceaux, puis laisse fondre 2\u00a0min.",
        "Ajoute les pâtes égouttées et mélange. Poivre.",
        "Pose le reste du fromage dessus et couvre 2\u00a0min pour qu’il fonde. Sers avec une salade verte."
      ],
      prep: 5, cook: 15, diff: 1, orig: 2, equip: ["plaques"], cost: 2.4,
      why: "Un reste de camembert ou de reblochon suffit. Aucun passage au four.",
      tip: "Garde un peu d’eau de cuisson des pâtes\u00a0: elle rend la sauce plus onctueuse."
    },
    {
      id: "pain-perdu-sale", name: "Pain perdu salé tomate-basilic", u: "france", origin: "France",
      tagline: "Tranches de pain rassis dorées à la poêle, garnies de tomate et de fromage.",
      ing: [["pain", 6, "tranche"], ["oeuf", 2, ""], ["lait", 150, "ml"], ["tomate", 2, ""], ["fromage_rape", 60, "g"],
        ["beurre", 15, "g"], ["basilic", null, "", 1], ["jambon", 2, "tranche", 1]],
      steps: [
        "Fouette les œufs avec le lait, du sel et du poivre dans une assiette creuse.",
        "Trempe chaque tranche de pain 10 secondes de chaque côté.",
        "Fais-les dorer 3\u00a0min par face dans le beurre, à feu moyen.",
        "Retourne-les une dernière fois. Ajoute les rondelles de tomate, le jambon et le fromage, puis couvre 2\u00a0min.",
        "Parsème de basilic et sers avec une salade."
      ],
      prep: 10, cook: 10, diff: 1, orig: 3, equip: ["plaques"], cost: 1.2,
      why: "Le pain sec absorbe mieux le mélange œufs-lait que le pain frais.",
      tip: "Le pain de 2 ou 3 jours donne le meilleur résultat."
    },
    {
      id: "veloute-carotte-orange", name: "Velouté carotte, orange et gingembre", u: "france", origin: "France",
      tagline: "Velouté de carottes au jus d’orange et au gingembre.",
      ing: [["carotte", 5, ""], ["orange", 1, ""], ["gingembre", 1, "c. à c."], ["oignon", 1, ""], ["bouillon", 1, ""],
        ["eau", 600, "ml"], ["huile", 1, "c. à s."], ["creme", 2, "c. à s.", 1], ["graines", 1, "c. à s.", 1]],
      steps: [
        "Épluche les carottes et coupe-les en rondelles. Émince l’oignon.",
        "Fais-les revenir 5\u00a0min dans l’huile avec le gingembre.",
        "Ajoute 600\u00a0ml d’eau et le bouillon émietté. Cuis 20\u00a0min à couvert\u00a0: les carottes doivent s’écraser sous la fourchette.",
        "Ajoute le jus de l’orange et un peu de zeste râpé. Mixe jusqu’à obtenir une texture lisse.",
        "Sers avec une cuillère de crème et des graines grillées 2\u00a0min à la poêle sèche."
      ],
      prep: 10, cook: 25, diff: 1, orig: 3, equip: ["plaques"], cost: 0.9,
      why: "Les carottes un peu molles conviennent parfaitement à une soupe mixée.",
      tip: "Les épluchures, mélangées à un filet d’huile et rôties 15\u00a0min à 200\u00a0°C, font des chips."
    },
    {
      id: "poulet-moutarde-miel", name: "Poulet moutarde et miel", u: "france", origin: "France",
      tagline: "Poulet poêlé dans une sauce crémeuse à la moutarde et au miel.",
      ing: [["poulet", 300, "g"], ["moutarde", 2, "c. à s."], ["miel", 1, "c. à s."], ["creme", 100, "ml"],
        ["oignon", 1, ""], ["huile", 1, "c. à s."], ["riz", 150, "g", 1], ["thym", null, "", 1]],
      steps: [
        "Coupe le poulet en morceaux et l’oignon en lamelles.",
        "Fais dorer le poulet 6\u00a0min dans l’huile. Ajoute l’oignon et cuis 3\u00a0min.",
        "Mélange la moutarde, le miel et la crème. Verse dans la poêle.",
        "Ajoute le thym et laisse mijoter 8\u00a0min à feu doux. La sauce doit napper le poulet. Sale et poivre.",
        "Sers avec du riz, des pâtes ou des légumes."
      ],
      prep: 5, cook: 20, diff: 1, orig: 2, equip: ["plaques"], cost: 2.5,
      why: "Trois produits du placard suffisent pour la sauce.",
      tip: "Verse la crème dans le pot de moutarde presque vide et secoue\u00a0: tu récupères le fond."
    },
    {
      id: "clafoutis-courgette", name: "Clafoutis courgette-feta-menthe", u: "france", origin: "France",
      tagline: "Clafoutis salé aux courgettes, à la feta et à la menthe.",
      ing: [["courgette", 2, ""], ["oeuf", 3, ""], ["lait", 200, "ml"], ["farine", 50, "g"], ["feta", 100, "g"],
        ["menthe", null, "", 1], ["huile", 1, "c. à s."]],
      steps: [
        "Préchauffe le four à 180\u00a0°C.",
        "Coupe les courgettes en rondelles fines. Fais-les revenir 5\u00a0min dans l’huile.",
        "Fouette les œufs avec la farine, puis ajoute le lait. Sale et poivre.",
        "Étale les courgettes dans un plat, émiette la feta et parsème de menthe ciselée.",
        "Verse l’appareil et enfourne 30\u00a0min. Le centre doit être pris."
      ],
      prep: 15, cook: 35, diff: 1, orig: 3, equip: ["plaques","four"], cost: 1.6,
      why: "Utilise les grosses courgettes de fin d’été et un reste de feta.",
      tip: "Si la courgette est très grosse, retire les graines quand elles sont dures."
    },
    {
      id: "soupe-oignon", name: "Soupe à l’oignon gratinée", u: "france", origin: "France",
      tagline: "Soupe d’oignons fondus, gratinée au four avec du pain rassis.",
      ing: [["oignon", 4, ""], ["beurre", 30, "g"], ["bouillon", 1, ""], ["eau", 700, "ml"], ["pain", 4, "tranche"],
        ["fromage_rape", 80, "g"], ["farine", 1, "c. à s."], ["vin_blanc", 100, "ml", 1], ["thym", null, "", 1]],
      steps: [
        "Émince finement les oignons.",
        "Fais-les fondre 20\u00a0min dans le beurre à feu doux, en remuant souvent. Ils doivent être bien dorés.",
        "Saupoudre de farine et mélange. Verse le vin blanc, 700\u00a0ml d’eau et le bouillon émietté. Laisse mijoter 15\u00a0min.",
        "Verse la soupe dans des bols qui vont au four. Pose le pain dessus et couvre de fromage râpé.",
        "Fais gratiner 5\u00a0min sous le gril du four."
      ],
      prep: 10, cook: 40, diff: 2, orig: 2, equip: ["plaques","four"], cost: 1.1,
      why: "Quatre oignons et quelques tranches de pain rassis suffisent.",
      tip: "Le pain sec tient mieux dans le bouillon que le pain frais."
    },
    {
      id: "parmentier-poisson", name: "Parmentier de poisson aux poireaux", u: "france", origin: "France",
      tagline: "Poisson blanc et poireaux fondus sous une purée maison gratinée.",
      ing: [["poisson_blanc", 250, "g"], ["pomme_de_terre", 500, "g"], ["poireau", 1, ""], ["lait", 150, "ml"],
        ["beurre", 30, "g"], ["fromage_rape", 40, "g", 1], ["citron", 0.5, "", 1]],
      steps: [
        "Préchauffe le four à 200\u00a0°C. Coupe les pommes de terre en morceaux et fais-les cuire 20\u00a0min dans l’eau salée.",
        "Fais fondre le poireau émincé 10\u00a0min dans la moitié du beurre.",
        "Ajoute le poisson en morceaux, couvre et cuis 5\u00a0min. Arrose d’un filet de citron.",
        "Écrase les pommes de terre avec le lait chaud et le reste du beurre.",
        "Dans un plat, étale le poisson et les poireaux, puis la purée, puis le fromage. Enfourne 15\u00a0min."
      ],
      prep: 15, cook: 40, diff: 2, orig: 2, equip: ["plaques","four"], cost: 2.6,
      why: "Fonctionne avec du poisson surgelé, sans décongélation préalable.",
      tip: "Ajoute 3\u00a0min de cuisson si le poisson est encore surgelé."
    },
    {
      id: "oeufs-cocotte", name: "Œufs cocotte champignons-épinards", u: "france", origin: "France",
      tagline: "Œufs cuits au bain-marie sur des champignons et des épinards à la crème.",
      ing: [["oeuf", 4, ""], ["creme", 4, "c. à s."], ["champignon", 150, "g"], ["epinards", 80, "g"], ["beurre", 10, "g"],
        ["ciboulette", null, "", 1], ["pain", 4, "tranche", 1], ["fromage_rape", 30, "g", 1]],
      steps: [
        "Préchauffe le four à 180\u00a0°C et fais chauffer de l’eau.",
        "Fais revenir les champignons émincés 5\u00a0min dans le beurre. Ajoute les épinards et laisse-les tomber 1\u00a0min.",
        "Répartis ce mélange dans 4 ramequins. Ajoute 1 c. à s. de crème et casse un œuf dans chacun.",
        "Pose les ramequins dans un plat. Verse l’eau chaude jusqu’à mi-hauteur.",
        "Enfourne 12\u00a0min\u00a0: le blanc doit être pris, le jaune encore coulant. Sers avec des mouillettes de pain grillé."
      ],
      prep: 10, cook: 15, diff: 2, orig: 2, equip: ["plaques","four"], cost: 1.7,
      why: "Une poignée de champignons et d’épinards suffit pour 4 ramequins.",
      tip: "Tous les restes de légumes cuits peuvent aller au fond des ramequins."
    },
    {
      id: "tarte-fine-tomate", name: "Tarte fine tomate-moutarde", u: "france", origin: "France",
      tagline: "Tarte fine aux tomates, avec une couche de moutarde sous les tranches.",
      ing: [["pate_tarte", 1, ""], ["tomate", 4, ""], ["moutarde", 2, "c. à s."], ["fromage_rape", 60, "g"],
        ["thym", 1, "c. à c."], ["huile", 1, "c. à s."], ["chevre", 60, "g", 1]],
      steps: [
        "Préchauffe le four à 200\u00a0°C.",
        "Étale la pâte sur une plaque ou dans un moule. Pique le fond à la fourchette.",
        "Tartine de moutarde et parsème de fromage râpé.",
        "Couvre de tomates en tranches de 5 mm. Ajoute le chèvre, le thym, l’huile, du sel et du poivre.",
        "Enfourne 30\u00a0min, jusqu’à ce que la pâte soit dorée sur les bords."
      ],
      prep: 10, cook: 30, diff: 1, orig: 2, equip: ["four"], cost: 1.5,
      why: "Les tomates trop mûres, difficiles à couper en salade, conviennent bien à une tarte.",
      tip: "Le fromage sous les tomates absorbe leur jus et garde la pâte croustillante."
    },
    {
      id: "lentilles-lyonnaises", name: "Salade tiède de lentilles à la lyonnaise", u: "france", origin: "France",
      tagline: "Lentilles tièdes, œuf mollet et vinaigrette à la moutarde.",
      ing: [["lentilles", 150, "g"], ["oeuf", 2, ""], ["echalote", 1, ""], ["moutarde", 1, "c. à c."], ["vinaigre", 1, "c. à s."],
        ["huile", 3, "c. à s."], ["persil", null, ""], ["lardons", 100, "g", 1], ["carotte", 1, "", 1]],
      steps: [
        "Fais cuire les lentilles 20\u00a0min avec la carotte en dés, dans l’eau non salée. Sale en fin de cuisson et égoutte.",
        "Fais cuire les œufs 6\u00a0min dans l’eau bouillante, passe-les sous l’eau froide et écale-les.",
        "Fais dorer les lardons 5\u00a0min si tu en as.",
        "Prépare la vinaigrette\u00a0: moutarde, vinaigre, échalote hachée, huile, sel et poivre.",
        "Mélange les lentilles tièdes avec la vinaigrette et le persil. Ajoute les lardons et l’œuf coupé en deux."
      ],
      prep: 10, cook: 20, diff: 1, orig: 2, equip: ["plaques"], cost: 1.2,
      why: "Un paquet de lentilles entamé et deux œufs donnent un plat complet.",
      tip: "Sale les lentilles à la fin\u00a0: elles restent plus tendres."
    },
    {
      id: "crumble-poire-chocolat", name: "Crumble poire-chocolat", u: "france", origin: "Royaume-Uni",
      tagline: "Poires fondantes et chocolat sous une pâte sablée croustillante.",
      ing: [["poire", 3, ""], ["chocolat", 50, "g"], ["beurre", 50, "g"], ["farine", 70, "g"], ["sucre", 50, "g"],
        ["flocons_avoine", 30, "g", 1], ["cannelle", null, "", 1]],
      steps: [
        "Préchauffe le four à 180\u00a0°C.",
        "Coupe les poires en morceaux. Mets-les dans un plat avec le chocolat haché.",
        "Du bout des doigts, mélange la farine, le sucre, les flocons d’avoine et le beurre froid en morceaux, jusqu’à obtenir un sable grossier.",
        "Répartis ce sable sur les fruits.",
        "Enfourne 25\u00a0min, jusqu’à ce que le dessus soit doré."
      ],
      prep: 15, cook: 25, diff: 1, orig: 3, equip: ["four"], cost: 1.3,
      why: "Les poires trop mûres pour être croquées fondent bien à la cuisson.",
      tip: "Pommes, bananes ou fruits rouges peuvent remplacer les poires."
    },

    /* ================= 3. STREET FOOD MAISON ================= */
    {
      id: "smash-burger", name: "Smash burger maison", u: "street", origin: "États-Unis",
      tagline: "Steaks fins écrasés à la poêle, bords croustillants et cheddar fondu.",
      ing: [["boeuf_hache", 250, "g"], ["pain_burger", 2, ""], ["cheddar", 2, "tranche"], ["oignon", 1, ""],
        ["cornichons", 4, ""], ["ketchup", 1, "c. à s."], ["moutarde", 1, "c. à c."], ["mayonnaise", 1, "c. à s.", 1],
        ["salade", null, "", 1], ["tomate", 1, "", 1]],
      steps: [
        "Divise la viande en 4 boules de 60\u00a0g environ. Sale-les.",
        "Coupe les pains en deux et fais-les griller 1\u00a0min dans une poêle sèche. Réserve.",
        "Fais chauffer la poêle à feu vif pendant 2\u00a0min. Pose une boule et écrase-la avec une spatule, jusqu’à 5 mm d’épaisseur.",
        "Cuis 2\u00a0min sans toucher, jusqu’à ce que le bord soit bien brun. Retourne, pose le cheddar et cuis 1\u00a0min. Recommence avec les autres boules.",
        "Mélange le ketchup, la moutarde et la mayonnaise.",
        "Monte chaque burger\u00a0: pain, sauce, 2 steaks, oignon émincé finement, cornichons en rondelles et salade."
      ],
      prep: 10, cook: 10, diff: 1, orig: 2, equip: ["plaques"], cost: 2.8,
      why: "Prêt en 20\u00a0min, pour environ 2,80\u00a0€ par burger.",
      tip: "Un pain à burger un peu rassis redevient moelleux une fois grillé."
    },
    {
      id: "burger-haricots", name: "Burger végé aux haricots rouges", u: "street", origin: "États-Unis",
      tagline: "Steak de haricots rouges épicé au cumin, dans un pain grillé.",
      ing: [["haricots_rouges", 250, "g"], ["flocons_avoine", 40, "g"], ["oignon", 0.5, ""], ["cumin", 1, "c. à c."],
        ["paprika", 1, "c. à c."], ["pain_burger", 2, ""], ["huile", 2, "c. à s."], ["avocat", 1, "", 1],
        ["salade", null, "", 1], ["tomate", 1, "", 1], ["ketchup", null, "", 1]],
      steps: [
        "Égoutte les haricots, rince-les et sèche-les dans un torchon.",
        "Écrase-les à la fourchette avec l’oignon haché, les flocons d’avoine, le cumin, le paprika, du sel et du poivre.",
        "Forme 2 steaks de 2 cm d’épaisseur. Laisse-les reposer 10\u00a0min au réfrigérateur\u00a0: ils se tiendront mieux.",
        "Fais-les dorer 4\u00a0min par face dans l’huile, à feu moyen.",
        "Fais griller les pains. Garnis d’avocat écrasé, de salade, de tomate et de ketchup."
      ],
      prep: 15, cook: 10, diff: 1, orig: 3, equip: ["plaques"], cost: 1.6,
      why: "Une boîte de haricots rouges suffit pour deux steaks.",
      tip: "Sans flocons d’avoine, utilise la même quantité de chapelure ou de pain sec mixé."
    },
    {
      id: "wrap-tenders", name: "Wrap tenders croustillants au four", u: "street", origin: "États-Unis",
      tagline: "Lanières de poulet panées et cuites au four, roulées dans une tortilla.",
      ing: [["poulet", 250, "g"], ["tortillas", 2, ""], ["chapelure", 60, "g"], ["oeuf", 1, ""], ["salade", null, ""],
        ["mayonnaise", 2, "c. à s."], ["paprika", 1, "c. à c."], ["sriracha", 1, "c. à c.", 1], ["tomate", 1, "", 1],
        ["cheddar", 2, "tranche", 1]],
      steps: [
        "Préchauffe le four à 220\u00a0°C.",
        "Coupe le poulet en lanières de 2 cm. Bats l’œuf dans une assiette creuse. Dans une autre, mélange la chapelure, le paprika et du sel.",
        "Passe chaque lanière dans l’œuf, puis dans la chapelure.",
        "Pose-les sur une plaque huilée et arrose d’un filet d’huile. Enfourne 15\u00a0min en les retournant à mi-cuisson.",
        "Mélange la mayonnaise et la sauce piquante.",
        "Garnis les tortillas de salade, de tomate, de tenders et de sauce. Roule bien serré."
      ],
      prep: 15, cook: 15, diff: 1, orig: 2, equip: ["four"], cost: 2.4,
      why: "La panure dorée au four demande seulement un filet d’huile.",
      tip: "Des corn-flakes écrasés remplacent la chapelure et donnent plus de croquant."
    },
    {
      id: "tacos-chou-rouge", name: "Tacos poulet citron vert et chou rouge", u: "street", origin: "Mexique",
      tagline: "Poulet au paprika et au citron vert, chou rouge mariné et yaourt.",
      ing: [["tortillas", 4, ""], ["poulet", 250, "g"], ["chou_rouge", 150, "g"], ["citron_vert", 2, ""],
        ["paprika", 1, "c. à c."], ["cumin", 1, "c. à c."], ["huile", 1, "c. à s."], ["yaourt", 100, "g", 1],
        ["coriandre", null, "", 1], ["avocat", 1, "", 1]],
      steps: [
        "Émince le chou rouge très finement. Mélange-le avec le jus d’un citron vert et une pincée de sel, puis laisse reposer.",
        "Coupe le poulet en lamelles. Mélange-le avec le paprika, le cumin, du sel et le jus du second citron vert.",
        "Fais-le sauter 6\u00a0min dans l’huile très chaude.",
        "Réchauffe les tortillas 30 secondes de chaque côté dans une poêle sèche.",
        "Garnis chaque tortilla de poulet, de chou rouge, d’une cuillère de yaourt, d’avocat et de coriandre."
      ],
      prep: 15, cook: 10, diff: 1, orig: 3, equip: ["plaques"], cost: 2.3,
      why: "Le chou rouge mariné apporte du croquant et de l’acidité.",
      tip: "Le reste de chou mariné se garde 3 jours au réfrigérateur, en bocal."
    },
    {
      id: "kebab-maison", name: "Kebab maison sauce blanche", u: "street", origin: "Turquie",
      tagline: "Poulet grillé aux épices, crudités et sauce yaourt à l’ail dans un pain pita.",
      ing: [["poulet", 300, "g"], ["pain_pita", 2, ""], ["yaourt", 125, "g"], ["ail", 1, "gousse"], ["oignon_rouge", 0.5, ""],
        ["tomate", 1, ""], ["salade", null, ""], ["cumin", 1, "c. à c."], ["paprika", 1, "c. à c."],
        ["huile", 1, "c. à s."], ["harissa", null, "", 1], ["menthe", null, "", 1]],
      steps: [
        "Coupe le poulet en fines lamelles. Mélange-le avec le cumin, le paprika, l’huile, du sel et du poivre.",
        "Prépare la sauce\u00a0: yaourt, ail râpé, menthe ciselée et une pincée de sel.",
        "Fais saisir le poulet 6\u00a0min dans une poêle très chaude, sans trop remuer, pour qu’il grille.",
        "Réchauffe les pains pita 1\u00a0min à la poêle.",
        "Garnis-les de poulet, de salade, de tomate, d’oignon rouge émincé et de sauce. Ajoute un peu de harissa si tu aimes."
      ],
      prep: 15, cook: 10, diff: 1, orig: 2, equip: ["plaques"], cost: 2.5,
      why: "Environ 2,50\u00a0€ par personne, contre 7 à 9\u00a0€ au snack.",
      tip: "Le reste de sauce yaourt accompagne bien des légumes crus."
    },
    {
      id: "poke-saumon", name: "Poke bowl saumon fumé-mangue", u: "street", origin: "Hawaï",
      tagline: "Riz vinaigré, saumon fumé, avocat et mangue, sauce soja.",
      ing: [["riz", 150, "g"], ["saumon_fume", 120, "g"], ["avocat", 1, ""], ["concombre", 0.5, ""], ["sauce_soja", 2, "c. à s."],
        ["vinaigre", 1, "c. à s."], ["mangue", 0.5, "", 1], ["graines_sesame", 1, "c. à c.", 1], ["radis", 3, "", 1],
        ["oignon_vert", 1, "", 1]],
      steps: [
        "Fais cuire le riz. Assaisonne-le avec le vinaigre et une pincée de sucre, puis laisse tiédir.",
        "Coupe l’avocat, le concombre et la mangue en dés. Coupe les radis en rondelles.",
        "Coupe le saumon fumé en lanières.",
        "Répartis le riz dans deux bols. Dispose les autres ingrédients en petits tas.",
        "Arrose de sauce soja et parsème de sésame et d’oignon vert émincé."
      ],
      prep: 20, cook: 12, diff: 1, orig: 3, equip: ["plaques"], cost: 3.5,
      why: "Les légumes crus du bac trouvent tous leur place dans le bol.",
      tip: "Le riz doit être tiède\u00a0: chaud, il ramollit l’avocat et cuit le saumon."
    },
    {
      id: "pizza-tortilla", name: "Pizza tortilla à la poêle", u: "street", origin: "Italie",
      tagline: "Pizza fine sur tortilla, cuite à la poêle en 6\u00a0min.",
      ing: [["tortillas", 2, ""], ["tomates_concassees", 4, "c. à s."], ["mozzarella", 125, "g"], ["origan", 1, "c. à c."],
        ["jambon", 2, "tranche", 1], ["champignon", 60, "g", 1], ["olives", null, "", 1], ["roquette", null, "", 1]],
      steps: [
        "Étale 2 c. à s. de coulis de tomate sur chaque tortilla. Sale légèrement.",
        "Ajoute la mozzarella en morceaux, les garnitures et l’origan.",
        "Pose une tortilla dans une poêle à feu moyen et couvre.",
        "Cuis 5 à 6\u00a0min, jusqu’à ce que le dessous soit croustillant et le fromage fondu.",
        "Ajoute la roquette et coupe en parts. Recommence avec la seconde tortilla."
      ],
      prep: 5, cook: 12, diff: 1, orig: 3, equip: ["plaques"], cost: 1.8,
      why: "Sans four ni pâte à lever. Les petits restes de garniture y passent tous.",
      tip: "Ne charge pas trop la tortilla\u00a0: elle doit rester croustillante."
    },
    {
      id: "hot-dog-chou", name: "Hot-dog au chou mariné et oignons", u: "street", origin: "Allemagne",
      tagline: "Saucisse dans un pain grillé, oignons fondus et chou rouge mariné.",
      ing: [["saucisse", 4, ""], ["pain", 1, ""], ["chou_rouge", 100, "g"], ["vinaigre", 2, "c. à s."], ["oignon", 1, ""],
        ["moutarde", 2, "c. à c."], ["huile", 1, "c. à s."], ["ketchup", null, "", 1], ["cornichons", null, "", 1]],
      steps: [
        "Émince le chou très finement. Mélange-le avec le vinaigre, une pincée de sel et une pincée de sucre.",
        "Fais fondre l’oignon émincé 10\u00a0min dans l’huile, à feu doux.",
        "Fais dorer les saucisses 8\u00a0min à la poêle, en les retournant.",
        "Coupe la baguette en 4 tronçons. Ouvre-les et fais-les griller.",
        "Tartine de moutarde. Garnis d’une saucisse, d’oignons et de chou mariné."
      ],
      prep: 10, cook: 15, diff: 1, orig: 3, equip: ["plaques"], cost: 1.9,
      why: "Une baguette de la veille et un paquet de saucisses entamé suffisent.",
      tip: "Le chou blanc donne une version plus douce."
    },
    {
      id: "fish-chips-four", name: "Fish & chips au four", u: "street", origin: "Royaume-Uni",
      tagline: "Poisson pané et frites maison cuits au four, sauce tartare.",
      ing: [["poisson_blanc", 250, "g"], ["pomme_de_terre", 500, "g"], ["chapelure", 60, "g"], ["oeuf", 1, ""],
        ["citron", 1, ""], ["huile", 3, "c. à s."], ["mayonnaise", 3, "c. à s."], ["cornichons", 4, "", 1],
        ["capres", 1, "c. à c.", 1], ["petits_pois", 150, "g", 1]],
      steps: [
        "Préchauffe le four à 220\u00a0°C.",
        "Coupe les pommes de terre en frites de 1 cm. Mélange-les avec 2 c. à s. d’huile et du sel, puis enfourne 35\u00a0min.",
        "Coupe le poisson en morceaux. Passe-les dans l’œuf battu, puis dans la chapelure.",
        "Pose-les sur une seconde plaque huilée et enfourne pour les 15 dernières minutes de cuisson.",
        "Prépare la sauce tartare\u00a0: mayonnaise, cornichons et câpres hachés, filet de citron.",
        "Sers avec des quartiers de citron et des petits pois écrasés si tu en as."
      ],
      prep: 20, cook: 35, diff: 2, orig: 2, equip: ["four"], cost: 2.7,
      why: "Deux cuillerées d’huile au lieu d’un bain de friture.",
      tip: "Le poisson surgelé convient, décongelé et bien séché dans du papier absorbant."
    },
    {
      id: "quesadillas", name: "Quesadillas haricots-maïs", u: "street", origin: "Mexique",
      tagline: "Tortillas grillées garnies de haricots, de maïs et de fromage fondu.",
      ing: [["tortillas", 4, ""], ["haricots_rouges", 200, "g"], ["mais", 100, "g"], ["fromage_rape", 100, "g"],
        ["cumin", 1, "c. à c."], ["poivron", 1, "", 1], ["piment", null, "", 1], ["yaourt", 100, "g", 1],
        ["avocat", 1, "", 1]],
      steps: [
        "Écrase grossièrement les haricots avec le cumin, du sel et du poivre.",
        "Étale-les sur 2 tortillas. Ajoute le maïs, le poivron en dés, le piment et le fromage.",
        "Recouvre avec les 2 autres tortillas.",
        "Fais dorer 3\u00a0min par face dans une poêle sèche, en pressant avec une spatule.",
        "Coupe en triangles. Sers avec du yaourt et de l’avocat écrasé."
      ],
      prep: 10, cook: 10, diff: 1, orig: 2, equip: ["plaques"], cost: 1.7,
      why: "Les petits bouts de fromage oubliés au réfrigérateur fondent tous ensemble.",
      tip: "Une boîte de maïs entamée se garde 3 jours dans un bocal fermé."
    },
    {
      id: "choufleur-buffalo", name: "Bouchées de chou-fleur buffalo", u: "street", origin: "États-Unis",
      tagline: "Bouquets de chou-fleur panés et rôtis, enrobés de sauce piquante.",
      ing: [["chou_fleur", 0.5, ""], ["farine", 60, "g"], ["eau", 80, "ml"], ["chapelure", 50, "g"], ["sriracha", 3, "c. à s."],
        ["huile", 2, "c. à s."], ["paprika", 1, "c. à c."], ["ail", 1, "gousse", 1], ["yaourt", 100, "g", 1],
        ["celeri", 1, "", 1]],
      steps: [
        "Préchauffe le four à 220\u00a0°C.",
        "Détaille le chou-fleur en petits bouquets.",
        "Mélange la farine, 80\u00a0ml d’eau, le paprika et du sel pour obtenir une pâte fluide. Trempe les bouquets dedans, puis roule-les dans la chapelure.",
        "Pose-les sur une plaque huilée et enfourne 20\u00a0min.",
        "Mélange la sauce piquante avec l’huile et l’ail râpé. Enrobe les bouchées et remets 5\u00a0min au four.",
        "Sers avec une sauce au yaourt et des bâtonnets de céleri."
      ],
      prep: 15, cook: 25, diff: 2, orig: 4, equip: ["four"], cost: 1.3,
      why: "Un demi chou-fleur suffit pour un plat à partager.",
      tip: "Les tiges du chou-fleur, coupées en bâtonnets, se cuisent avec les bouquets."
    },
    {
      id: "banh-mi", name: "Banh mi au poulet caramélisé", u: "street", origin: "Vietnam",
      tagline: "Baguette garnie de poulet caramélisé, carottes marinées et coriandre.",
      ing: [["pain", 1, ""], ["poulet", 250, "g"], ["carotte", 1, ""], ["concombre", 0.5, ""], ["vinaigre", 3, "c. à s."],
        ["sauce_soja", 2, "c. à s."], ["sucre", 2, "c. à s."], ["mayonnaise", 2, "c. à s."], ["coriandre", null, ""],
        ["sriracha", null, "", 1], ["ail", 1, "gousse", 1]],
      steps: [
        "Râpe la carotte. Mélange-la avec le vinaigre, 1 c. à s. de sucre et une pincée de sel. Laisse mariner pendant la suite.",
        "Coupe le poulet en lamelles et fais-le sauter 5\u00a0min avec l’ail haché.",
        "Ajoute la sauce soja et 1 c. à s. de sucre. Laisse caraméliser 2\u00a0min en remuant.",
        "Coupe la baguette en deux, ouvre chaque morceau et tartine-le de mayonnaise et de sauce piquante.",
        "Garnis de poulet, de carottes égouttées, de concombre en lamelles et de coriandre."
      ],
      prep: 15, cook: 10, diff: 1, orig: 3, equip: ["plaques"], cost: 2.2,
      why: "La baguette de la veille, passée 3\u00a0min au four, retrouve son croustillant.",
      tip: "Garde le jus de marinade des carottes\u00a0: il sert de vinaigrette."
    },
    {
      id: "frites-patate-douce", name: "Frites de patate douce et sauce yaourt", u: "street", origin: "Belgique",
      tagline: "Frites de patate douce au paprika, cuites au four, sauce yaourt à l’ail.",
      ing: [["patate_douce", 2, ""], ["paprika", 1, "c. à c."], ["huile", 2, "c. à s."], ["fecule", 1, "c. à s.", 1],
        ["yaourt", 125, "g"], ["ail", 1, "gousse"], ["ciboulette", null, "", 1]],
      steps: [
        "Préchauffe le four à 220\u00a0°C.",
        "Coupe les patates douces en bâtonnets de 1 cm, sans les éplucher.",
        "Mélange-les avec la fécule, puis avec l’huile, le paprika et du sel.",
        "Étale-les bien espacées sur une plaque. Enfourne 25\u00a0min en les retournant à mi-cuisson.",
        "Prépare la sauce\u00a0: yaourt, ail râpé, ciboulette ciselée et sel."
      ],
      prep: 10, cook: 25, diff: 1, orig: 2, equip: ["four"], cost: 1.2,
      why: "Deux patates douces et un yaourt suffisent pour un accompagnement complet.",
      tip: "La fécule de maïs aide les frites à croustiller."
    },
    {
      id: "burrito-bowl", name: "Burrito bowl", u: "street", origin: "Mexique",
      tagline: "Riz au citron vert, haricots, maïs, avocat et salsa de tomate.",
      ing: [["riz", 150, "g"], ["haricots_rouges", 200, "g"], ["mais", 100, "g"], ["avocat", 1, ""], ["tomate", 1, ""],
        ["citron_vert", 1, ""], ["cumin", 1, "c. à c."], ["poulet", 150, "g", 1], ["fromage_rape", 40, "g", 1],
        ["coriandre", null, "", 1], ["piment", null, "", 1]],
      steps: [
        "Fais cuire le riz. Ajoute un filet de jus de citron vert à la fin.",
        "Réchauffe les haricots égouttés avec le cumin et une pincée de sel.",
        "Si tu as du poulet, coupe-le en lamelles et fais-le dorer 6\u00a0min avec un peu de cumin.",
        "Prépare la salsa\u00a0: tomate en dés, coriandre, jus de citron vert et piment.",
        "Répartis dans deux bols\u00a0: riz, haricots, maïs, poulet, avocat en tranches, salsa et fromage râpé."
      ],
      prep: 15, cook: 15, diff: 1, orig: 2, equip: ["plaques"], cost: 2.1,
      why: "Finit une boîte de maïs ou de haricots déjà ouverte.",
      tip: "Prépare la salsa en premier\u00a0: elle prend du goût pendant la cuisson du riz."
    },
    {
      id: "grilled-cheese-pomme", name: "Grilled cheese pomme-cheddar-miel", u: "street", origin: "États-Unis",
      tagline: "Sandwich grillé au cheddar, à la pomme et au miel.",
      ing: [["pain_mie", 4, "tranche"], ["cheddar", 4, "tranche"], ["pomme", 1, ""], ["beurre", 20, "g"],
        ["moutarde", 1, "c. à c.", 1], ["miel", 1, "c. à c.", 1], ["thym", null, "", 1]],
      steps: [
        "Coupe la pomme en tranches très fines.",
        "Beurre une face de chaque tranche de pain.",
        "Sur la face non beurrée, étale un peu de moutarde. Ajoute du cheddar, la pomme, un filet de miel, du thym, puis encore du cheddar.",
        "Referme, beurre à l’extérieur. Fais dorer 3\u00a0min par face à feu moyen en pressant avec une spatule.",
        "Coupe en deux et sers aussitôt."
      ],
      prep: 5, cook: 8, diff: 1, orig: 4, equip: ["plaques"], cost: 1.6,
      why: "Une pomme un peu fripée convient très bien, coupée en tranches fines.",
      tip: "Le feu moyen laisse le temps au fromage de fondre avant que le pain ne brûle."
    },
    {
      id: "cheese-naan", name: "Cheese naan à la poêle", u: "street", origin: "Inde",
      tagline: "Pain indien au yaourt, fourré au fromage et cuit à la poêle.",
      ing: [["farine", 200, "g"], ["yaourt", 125, "g"], ["levure", 1, "c. à c."], ["fromage_rape", 80, "g"],
        ["ail", 1, "gousse"], ["beurre", 15, "g"], ["ricotta", 50, "g", 1], ["coriandre", null, "", 1]],
      steps: [
        "Mélange la farine, le yaourt, la levure et une pincée de sel jusqu’à obtenir une pâte souple. Laisse reposer 10\u00a0min.",
        "Divise la pâte en 2 boules. Étale chacune en disque de 15 cm.",
        "Mets le fromage râpé et la ricotta au centre. Referme la pâte par-dessus et aplatis délicatement au rouleau.",
        "Cuis 3\u00a0min par face dans une poêle chaude, à couvert.",
        "Badigeonne de beurre fondu mélangé à l’ail râpé. Parsème de coriandre."
      ],
      prep: 20, cook: 10, diff: 2, orig: 3, equip: ["plaques"], cost: 1,
      why: "Un pot de yaourt et de la farine suffisent, sans levure de boulanger.",
      tip: "Sers-le avec un dal ou un chana masala pour un repas complet."
    },

    /* ================= 4. HEALTHY ET CRÉATIF ================= */
    {
      id: "salade-lentilles-pomme", name: "Salade de lentilles, pomme et noix", u: "healthy", origin: "France",
      tagline: "Lentilles tièdes, dés de pomme et noix, vinaigrette à la moutarde.",
      ing: [["lentilles", 120, "g"], ["pomme", 1, ""], ["noix", 30, "g"], ["echalote", 1, ""], ["moutarde", 1, "c. à c."],
        ["vinaigre", 1, "c. à s."], ["huile", 3, "c. à s."], ["feta", 60, "g", 1], ["persil", null, "", 1],
        ["roquette", null, "", 1]],
      steps: [
        "Fais cuire les lentilles 20\u00a0min dans l’eau, puis égoutte-les et laisse-les tiédir.",
        "Coupe la pomme en petits dés sans l’éplucher. Hache l’échalote.",
        "Prépare la vinaigrette\u00a0: moutarde, vinaigre, huile, sel et poivre.",
        "Mélange les lentilles, la pomme, les noix concassées, l’échalote et la vinaigrette.",
        "Ajoute la feta émiettée, le persil et la roquette au moment de servir."
      ],
      prep: 10, cook: 20, diff: 1, orig: 3, equip: ["plaques"], cost: 1.3,
      why: "Une pomme un peu farineuse retrouve du croquant au contact de la vinaigrette.",
      tip: "Cette salade se garde 2 jours au réfrigérateur, en boîte fermée."
    },
    {
      id: "buddha-bowl", name: "Buddha bowl pois chiches rôtis et tahini", u: "healthy", origin: "États-Unis",
      tagline: "Patate douce et pois chiches rôtis au paprika, épinards et sauce tahini.",
      ing: [["pois_chiches", 250, "g"], ["patate_douce", 1, ""], ["epinards", 80, "g"], ["tahini", 2, "c. à s."],
        ["citron", 1, ""], ["paprika", 1, "c. à c."], ["huile", 2, "c. à s."], ["quinoa", 100, "g", 1],
        ["avocat", 1, "", 1], ["graines", 1, "c. à s.", 1]],
      steps: [
        "Préchauffe le four à 210\u00a0°C.",
        "Coupe la patate douce en cubes de 2 cm. Égoutte les pois chiches et sèche-les dans un torchon.",
        "Mélange-les avec l’huile, le paprika et du sel. Étale sur une plaque et enfourne 25\u00a0min.",
        "Fais cuire le quinoa 12\u00a0min dans l’eau salée si tu en as.",
        "Prépare la sauce\u00a0: tahini, jus de citron, 3 c. à s. d’eau et une pincée de sel.",
        "Répartis dans deux bols les épinards, le quinoa, les légumes rôtis et l’avocat. Nappe de sauce et parsème de graines."
      ],
      prep: 15, cook: 25, diff: 1, orig: 3, equip: ["four"], cost: 2,
      why: "Un plat complet sans produit animal, avec une boîte de pois chiches.",
      tip: "Les pois chiches rôtis en trop se gardent 2 jours dans une boîte et se grignotent à l’apéritif."
    },
    {
      id: "carpaccio-betterave", name: "Carpaccio de betterave, orange et feta", u: "healthy", origin: "Grèce",
      tagline: "Fines tranches de betterave, rondelles d’orange et feta, sans cuisson.",
      ing: [["betterave", 2, ""], ["orange", 1, ""], ["feta", 80, "g"], ["huile", 2, "c. à s."], ["noix", 20, "g", 1],
        ["menthe", null, "", 1], ["vinaigre_balsamique", 1, "c. à c.", 1], ["roquette", null, "", 1]],
      steps: [
        "Coupe les betteraves cuites en tranches très fines et étale-les sur les assiettes.",
        "Pèle l’orange à vif avec un couteau, puis coupe-la en rondelles.",
        "Dispose l’orange sur la betterave. Émiette la feta et les noix par-dessus.",
        "Arrose d’huile et de vinaigre balsamique. Sale, poivre et ajoute quelques feuilles de menthe."
      ],
      prep: 15, cook: 0, diff: 1, orig: 4, equip: [], cost: 1.6,
      why: "Utilise le paquet de betteraves cuites sous vide qui attend au réfrigérateur.",
      tip: "Récupère le jus de l’orange qui coule à la découpe et ajoute-le à l’assaisonnement."
    },
    {
      id: "choufleur-roti", name: "Chou-fleur rôti entier, sauce yaourt-menthe", u: "healthy", origin: "Israël",
      tagline: "Chou-fleur entier rôti au curcuma et au cumin, sauce yaourt à la menthe.",
      ing: [["chou_fleur", 1, ""], ["curcuma", 1, "c. à c."], ["cumin", 1, "c. à c."], ["huile", 3, "c. à s."],
        ["yaourt", 150, "g"], ["citron", 1, ""], ["menthe", null, "", 1], ["grenade", 0.5, "", 1], ["tahini", 1, "c. à s.", 1]],
      steps: [
        "Préchauffe le four à 200\u00a0°C.",
        "Fais cuire le chou-fleur entier 8\u00a0min dans l’eau bouillante salée. Égoutte-le tête en bas.",
        "Mélange l’huile, le curcuma, le cumin et du sel. Badigeonne tout le chou-fleur avec un pinceau.",
        "Enfourne 40\u00a0min, jusqu’à ce qu’il soit bien doré et qu’un couteau s’y enfonce sans résistance.",
        "Prépare la sauce\u00a0: yaourt, jus de citron, menthe ciselée, tahini et sel.",
        "Sers le chou-fleur entier, nappé de sauce et parsemé de grains de grenade. Découpe-le à table."
      ],
      prep: 10, cook: 50, diff: 2, orig: 4, equip: ["plaques","four"], cost: 1.8,
      why: "Un chou-fleur entier nourrit deux personnes en plat principal.",
      tip: "Fais rôtir les feuilles vertes à côté, 15\u00a0min\u00a0: elles deviennent croustillantes."
    },
    {
      id: "pesto-fanes", name: "Pâtes au pesto de fanes de radis", u: "healthy", origin: "Italie",
      tagline: "Pâtes au pesto de fanes de radis, parmesan et amandes.",
      ing: [["pates", 200, "g"], ["radis", 1, "botte"], ["parmesan", 40, "g"], ["ail", 1, "gousse"], ["huile", 5, "c. à s."],
        ["amandes", 30, "g", 1], ["citron", 0.5, "", 1], ["noix", 20, "g", 1]],
      steps: [
        "Lave soigneusement les fanes de radis à grande eau, puis sèche-les.",
        "Mixe-les avec l’ail, le parmesan, les amandes, l’huile et un filet de jus de citron. Sans mixeur, hache le tout très finement.",
        "Fais cuire les pâtes dans l’eau salée. Garde une petite tasse d’eau de cuisson.",
        "Mélange les pâtes avec le pesto et 2 c. à s. d’eau de cuisson.",
        "Sers avec les radis coupés en fines rondelles."
      ],
      prep: 10, cook: 12, diff: 1, orig: 5, equip: ["plaques"], cost: 1.4,
      why: "Les fanes, souvent jetées, deviennent la base de la sauce.",
      tip: "Les fanes de carotte ou des épinards un peu fanés donnent un pesto aussi bon."
    },
    {
      id: "brownie-haricots", name: "Brownie fondant aux haricots rouges", u: "healthy", origin: "Canada",
      tagline: "Brownie fondant au chocolat noir, préparé avec des haricots rouges mixés.",
      ing: [["haricots_rouges", 250, "g"], ["chocolat", 100, "g"], ["oeuf", 2, ""], ["sucre", 60, "g"], ["cacao", 2, "c. à s."],
        ["huile", 2, "c. à s."], ["levure", 0.5, "c. à c.", 1], ["noix", 30, "g", 1]],
      steps: [
        "Préchauffe le four à 180\u00a0°C.",
        "Rince les haricots et égoutte-les soigneusement.",
        "Mixe-les avec les œufs, le sucre, le cacao, l’huile et la levure jusqu’à obtenir une crème lisse.",
        "Fais fondre le chocolat 1\u00a0min au micro-ondes. Ajoute-le à la préparation avec les noix concassées.",
        "Verse dans un moule de 20 cm et enfourne 20\u00a0min. Le centre doit rester légèrement tremblant."
      ],
      prep: 10, cook: 20, diff: 2, orig: 5, equip: ["four"], cost: 1.2,
      why: "Une boîte de haricots rouges entamée finit en dessert.",
      tip: "Laisse-le refroidir complètement avant de le couper\u00a0: il sera plus net et plus fondant."
    },
    {
      id: "soupe-concombre", name: "Soupe froide concombre-yaourt-menthe", u: "healthy", origin: "Turquie",
      tagline: "Soupe froide de concombre au yaourt, à la menthe et au citron.",
      ing: [["concombre", 1, ""], ["yaourt", 250, "g"], ["menthe", 1, "poignée"], ["ail", 1, "gousse"], ["citron", 0.5, ""],
        ["huile", 1, "c. à s."], ["eau", 100, "ml"], ["noix", 20, "g", 1], ["aneth", null, "", 1]],
      steps: [
        "Râpe ou mixe le concombre avec sa peau.",
        "Mélange-le avec le yaourt, 100\u00a0ml d’eau, l’ail râpé, le jus de citron, la menthe ciselée, du sel et du poivre.",
        "Mets au réfrigérateur au moins 10\u00a0min.",
        "Sers avec un filet d’huile, des noix concassées et un peu d’aneth."
      ],
      prep: 10, cook: 0, diff: 1, orig: 3, equip: [], cost: 1,
      why: "Un concombre un peu mou convient très bien à une soupe mixée.",
      tip: "Sers-la dans des bols passés 10\u00a0min au congélateur."
    },
    {
      id: "taboule-choufleur", name: "Taboulé de chou-fleur cru", u: "healthy", origin: "Liban",
      tagline: "Chou-fleur cru râpé, tomates, concombre et beaucoup d’herbes.",
      ing: [["chou_fleur", 0.5, ""], ["tomate", 2, ""], ["concombre", 0.5, ""], ["persil", 1, "poignée"],
        ["menthe", 1, "poignée"], ["citron", 1, ""], ["huile", 3, "c. à s."], ["oignon_rouge", 0.5, "", 1],
        ["grenade", 0.5, "", 1]],
      steps: [
        "Râpe le chou-fleur cru avec le côté à gros trous de la râpe, pour obtenir des grains comme une semoule.",
        "Coupe les tomates et le concombre en petits dés. Cisèle le persil et la menthe.",
        "Mélange le tout avec le jus de citron, l’huile, du sel et du poivre.",
        "Laisse reposer 10\u00a0min au frais. Ajoute les grains de grenade au moment de servir."
      ],
      prep: 20, cook: 0, diff: 1, orig: 4, equip: [], cost: 1.4,
      why: "Un demi chou-fleur suffit. L’autre moitié peut servir pour un gratin.",
      tip: "Ajoute les herbes en quantité\u00a0: elles font l’essentiel du goût."
    },
    {
      id: "courgettes-farcies-quinoa", name: "Courgettes farcies quinoa-feta", u: "healthy", origin: "Grèce",
      tagline: "Demi-courgettes garnies de quinoa, de tomate et de feta, gratinées au four.",
      ing: [["courgette", 2, ""], ["quinoa", 80, "g"], ["feta", 80, "g"], ["tomate", 1, ""], ["oignon", 0.5, ""],
        ["huile", 1, "c. à s."], ["menthe", null, "", 1], ["origan", 1, "c. à c.", 1]],
      steps: [
        "Préchauffe le four à 200\u00a0°C. Fais cuire le quinoa 12\u00a0min dans l’eau salée.",
        "Coupe les courgettes en deux dans la longueur. Creuse-les avec une cuillère en laissant 5 mm de chair.",
        "Hache la chair retirée. Fais-la revenir 5\u00a0min avec l’oignon et la tomate coupés en dés.",
        "Mélange avec le quinoa, la feta émiettée, la menthe, l’origan, du sel et du poivre.",
        "Garnis les courgettes, arrose d’huile et enfourne 25\u00a0min."
      ],
      prep: 20, cook: 30, diff: 2, orig: 2, equip: ["plaques","four"], cost: 1.9,
      why: "La chair creusée des courgettes est intégrée à la farce.",
      tip: "Le même principe fonctionne avec des poivrons ou des tomates."
    },
    {
      id: "galettes-courgette", name: "Galettes de courgette, feta et menthe", u: "healthy", origin: "Grèce",
      tagline: "Galettes de courgette râpée à la feta et à la menthe, dorées à la poêle.",
      ing: [["courgette", 2, ""], ["oeuf", 1, ""], ["feta", 80, "g"], ["farine", 50, "g"], ["menthe", null, ""],
        ["huile", 2, "c. à s."], ["aneth", null, "", 1], ["yaourt", 100, "g", 1], ["oignon_vert", 1, "", 1]],
      steps: [
        "Râpe les courgettes. Sale-les et laisse-les dégorger 10\u00a0min dans une passoire.",
        "Presse-les fortement dans un torchon propre pour retirer l’eau.",
        "Mélange-les avec l’œuf, la feta émiettée, la farine, la menthe, l’aneth et l’oignon vert ciselés.",
        "Fais cuire des galettes de 8 cm, 3\u00a0min par face, dans l’huile chaude.",
        "Sers avec du yaourt et une salade."
      ],
      prep: 20, cook: 12, diff: 2, orig: 3, equip: ["plaques"], cost: 1.5,
      why: "Deux courgettes et un reste de feta suffisent pour une dizaine de galettes.",
      tip: "Plus tu retires d’eau, plus les galettes seront croustillantes."
    },
    {
      id: "porridge-sale", name: "Porridge salé épinards et œuf", u: "healthy", origin: "Écosse",
      tagline: "Flocons d’avoine cuits au bouillon, épinards, parmesan et œuf.",
      ing: [["flocons_avoine", 100, "g"], ["epinards", 100, "g"], ["oeuf", 2, ""], ["bouillon", 0.5, ""],
        ["eau", 400, "ml"], ["parmesan", 30, "g", 1], ["sauce_soja", 1, "c. à c.", 1], ["oignon_vert", 1, "", 1],
        ["piment", null, "", 1]],
      steps: [
        "Porte 400\u00a0ml d’eau à frémissement avec le demi-cube de bouillon.",
        "Ajoute les flocons d’avoine et cuis 5\u00a0min en remuant, comme un risotto.",
        "Ajoute les épinards et le parmesan. Mélange 1\u00a0min.",
        "Fais cuire les œufs au plat ou 6\u00a0min dans l’eau bouillante pour des œufs mollets.",
        "Sers le porridge avec un œuf, quelques gouttes de sauce soja et l’oignon vert émincé."
      ],
      prep: 5, cook: 10, diff: 1, orig: 5, equip: ["plaques"], cost: 0.9,
      why: "Moins d’un euro par personne, prêt en 15\u00a0min.",
      tip: "Tous les légumes verts du bac peuvent remplacer les épinards."
    },
    {
      id: "mug-cake-banane", name: "Mug cake banane-cacao", u: "healthy", origin: "États-Unis",
      tagline: "Gâteau à la banane et au cacao, cuit en 2\u00a0min au micro-ondes.",
      ing: [["banane", 2, ""], ["oeuf", 2, ""], ["flocons_avoine", 8, "c. à s."], ["cacao", 2, "c. à s.", 1],
        ["miel", 2, "c. à c.", 1], ["chocolat", 20, "g", 1], ["levure", 1, "c. à c.", 1]],
      steps: [
        "Prends un grand mug par personne. Écrase une banane à la fourchette dans chaque mug.",
        "Ajoute dans chacun un œuf, 4 c. à s. de flocons d’avoine, 1 c. à s. de cacao, 1 c. à c. de miel et ½ c. à c. de levure. Mélange bien.",
        "Enfonce un carré de chocolat au centre.",
        "Fais cuire chaque mug 1\u00a0min 30 à 2\u00a0min au micro-ondes à 900 W. Le dessus doit être sec au toucher.",
        "Laisse tiédir 1\u00a0min avant de servir."
      ],
      prep: 3, cook: 2, diff: 1, orig: 3, equip: ["micro_ondes"], cost: 0.7,
      why: "Les bananes tachées apportent assez de sucre\u00a0: le miel est facultatif.",
      tip: "Plus la banane est mûre, plus le gâteau est moelleux."
    },
    {
      id: "salade-fraise-tomate", name: "Salade fraise, tomate et mozzarella", u: "healthy", origin: "Italie",
      tagline: "Fraises, tomates et mozzarella, assaisonnées au balsamique et au poivre.",
      ing: [["fraise", 150, "g"], ["tomate", 2, ""], ["mozzarella", 125, "g"], ["basilic", null, ""], ["vinaigre_balsamique", 1, "c. à s."],
        ["huile", 2, "c. à s."], ["poivre", null, ""], ["roquette", null, "", 1]],
      steps: [
        "Coupe les tomates et les fraises en quartiers.",
        "Déchire la mozzarella en morceaux.",
        "Mélange délicatement avec l’huile, le vinaigre balsamique, du sel et du poivre du moulin.",
        "Parsème de basilic et sers aussitôt."
      ],
      prep: 10, cook: 0, diff: 1, orig: 5, equip: [], cost: 2.2,
      why: "Les fraises un peu molles sont plus sucrées. Elles conviennent mieux ici qu’en dessert.",
      tip: "Poivre généreusement\u00a0: le poivre relève le goût de la fraise."
    },
    {
      id: "houmous-betterave", name: "Houmous rose de betterave", u: "healthy", origin: "Liban",
      tagline: "Houmous de pois chiches et betterave, servi avec des crudités.",
      ing: [["betterave", 1, ""], ["pois_chiches", 250, "g"], ["tahini", 2, "c. à s."], ["citron", 1, ""],
        ["ail", 1, "gousse"], ["cumin", 0.5, "c. à c."], ["huile", 2, "c. à s."], ["carotte", 2, "", 1],
        ["pain_pita", 2, "", 1], ["concombre", 0.5, "", 1]],
      steps: [
        "Égoutte les pois chiches en gardant 4 c. à s. de leur jus.",
        "Mixe-les avec la betterave cuite, le tahini, le jus de citron, l’ail, le cumin et l’huile.",
        "Ajoute le jus des pois chiches, cuillère par cuillère, jusqu’à obtenir une texture crémeuse. Sale.",
        "Coupe les carottes et le concombre en bâtonnets. Fais griller les pains pita.",
        "Sers avec un filet d’huile."
      ],
      prep: 15, cook: 0, diff: 1, orig: 4, equip: [], cost: 1.3,
      why: "Une betterave cuite suffit pour colorer et adoucir le houmous.",
      tip: "Il se garde 4 jours au réfrigérateur, dans une boîte fermée."
    },
    {
      id: "wok-brocoli-orange", name: "Wok de brocoli, cacahuètes et sauce orange", u: "healthy", origin: "Chine",
      tagline: "Brocoli sauté au gingembre, sauce à l’orange et cacahuètes.",
      ing: [["brocoli", 1, ""], ["orange", 1, ""], ["sauce_soja", 2, "c. à s."], ["cacahuetes", 30, "g"],
        ["gingembre", 1, "c. à c."], ["ail", 1, "gousse"], ["fecule", 1, "c. à c."], ["huile", 1, "c. à s."],
        ["riz", 150, "g", 1], ["tofu", 150, "g", 1]],
      steps: [
        "Fais cuire le riz si tu en sers.",
        "Détaille le brocoli en petits bouquets. Épluche la tige et coupe-la en rondelles.",
        "Mélange le jus de l’orange, la sauce soja, la fécule et un peu de zeste râpé.",
        "Fais sauter le brocoli et le tofu en dés 5\u00a0min à feu vif dans l’huile, avec l’ail et le gingembre.",
        "Verse la sauce et laisse épaissir 1\u00a0min. Sers avec les cacahuètes concassées."
      ],
      prep: 10, cook: 10, diff: 1, orig: 4, equip: ["plaques"], cost: 1.6,
      why: "La tige du brocoli, souvent jetée, est tendre une fois épluchée.",
      tip: "Délaye bien la fécule dans le jus froid avant de la verser, pour éviter les grumeaux."
    },
    {
      id: "ecrase-petits-pois", name: "Toasts d’écrasé de petits pois, menthe et feta", u: "healthy", origin: "Royaume-Uni",
      tagline: "Tartines de petits pois écrasés à la menthe, feta et radis.",
      ing: [["petits_pois", 250, "g"], ["pain", 4, "tranche"], ["menthe", null, ""], ["citron", 0.5, ""],
        ["feta", 60, "g"], ["huile", 2, "c. à s."], ["oeuf", 2, "", 1], ["piment", null, "", 1], ["radis", 4, "", 1]],
      steps: [
        "Fais cuire les petits pois 4\u00a0min dans l’eau bouillante salée. S’ils sont en conserve, réchauffe-les simplement.",
        "Écrase-les à la fourchette avec l’huile, le jus de citron, la menthe ciselée, du sel et du poivre.",
        "Fais griller le pain.",
        "Tartine l’écrasé de petits pois. Ajoute la feta émiettée, les radis en rondelles et un œuf mollet si tu veux."
      ],
      prep: 10, cook: 5, diff: 1, orig: 4, equip: ["plaques"], cost: 1.3,
      why: "Un sachet de petits pois surgelés et du pain de la veille suffisent.",
      tip: "Le pain un peu rassis se tient mieux une fois grillé."
    }
  ];

  // ---- Calcul automatique des régimes compatibles ----
  var DIETS = [
    { id: 'vegetarien', name: 'Végétarien', bad: 'm' },
    { id: 'vegan', name: 'Vegan', bad: 'ma' },
    { id: 'sans_gluten', name: 'Sans gluten', bad: 'g' },
    { id: 'sans_lactose', name: 'Sans lactose', bad: 'l' },
    { id: 'sans_porc', name: 'Sans porc', bad: 'p' }
  ];

  var EQUIPMENT = [
    { id: 'plaques', name: 'Plaques', icon: 'flame' },
    { id: 'four', name: 'Four', icon: 'heater' },
    { id: 'micro_ondes', name: 'Micro-ondes', icon: 'microwave' },
    { id: 'sans_cuisson', name: 'Sans cuisson', icon: 'snowflake' }
  ];

  var DIFFICULTIES = { 1: 'Facile', 2: 'Moyen', 3: 'Chef' };

  function computeDiets(recipe, byId) {
    var flags = '';
    recipe.ing.forEach(function (line) {
      var ing = byId[line[0]];
      if (ing && !line[3]) flags += ing.f; // les optionnels peuvent être retirés
    });
    return DIETS.filter(function (d) {
      for (var i = 0; i < d.bad.length; i++) if (flags.indexOf(d.bad[i]) !== -1) return false;
      return true;
    }).map(function (d) { return d.id; });
  }

  // Normalise chaque recette dans un format complet et lisible
  var byIngId = (root.RestecoIngredients && root.RestecoIngredients.byId) || {};
  var RECIPES = R.map(function (r) {
    return {
      id: r.id,
      name: r.name,
      tagline: r.tagline,
      universe: r.u,
      origin: r.origin,
      code: ORIGIN_CODES[r.origin] || r.origin.slice(0, 3).toUpperCase(),
      ingredients: r.ing.map(function (l) {
        return { id: l[0], qty: l[1], unit: l[2], optional: !!l[3] };
      }),
      steps: r.steps,
      prepTime: r.prep,
      cookTime: r.cook,
      totalTime: r.prep + r.cook,
      difficulty: r.diff,
      originality: r.orig,
      diets: computeDiets(r, byIngId),
      equipment: r.equip,
      costPerPortion: r.cost,
      why: r.why,
      tip: r.tip
    };
  });

  var BY_ID = {};
  RECIPES.forEach(function (r) { BY_ID[r.id] = r; });

  root.RestecoRecipes = {
    universes: UNIVERSES,
    diets: DIETS,
    equipment: EQUIPMENT,
    difficulties: DIFFICULTIES,
    originCodes: ORIGIN_CODES,
    list: RECIPES,
    byId: BY_ID
  };
})(typeof window !== 'undefined' ? window : globalThis);
