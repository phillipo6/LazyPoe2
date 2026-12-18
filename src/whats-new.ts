// "What's new": shown once in the main window, the first time an updated version starts.
// Add an entry for each release (newest first); a release without one shows nothing.

export interface Text {
  en: string;
  fr: string;
}

export interface ReleaseNotes {
  /** "0.3.6": betas of that version show it too. */
  version: string;
  /** New features, or only bug fixes. */
  kind: "features" | "fixes";
  title: Text;
  intro?: Text;
  sections: { heading?: Text; items: Text[] }[];
}

export const RELEASE_NOTES: ReleaseNotes[] = [
  {
    version: "0.3.25",
    kind: "fixes",
    title: { en: "Safer profile imports and trade login", fr: "Import de profils et connexion au trade plus sûrs" },
    sections: [
      {
        items: [
          {
            en: "Importing a profiles file now only adds profiles: it can no longer change your trade-site login.",
            fr: "Importer un fichier de profils ajoute seulement des profils : il ne peut plus modifier votre connexion au site de trade.",
          },
          {
            en: "Trade-site login: a failed save keeps the login saved before, and removing it reports an error instead of failing silently.",
            fr: "Connexion au site de trade : un enregistrement qui échoue garde la connexion précédente, et sa suppression affiche une erreur au lieu d'échouer sans rien dire.",
          },
          {
            en: "The log file stays small during long sessions.",
            fr: "Le fichier journal reste petit pendant les longues sessions.",
          },
          {
            en: "Thanks to mschoenbein for these fixes.",
            fr: "Merci à mschoenbein pour ces corrections.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.24",
    kind: "features",
    title: { en: "Well of Souls tiers on screen, omen costs, rarity filter", fr: "Tiers du Puits des âmes à l'écran, coût des omens, filtre de rareté" },
    sections: [
      {
        items: [
          {
            en: "Well of Souls: press the screen read key to see the tier of each of the three options beside it on screen. No need to check the item first: LazyPoe2 reads its base on screen.",
            fr: "Puits des âmes : avec le raccourci de lecture d'écran, le tier de chacun des trois choix s'affiche à côté sur l'écran. Plus besoin de vérifier l'objet avant : LazyPoe2 lit sa base à l'écran.",
          },
          {
            en: "Unrevealed Desecrated modifier: with Abyssal bones picked, the item lists what the Well of Souls can offer in that slot.",
            fr: "Modificateur profané non révélé : avec les Os abyssaux sélectionnés, l'objet liste ce que le Puits des âmes peut proposer pour cet emplacement.",
          },
          {
            en: "Omens: each ticked omen shows its price, with the total cost of the currency and its omens.",
            fr: "Omens : chaque omen coché affiche son prix, avec le coût total de l'orbe et de ses omens.",
          },
          {
            en: "Screen read prices: the most expensive line of a list stands out (on or off, and its colour, in Options → Experimental).",
            fr: "Prix lus à l'écran : la ligne la plus chère d'une liste est mise en valeur (activable, couleur au choix dans Options → Experimental).",
          },
          {
            en: "Price check: a Rarity menu, as on the trade site. No rarity filter by default; an option can start from the item's own rarity.",
            fr: "Recherche de prix : un menu Rareté, comme sur le site de trade. Pas de filtre par défaut ; une option permet de partir de la rareté de l'objet.",
          },
          {
            en: "Tablets can be left out of the gear score and the price check, and are by default.",
            fr: "Les Tablettes peuvent être exclues du score d'équipement et de la recherche de prix, et le sont par défaut.",
          },
          {
            en: "Options: the search bar stays at the top while you scroll, and long pages scroll more smoothly.",
            fr: "Options : la barre de recherche reste en haut pendant le défilement, et les longues pages défilent plus vite.",
          },
          {
            en: "Fixed: the price check found nothing for some uniques (Sanguine Diviner); holding the shortcut key after a check no longer moves your character; the Abyssal lords' omens are hidden where they can't work.",
            fr: "Corrigé : la recherche de prix ne trouvait rien pour certains uniques (Sanguine Diviner) ; garder la touche du raccourci enfoncée ne fait plus bouger le personnage ; les omens des seigneurs abyssaux sont masqués là où ils ne marchent pas.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.23",
    kind: "fixes",
    title: { en: "Patch 1.0.0c: renamed reforging materials", fr: "Patch 1.0.0c : matériaux de reforge renommés" },
    sections: [
      {
        items: [
          {
            en: "Reforging shows the upgrading materials under their new names: Sanguar Resin (weapons), Sanguar Thread (armour and belts) and Sanguar Oil (jewellery), with their icons and prices.",
            fr: "Le reforgeage affiche les matériaux d'amélioration sous leurs nouveaux noms : Sanguar Resin (armes), Sanguar Thread (armures et ceintures) et Sanguar Oil (bijoux), avec leurs icônes et leurs prix.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.22",
    kind: "fixes",
    title: { en: "Coins left out in the price check", fr: "Pièces exclues dans le price check" },
    sections: [
      {
        items: [
          {
            en: "Prospero's Coins left out of the price check are no longer scored or dimmed there (the game names their type in the singular).",
            fr: "Les pièces de Prospero exclues du price check n'y sont plus notées ni grisées (le jeu nomme leur type au singulier).",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.21",
    kind: "features",
    title: { en: "Weapon sets, and fixes", fr: "Sets d'armes, et corrections" },
    sections: [
      {
        items: [
          {
            en: "My gear has the game's two weapon sets, a main hand and an off hand each. \"This is my gear…\" asks where you wear the item (weapons and rings).",
            fr: "Mon équipement a les deux sets d'armes du jeu, avec une main droite et une main gauche chacun. « C'est mon équipement… » demande où vous portez l'objet (armes et anneaux).",
          },
          {
            en: "Options → Item check → My saved gear: only the weapon set in use counts (swap it there, as in game), or both sets.",
            fr: "Options → Contrôle d'objet → Mon équipement enregistré : seul le set d'armes utilisé compte (changez-en là, comme en jeu), ou les deux sets.",
          },
          {
            en: "Coins (Prospero's Coin) can be left out of the gear score and the price check's colours, and are by default.",
            fr: "Les pièces (Pièce de Prospero) peuvent être exclues du score d'équipement et des couleurs du price check, et le sont par défaut.",
          },
          {
            en: "The overlay's \"possible mods are hidden\" line opens the options on that setting.",
            fr: "La ligne « mods possibles masqués » de l'overlay ouvre les options sur ce réglage.",
          },
          {
            en: "An item copied in game no longer closes the options in the main window, and the main window comes back unpinned after you close it.",
            fr: "Un objet copié en jeu ne ferme plus les options de la fenêtre principale, et celle-ci revient désépinglée après sa fermeture.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.20",
    kind: "features",
    title: { en: "Your total gear score, item types left out, two weapon slots", fr: "Score total, types d'objets exclus, deux emplacements d'arme" },
    sections: [
      {
        items: [
          {
            en: "Options → Item check → My saved gear shows each item's gear score and your total gear score.",
            fr: "Options → Contrôle d'objet → Mon équipement enregistré affiche le score de chaque objet et votre score d'équipement total.",
          },
          {
            en: "The gear score is an endgame feature: while levelling, almost everything shows as \"Bad gear\", which doesn't mean it is. The options now say so; turn it off while levelling if it gets in your way.",
            fr: "Le score d'équipement est une fonction de fin de jeu : pendant le leveling, presque tout est marqué « mauvais équipement », ce qui ne veut pas dire qu'il l'est. Les options le précisent désormais ; désactivez-le pendant le leveling s'il vous gêne.",
          },
          {
            en: "One-handed weapons have two gear slots, for dual wielding. An item you already saved says so, without Compare or Replace.",
            fr: "Les armes à une main ont deux emplacements, pour le double maniement. Un objet déjà enregistré l'indique, sans Comparer ni Remplacer.",
          },
          {
            en: "Choose which item types count: Options → Item check → Item types left out, one column for the gear score and one for the price check's colours (flasks and charms, for example). Uniques, charms and flasks are left out of both by default.",
            fr: "Choisissez quels types d'objets comptent : Options → Contrôle d'objet → Types d'objets exclus, une colonne pour le score d'équipement et une pour les couleurs du price check (les flacons et les charmes, par exemple). Les uniques, charmes et flacons sont exclus des deux par défaut.",
          },
          {
            en: "Tooltips no longer cover the line you hover in a small overlay: they shrink to fit beside it.",
            fr: "Les info-bulles ne recouvrent plus la ligne survolée dans un petit overlay : elles se réduisent pour tenir à côté.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.19",
    kind: "features",
    title: { en: "Gear score, and compare with your own gear", fr: "Score d'équipement, et comparaison avec votre équipement" },
    sections: [
      {
        heading: { en: "Gear score", fr: "Score d'équipement" },
        items: [
          {
            en: "Every item gets a gear score: each modifier's tier is worth points (100 for T1, 90 for T2, 80 for T3…), added up at the top of the item with a verdict: Bad, Good or Awesome gear.",
            fr: "Chaque objet a un score d'équipement : le tier de chaque modificateur vaut des points (100 pour T1, 90 pour T2, 80 pour T3…), additionnés en haut de l'objet avec un verdict : mauvais, bon ou excellent équipement.",
          },
          {
            en: "Change any modifier's points in Options → Item check, or by clicking its tier in the overlay (\"pts\", or each tier by hand; 0 to ignore it). The verdicts' names, colours and score ranges are yours to set too.",
            fr: "Changez les points de n'importe quel modificateur dans Options → Contrôle d'objet, ou en cliquant sur son tier dans l'overlay (« pts », ou chaque tier à la main ; 0 pour l'ignorer). Les noms, couleurs et plages de score des verdicts se règlent aussi.",
          },
          {
            en: "The price check scores every listing, in its verdict's colour: each verdict's listings can be highlighted, normal or dimmed. Open a listing to see each line's points.",
            fr: "Le price check note chaque annonce, dans la couleur de son verdict : les annonces de chaque verdict peuvent être surlignées, normales ou grisées. Dépliez une annonce pour voir les points de chaque ligne.",
          },
          {
            en: "The overlay's title bar or border can take the colour of the verdict, or of the item's most frequent tier mark (★ ⚠ ⛔).",
            fr: "La barre de titre ou la bordure de l'overlay peut prendre la couleur du verdict, ou de la marque de tier la plus fréquente de l'objet (★ ⚠ ⛔).",
          },
        ],
      },
      {
        heading: { en: "Compare with your gear", fr: "Comparer avec votre équipement" },
        items: [
          {
            en: "Copy your own item in game and click \"This is my gear\": other items of that slot get a Compare button, side by side with yours (gear score, defences, damage, totals). Rings have three slots.",
            fr: "Copiez votre propre objet en jeu et cliquez sur « C'est mon équipement » : les autres objets de cet emplacement ont un bouton Comparer, côte à côte avec le vôtre (score, défenses, dégâts, totaux). Les anneaux ont trois emplacements.",
          },
          {
            en: "Your gear is saved by hand only: reading what your character wears from the game would break GGG's rules. The saved items are listed in the options, each removable. An optional shortcut opens the comparison.",
            fr: "Votre équipement s'enregistre uniquement à la main : lire ce que porte votre personnage depuis le jeu enfreindrait les règles de GGG. Les objets enregistrés sont listés dans les options, chacun supprimable. Un raccourci optionnel ouvre la comparaison.",
          },
        ],
      },
      {
        heading: { en: "Also", fr: "Aussi" },
        items: [
          {
            en: "Uniques show their own modifiers instead of empty prefixes and suffixes.",
            fr: "Les uniques affichent leurs propres modificateurs au lieu de préfixes et suffixes vides.",
          },
          {
            en: "In the price check, hovering a modifier lists every tier of it, as in the item view.",
            fr: "Dans le price check, survoler un modificateur liste tous ses tiers, comme dans la fiche de l'objet.",
          },
          {
            en: "Options → Item check: \"Default points\" and \"Clear all\", each asking first.",
            fr: "Options → Contrôle d'objet : « Points par défaut » et « Tout effacer », chacun avec une confirmation.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.18",
    kind: "features",
    title: { en: "Find the author in game", fr: "Retrouver l'auteur en jeu" },
    sections: [
      {
        items: [
          {
            en: "Options → About shows the author's in-game name (CIDGENO#0748), with a button to copy it for a whisper or a friend request.",
            fr: "Options → À propos affiche le pseudo en jeu de l'auteur (CIDGENO#0748), avec un bouton pour le copier dans un message ou une demande d'ami.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.17",
    kind: "features",
    title: { en: "Prices that follow the page, a poe.ninja link", fr: "Des prix qui suivent la page, un lien poe.ninja" },
    sections: [
      {
        heading: { en: "Screen read (experimental)", fr: "Lecture d'écran (expérimentale)" },
        items: [
          {
            en: "The price labels follow the list: a new page (stash tab, tome) is read again by itself, every 2 s or as soon as it changes (Options → Experimental). A green \"OCR ON\" dot shows it running; everything stops once the list is closed.",
            fr: "Les étiquettes de prix suivent la liste : une nouvelle page (onglet du coffre, tome) est relue toute seule, toutes les 2 s ou dès qu'elle change (Options → Expérimental). Un point vert « OCR ON » montre qu'elle tourne ; tout s'arrête quand la liste est fermée.",
          },
          {
            en: "Uncut gems and fluxes get the price of their own level; levels poe.ninja doesn't list say \"no price\". Names read elsewhere on screen (the minimap) no longer get a price, and labels no longer blink.",
            fr: "Les gemmes taillées et les flux ont le prix de leur propre niveau ; les niveaux absents de poe.ninja disent « pas de prix ». Les noms lus ailleurs à l'écran (la mini-carte) n'ont plus de prix, et les étiquettes ne clignotent plus.",
          },
        ],
      },
      {
        heading: { en: "Price check", fr: "Price check" },
        items: [
          {
            en: "\"Price on poe.ninja\" opens the item's page on poe.ninja, in your league.",
            fr: "« Price on poe.ninja » ouvre la page de l'objet sur poe.ninja, dans votre ligue.",
          },
          {
            en: "Negative values keep their minus (\"-13% to Cold Resistance\" was searched as 13 and added to the resistance total).",
            fr: "Les valeurs négatives gardent leur signe (« -13% to Cold Resistance » était cherché comme 13 et ajouté au total des résistances).",
          },
        ],
      },
      {
        heading: { en: "Options", fr: "Options" },
        items: [
          {
            en: "The search goes from one result to the next (arrows, Enter), with a button per section found.",
            fr: "La recherche passe d'un résultat à l'autre (flèches, Entrée), avec un bouton par section trouvée.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.16",
    kind: "features",
    title: { en: "A help page, a search in the options", fr: "Une page d'aide, une recherche dans les options" },
    sections: [
      {
        heading: { en: "New", fr: "Nouveautés" },
        items: [
          {
            en: "A ? button, in the title bar and on the overlay, opens a help page: how to use each feature, step by step.",
            fr: "Un bouton ?, dans la barre de titre et sur l'overlay, ouvre une page d'aide : comment utiliser chaque fonction, pas à pas.",
          },
          {
            en: "A search box at the top of the options finds a setting by its name or description.",
            fr: "Une zone de recherche en haut des options retrouve un réglage par son nom ou sa description.",
          },
          {
            en: "Currency bar: one currency at a time by default (clicking one unticks the other); an option keeps several at once.",
            fr: "Barre des monnaies : une monnaie à la fois par défaut (en cliquer une décoche l'autre) ; une option garde plusieurs à la fois.",
          },
          {
            en: "An option turns off the strike-through on the modifiers a currency would remove: they are only coloured.",
            fr: "Une option enlève le trait sur les modificateurs qu'une monnaie retirerait : ils sont seulement colorés.",
          },
        ],
      },
      {
        heading: { en: "Fixes", fr: "Corrections" },
        items: [
          {
            en: "Values can be typed in the overlay's boxes (price check), not only changed with the arrows.",
            fr: "Les valeurs se tapent au clavier dans les cases de l'overlay (price check), plus seulement avec les flèches.",
          },
          {
            en: "Back from the options opened from the overlay shows the overlay again; currencies show their price in the main window.",
            fr: "Revenir des options ouvertes depuis l'overlay réaffiche l'overlay ; les monnaies affichent leur prix dans la fenêtre principale.",
          },
          {
            en: "Go to hideout (F5): the chat no longer flashes on screen.",
            fr: "Aller au hideout (F5) : le chat ne s'affiche plus à l'écran.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.15",
    kind: "features",
    title: { en: "A clearer help, better screen reads", fr: "Une aide plus claire, de meilleures lectures d'écran" },
    sections: [
      {
        heading: { en: "Main window", fr: "Fenêtre principale" },
        items: [
          {
            en: "The help lists every feature with its shortcut, as set in your options; a feature without a key links to the options.",
            fr: "L'aide liste chaque fonction avec son raccourci, tel que réglé dans vos options ; une fonction sans touche renvoie aux options.",
          },
        ],
      },
      {
        heading: { en: "Screen read (experimental)", fr: "Lecture d'écran (expérimentale)" },
        items: [
          {
            en: "The screen is read twice, enlarged and as it is: lines the OCR missed once are found (a Thane rune on the Runeshape tome).",
            fr: "L'écran est lu deux fois, agrandi et tel quel : les lignes ratées une fois par l'OCR sont retrouvées (une rune Thane du Runeshape tome).",
          },
          {
            en: "Greater Exalted Orbs are priced as such, no longer as Exalted Orbs; names the OCR splits or joins are found.",
            fr: "Les Greater Exalted Orbs ont leur propre prix, plus celui de l'Exalted Orb ; les noms coupés ou collés par l'OCR sont retrouvés.",
          },
          {
            en: "Rewards without a price (named skill and support gems) get a greyed \"no price\" label, and a note says the OCR is experimental.",
            fr: "Les récompenses sans prix (gemmes de compétence et de soutien nommées) ont une étiquette grise « pas de prix », et une note rappelle que l'OCR est expérimental.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.14",
    kind: "features",
    title: { en: "Reforging: Forgemarks and Bloodvials", fr: "Reforgeage : Forgemarks et Bloodvials" },
    sections: [
      {
        heading: { en: "Currencies", fr: "Monnaies" },
        items: [
          {
            en: "A new Reforging icon in the currency bar groups the Conquerors of Wraeclast materials: only the ones your item can use show, Forgemark, Greater (level 35+), Perfect (level 50+), Upgrading (items of level 35 or less) and Bloodmark.",
            fr: "Une nouvelle icône Reforgeage dans la barre des monnaies regroupe les matériaux de Conquerors of Wraeclast : seuls ceux utilisables sur votre objet s'affichent, Forgemark, Greater (niveau 35+), Perfect (niveau 50+), Amélioration (objets de niveau 35 ou moins) et Bloodmark.",
          },
          {
            en: "See the modifiers you can mark and what reforging can turn them into: the item's usual pool for Forgemarks (a prefix stays a prefix), the exclusive Bloodforged modifiers of your item type for a Bloodmark (a suffix, one per item).",
            fr: "Voyez les modificateurs que vous pouvez marquer et ce que le reforgeage peut en faire : le pool habituel de l'objet pour les Forgemarks (un préfixe reste un préfixe), les modificateurs Bloodforged exclusifs de votre type d'objet pour un Bloodmark (un suffixe, un par objet).",
          },
        ],
      },
      {
        heading: { en: "Fixes", fr: "Corrections" },
        items: [
          {
            en: "The overlay no longer closes when picking a currency version makes it smaller under the cursor.",
            fr: "L'overlay ne se ferme plus quand le choix d'une version de monnaie le rétrécit sous le curseur.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.13",
    kind: "features",
    title: { en: "Map check, item check and build profiles", fr: "Vérif. de carte, vérif. des objets et profils de build" },
    sections: [
      {
        heading: { en: "Map check", fr: "Vérif. de carte" },
        items: [
          {
            en: "A waystone or tablet copied with the mod check shortcut opens on its map check: click a modifier to mark it ⛔ brick (can't run it), ⚠ dangerous or ★ wanted, and the banner says if the map is safe for your build.",
            fr: "Une pierre de passage ou une tablette copiée avec le raccourci de vérif. des mods s'ouvre sur sa vérif. de carte : cliquez sur un modificateur pour le marquer ⛔ bloquant (impossible à faire), ⚠ dangereux ou ★ voulu, et le bandeau dit si la carte est sûre pour votre build.",
          },
        ],
      },
      {
        heading: { en: "Item check", fr: "Vérif. des objets" },
        items: [
          {
            en: "Mark the tiers you want on each modifier, ★ green, ⚠ orange or ⛔ red, with tier ranges or every tier: the overlay colours your item's modifiers and sums them up. Click a modifier in the overlay to set its rule, for every item or only that item type.",
            fr: "Marquez les tiers voulus pour chaque modificateur, ★ vert, ⚠ orange ou ⛔ rouge, avec des plages de tiers ou tous les tiers : l'overlay colore les modificateurs de votre objet et en fait le résumé. Cliquez sur un modificateur dans l'overlay pour régler sa règle, pour tous les objets ou seulement ce type d'objet.",
          },
          {
            en: "Rules can be global, global with exceptions by item type, or by item type only: your choice, in Options → Item check.",
            fr: "Les règles peuvent être globales, globales avec des exceptions par type d'objet, ou par type d'objet seulement : à vous de choisir, dans Options → Vérif. des objets.",
          },
        ],
      },
      {
        items: [
          {
            en: "Build profiles: one per character, each with its own map marks and item rules.",
            fr: "Profils de build : un par personnage, chacun avec ses marques de cartes et ses règles d'objets.",
          },
          {
            en: "Options → Backup: export and import your settings, or share only your build profiles. Personal data (POESESSID, account name) is left out unless you choose otherwise.",
            fr: "Options → Sauvegarde : exportez et importez vos réglages, ou partagez seulement vos profils de build. Les données personnelles (POESESSID, nom de compte) restent hors du fichier sauf si vous choisissez le contraire.",
          },
          {
            en: "Tooltips no longer cover the text you are pointing at.",
            fr: "Les info-bulles ne recouvrent plus le texte que vous pointez.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.12",
    kind: "features",
    title: { en: "Better price checks", fr: "Des recherches de prix plus justes" },
    sections: [
      {
        items: [
          {
            en: "Attack speed and accuracy on gloves, helmets and other armour are searched as they are on the trade site: these searches used to find nothing.",
            fr: "La vitesse d'attaque et la précision sur les gants, casques et autres armures sont recherchées comme sur le site d'échange : ces recherches ne trouvaient rien.",
          },
          {
            en: "Runes in sockets that add accuracy or attack speed to a weapon, or defences to armour, are searched correctly too.",
            fr: "Les runes en châsse qui ajoutent précision ou vitesse d'attaque à une arme, ou des défenses à une armure, sont aussi recherchées correctement.",
          },
          {
            en: "New \"Requires level … or less\" box in the price check, for levelling gear: it starts at the item's level, and you can change it.",
            fr: "Nouvelle case « Niveau requis … ou moins » dans la recherche de prix, pour l'équipement de leveling : elle part du niveau de l'objet, et vous pouvez le changer.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.11",
    kind: "features",
    title: { en: "Read the screen (experimental)", fr: "Lire l'écran (expérimental)" },
    intro: {
      en: "Press Alt + B for what can't be copied. LazyPoe2 reads the screen with Windows' text recognition, only when you press the key, and sends nothing to the game. Turn it off in Options → Experimental.",
      fr: "Appuyez sur Alt + B pour ce qui ne peut pas être copié. LazyPoe2 lit l'écran avec la reconnaissance de texte de Windows, seulement quand vous appuyez sur la touche, et n'envoie rien au jeu. Désactivable dans Options → Expérimental.",
    },
    sections: [
      {
        items: [
          {
            en: "Runeshape tome: the price of each rune (poe.ninja) beside its line, over the game, until you close the tome.",
            fr: "Tome Runeshape : le prix de chaque rune (poe.ninja) à côté de sa ligne, par-dessus le jeu, jusqu'à ce que vous fermiez le tome.",
          },
          {
            en: "Well of Souls: the tier of each option offered, for the last item you checked.",
            fr: "Puits des âmes : le tier de chaque choix proposé, pour le dernier objet vérifié.",
          },
          {
            en: "Abyssal bones: the lords' modifiers are listed whatever the item level, as the game offers them.",
            fr: "Os abyssaux : les modificateurs des seigneurs sont listés quel que soit le niveau de l'objet, comme le jeu les propose.",
          },
          {
            en: "What's new shows the last 10 updates, with a link to all of them on GitHub. \"Mod check (stays open)\" no longer has a default key: set one in Options → Shortcuts.",
            fr: "Les nouveautés montrent les 10 dernières mises à jour, avec un lien vers toutes sur GitHub. « Vérif. des mods (reste ouvert) » n'a plus de touche par défaut : choisissez-en une dans Options → Raccourcis.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.10",
    kind: "features",
    title: { en: "Clearer crafting overlay", fr: "Un overlay de craft plus clair" },
    sections: [
      {
        items: [
          {
            en: "Fractured modifiers show in gold with a \"Fractured\" badge: no currency can remove them, which is why they're left out of the removal chances.",
            fr: "Les modificateurs fracturés s'affichent en doré avec un badge « Fracturé » : aucune monnaie ne peut les retirer, c'est pourquoi ils ne comptent pas dans les chances de retrait.",
          },
          {
            en: "Clicking a currency in the bar always shows what it can add, even with the possible mods hidden in the options (Abyssal bones included).",
            fr: "Cliquer sur une monnaie dans la barre affiche toujours ce qu'elle peut ajouter, même avec les mods possibles masqués dans les options (os abyssaux compris).",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.9",
    kind: "features",
    title: { en: "See the listed items", fr: "Voir les objets en vente" },
    sections: [
      {
        items: [
          {
            en: "In the price check, the eye button next to a listing shows its item under the row: properties, implicit, and modifiers with their tiers.",
            fr: "Dans le price check, le bouton œil à côté d'une annonce affiche son objet sous la ligne : propriétés, implicite, et modificateurs avec leurs tiers.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.8",
    kind: "fixes",
    title: { en: "More accurate price check values", fr: "Des valeurs de price check plus justes" },
    sections: [
      {
        items: [
          {
            en: "Defences and Physical DPS at 20% quality now match the trade site: they were up to 5% too low on items with less quality.",
            fr: "Les défenses et le DPS physique à 20 % de qualité correspondent maintenant au site d'échange : ils étaient jusqu'à 5 % trop bas sur les objets avec moins de qualité.",
          },
          {
            en: "Those values show an \"at 20% quality\" badge, with the item's current value next to it.",
            fr: "Ces valeurs affichent un badge « à 20 % qual. », avec la valeur actuelle de l'objet à côté.",
          },
          {
            en: "Total Life and total Mana count Strength and Intelligence like the trade site: 2 Life per Strength, 2 Mana per Intelligence.",
            fr: "La Vie et le Mana totaux comptent la Force et l'Intelligence comme le site d'échange : 2 de Vie par Force, 2 de Mana par Intelligence.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.7",
    kind: "features",
    title: { en: "Softer price check bars", fr: "Des barres de price check plus discrètes" },
    sections: [
      {
        items: [
          {
            en: "The price check's value bars are thinner and a softer green.",
            fr: "Les barres de valeur du price check sont plus fines, dans un vert plus doux.",
          },
          {
            en: "Choose their colour in Options → Overlay, with the text colours.",
            fr: "Choisissez leur couleur dans Options → Overlay, avec les couleurs de texte.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.6",
    kind: "features",
    title: { en: "Price check is here", fr: "Le price check est arrivé" },
    intro: {
      en: "LazyPoe2 now prices your items right in the game, from the official trade site and poe.ninja.",
      fr: "LazyPoe2 estime maintenant le prix de vos objets directement en jeu, avec le site d'échange officiel et poe.ninja.",
    },
    sections: [
      {
        heading: { en: "How it works", fr: "Comment ça marche" },
        items: [
          {
            en: "Hover an item and press Alt + F: the overlay lists its defences, DPS, totals and modifiers, each with its tier.",
            fr: "Survolez un objet et appuyez sur Alt + F : l'overlay liste ses défenses, son DPS, ses totaux et ses modificateurs, chacun avec son tier.",
          },
          {
            en: "Its best modifiers are already ticked (T1 to T2 by default). Tick, untick, move a slider or type a value, then Search prices: the cheapest offers appear below.",
            fr: "Ses meilleurs modificateurs sont déjà cochés (T1 à T2 par défaut). Cochez, décochez, déplacez un curseur ou tapez une valeur, puis Search prices : les offres les moins chères s'affichent dessous.",
          },
          {
            en: "Similar, Exact, Base only or Tick all in one click. Trade site ↗ (or Alt + T) opens the same search on pathofexile.com.",
            fr: "Similar, Exact, Base only ou Tout cocher en un clic. Trade site ↗ (ou Alt + T) ouvre la même recherche sur pathofexile.com.",
          },
        ],
      },
      {
        heading: { en: "Currency, uniques and more", fr: "Monnaie, uniques et le reste" },
        items: [
          {
            en: "Currency, essences, runes, soul cores, fragments…: Alt + V shows the poe.ninja price, its last 7 days and the volume traded. Alt + F also lists the exchange's sellers.",
            fr: "Monnaie, essences, runes, soul cores, fragments… : Alt + V montre le prix poe.ninja, ses 7 derniers jours et le volume échangé. Alt + F liste aussi les vendeurs de l'échange.",
          },
          {
            en: "Uniques: the lines whose value was rolled are ticked, and runes and granted skills are listed.",
            fr: "Uniques : les lignes dont la valeur a été tirée sont cochées, les runes et les compétences conférées sont listées.",
          },
          {
            en: "Optional: add your trade-site login in Options to travel to a seller's hideout with the house button. Your own listings are hidden.",
            fr: "En option : ajoutez votre connexion au site d'échange dans les Options pour aller au repaire d'un vendeur avec le bouton maison. Vos propres annonces sont masquées.",
          },
        ],
      },
      {
        heading: { en: "Make it yours", fr: "À votre goût" },
        items: [
          {
            en: "Options → Price check: the tiers ticked, totals or modifiers, the totals always ticked, the listings searched.",
            fr: "Options → Price check : les tiers cochés, totaux ou modificateurs, les totaux toujours cochés, les annonces cherchées.",
          },
          {
            en: "Also new: an alternate key for every shortcut, and a pin that keeps the main window above the game. The item copy now works on every item.",
            fr: "Aussi : une touche alternative pour chaque raccourci, et une punaise qui garde la fenêtre principale au-dessus du jeu. La copie d'objet marche maintenant sur tous les objets.",
          },
        ],
      },
    ],
  },
];

/** "0.3.6-beta.1" → [0, 3, 6]. */
function numbers(version: string): number[] {
  return version.split("-")[0].split(".").map((n) => Number(n) || 0);
}

function compare(a: string, b: string): number {
  const x = numbers(a);
  const y = numbers(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** The notes of the releases after `lastSeen`, up to `current`, newest first. */
/** Every release's notes on GitHub, for the older ones. */
export const RELEASES_URL = "https://github.com/andyanthoine/LazyPoe2/releases";

/** The last `count` releases up to the running one, newest first. */
export function recentNotes(current: string, count = 10, notes = RELEASE_NOTES): ReleaseNotes[] {
  return notes.filter((n) => compare(n.version, current) <= 0).slice(0, count);
}

export function unseenNotes(lastSeen: string, current: string, notes = RELEASE_NOTES): ReleaseNotes[] {
  return notes.filter((n) => compare(n.version, current) <= 0 && (!lastSeen || compare(n.version, lastSeen) > 0));
}
