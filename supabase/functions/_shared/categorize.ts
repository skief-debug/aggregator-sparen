// Shared, deterministic product categorization for ALL stores (same filters everywhere).
// Order matters: the first matching rule wins, so specific rules come before general ones.
// Category/subcategory names match the ordering in the view deals_with_store (category_order).

export type Cat = { category: string; subcategory: string | null; is_alcohol: boolean; is_non_food: boolean };

const R: [RegExp, string, string | null][] = [
  // Non-Food first, so "Lammfellboots" or "Kerzenständer" never end up as food
  [/(boots|schuh|stiefel|jacke|hose|shirt|pullover|socken|leggings|mütze|handschuh|\bschal\b)/i, "Non-Food", "Kleidung"],
  [/(lampe|leuchte|lichterkette|werkzeug|akku|bohr|säge|schrauber|kabel|batterie|ladegerät|kopfhörer|lautsprecher|staubsauger|wasserkocher|toaster|mixer|heizlüfter)/i, "Non-Food", "Technik & Werkzeug"],
  [/(decke|kissen|bettwäsche|handtuch|teppich|vorhang|kerze|deko|geschenkpapier|backpapier|alufolie|frischhaltefolie|topf|pfanne|messer|geschirr|glas(?:er)?set|spielzeug|puzzle|pflanze|blumen|weihnachtsstern)/i, "Non-Food", "Haushalt & Deko"],
  [/(hundefutter|katzenfutter|tiernahrung|katzenstreu)/i, "Non-Food", "Tierbedarf"],
  [/(lego|playmobil|hasbro|ravensburger|jumbo|hitster|spielset|parkside|silvercrest|livarno|crivit|tesa|packband|tacker|nagelgerät|dampfbürste|druckluft|ersatzrollen|transporthilfe|werkzeugset|gerät\b|\»)/i, "Non-Food", "Technik & Werkzeug"],
  [/(boxer|slip|unterhose|unterwäsche|bh\b|pyjama|schlafanzug|bademantel)/i, "Non-Food", "Kleidung"],
  [/(spannbett|bettlaken|bettbezug|matratze|schnittgrün|kalanchoe|amaryllis|weihnachtsbaum|tanne|adventskranz|orchidee)/i, "Non-Food", "Haushalt & Deko"],
  // Drugstore / household consumables
  [/(toilettenpapier|küchenrolle|taschentücher|servietten)/i, "Haushalt & Pflege", "Papierwaren"],
  [/(swiffer|bodentücher|feuchttücher|waschmittel|weichspüler|spülmittel|spülmaschinen|reiniger|putz|müllbeutel|entkalker)/i, "Haushalt & Pflege", "Reinigung"],
  [/(shampoo|dusch|deo|zahnpasta|zahnbürste|(hand|gesichts|haut|sonnen|körper|tages|nacht)creme|lotion|rasier|windel|seife|haarspray|tampon|binden)/i, "Haushalt & Pflege", "Körperpflege"],
  // Frozen before meat/veg, only when explicitly frozen
  [/(tiefkühl|\btk[- ]|tiefgefroren).*(pizza|flammkuchen)|(pizza|flammkuchen)/i, "Tiefkühl", "Pizza"],
  [/(pommes|kroketten|rösti|wedges|kartoffeltaschen)/i, "Tiefkühl", "Pommes & Kartoffelprodukte"],
  [/(tiefkühl|\btk[- ]|tiefgefroren|frost).*(fisch|lachs|garnele|hähnchen|fleisch|nuggets|fischstäbchen)|fischstäbchen|backfisch|ofen-?fisch/i, "Tiefkühl", "TK Fisch & Fleisch"],
  [/(tiefkühl|\btk[- ]|tiefgefroren|rahmspinat|gemüsepfanne|kaisergemüse|erbsen.*möhren)/i, "Tiefkühl", "TK Gemüse & Fertiggerichte"],
  [/(\beis\b|eiscreme|magnum|cornetto|mövenpick eis|eis am stiel|sorbet)/i, "Süßes & Snacks", "Eis & Desserts"],
  // Drinks
  [/(freixenet|mumm|sekt|prosecco|champagner|crémant|(?<!sch)wein\b|rotwein|weißwein|weisswein|rosé|riesling|merlot|grauburgunder|glühwein|beerenauslese)/i, "Getränke", "Wein & Sekt"],
  [/(\bbier\b|pils|radler|weizen(?!mehl)|helles|export\b|alkoholfrei.*bier)/i, "Getränke", "Bier"],
  [/(wodka|whisk|\bgin\b|\brum\b|likör|liqueur|baileys|jägermeister|fireball|don papa|\bkorn\b|schnaps|aperol|weinbrand|spirituose)/i, "Getränke", "Spirituosen"],
  [/(energy|red bull|monster)/i, "Getränke", "Energy Drinks"],
  [/(cola|limo|fanta|sprite|eistee|schorle|brause)/i, "Getränke", "Cola & Limonade"],
  [/(mineralwasser|\bwasser\b|sprudel|medium)/i, "Getränke", "Wasser"],
  [/(chai|latte macchiato|kaffee|espresso|cappuccino|crema|kaffeepads|kapseln)/i, "Getränke", "Kaffee & Espresso"],
  [/(\btee\b|teebeutel|früchtetee|kräutertee|wintertee)/i, "Getränke", "Tee"],
  [/(saft|nektar|smoothie)/i, "Getränke", "Saft"],
  // Meat & fish (fresh)
  [/(lachs|thunfisch|forelle|hering|garnele|shrimps|scampi|seelachs|kabeljau|fisch|matjes|muscheln)/i, "Fleisch & Fisch", "Fisch & Meeresfrüchte"],
  [/(vegan|vegetarisch|veggie|tofu|seitan|fleischersatz|plant-?based)/i, "Fleisch & Fisch", "Vegetarisch & Vegan"],
  [/(salami|schinken|wurst|würstchen|bratwurst|wiener|aufschnitt|mortadella|leberkäse|leberwurst|bacon|speck|chorizo|cabanossi)/i, "Fleisch & Fisch", "Wurst & Schinken"],
  [/(hähnchen|hühner|geflügel|pute|puten|chicken|ente|gans|chicken wings)/i, "Fleisch & Fisch", "Hähnchen & Geflügel"],
  [/(schwein|schnitzel|kotelett|nacken|rippchen|spare ?ribs|kassler)/i, "Fleisch & Fisch", "Schwein & Schnitzel"],
  [/(hack|rind|steak|burger patty|gulasch|roastbeef|entrecôte|rumpsteak)/i, "Fleisch & Fisch", "Hackfleisch & Rind"],
  [/(filet|braten|lamm|wild)/i, "Fleisch & Fisch", "Schwein & Schnitzel"],
  // Dairy
  [/(hanuta|duplo|ferrero|merci|raffaello|röschen|schoko|praline|kinder |milka|ritter sport|lindt|toblerone|nutella|adventskalender|weihnachtsmann)/i, "Süßes & Snacks", "Schokolade"],
  [/(milch|sahne|schmand|crème fraîche|creme fraiche|cremefine|kaffeesahne|kondensmilch)/i, "Milch & Käse", "Milch & Sahne"],
  [/(butter|margarine|rama|lätta)/i, "Milch & Käse", "Butter & Margarine"],
  [/(joghurt|quark|skyr|pudding|grießbrei|dessert|kefir|ayran)/i, "Milch & Käse", "Joghurt & Quark"],
  [/(käse|gouda|emmentaler|mozzarella|camembert|brie|feta|schafskäse|frischkäse|parmesan|cheddar|buko|halloumi|raclette|almzeit|bavaria blu|bergader|leerdammer|tilsiter)/i, "Milch & Käse", "Käse & Aufschnitt"],
  [/(\beier\b|freilandeier|bio-?eier|eier\b)/i, "Milch & Käse", "Eier"],
  // Sweets & snacks
  [/(chips|flips|cracker|salzstangen|brezeln|erdnüsse|nüsse|pom-?bär|popcorn|nachos)/i, "Süßes & Snacks", "Chips & Salziges"],
  [/(gummi|haribo|fruchtgummi|bonbon|lakritz|kaugummi|marshmallow)/i, "Süßes & Snacks", "Gummibärchen & Bonbons"],
  [/(keks|waffel|oreo|plätzchen|spekulatius|lebkuchen|zwieback|riegel|müsliriegel)/i, "Süßes & Snacks", "Kekse & Waffeln"],
  // Bakery & dry goods
  [/(torte|kuchen|stollen|croissant|plunder|donut|muffin|berliner|gebäck|schnecke)/i, "Brot & Backwaren", "Kuchen & Gebäck"],
  [/(brötchen|baguette|ciabatta|laugen|semmel|toastbrötchen)/i, "Brot & Backwaren", "Brötchen & Baguette"],
  [/(brot\b|vollkornbrot|toast|sandwich|knäcke|brot)/i, "Brot & Backwaren", "Brot"],
  [/(nudel|pasta|spaghetti|penne|maccheroni|fusilli|lasagne|tortellini|gnocchi|\breis\b|couscous|bulgur)/i, "Brot & Backwaren", "Nudeln & Reis"],
  [/(müsli|cornflakes|haferflocken|granola|cerealien)/i, "Brot & Backwaren", "Müsli & Cerealien"],
  [/(soße|sauce|ketchup|senf|mayo|pesto|dressing|brühe|konserve|dose|öl\b|essig|gewürz|mehl|zucker|backmischung)/i, "Brot & Backwaren", "Konserven, Saucen & Backzutaten"],
  // Fruit & veg
  [/(gurke)/i, "Obst & Gemüse", "Gurken"],
  [/(tomate)/i, "Obst & Gemüse", "Tomaten"],
  [/(kartoffel|speisekartoffel|süßkartoffel)/i, "Obst & Gemüse", "Kartoffeln"],
  [/(apfel|äpfel|birne)/i, "Obst & Gemüse", "Äpfel"],
  [/(banane)/i, "Obst & Gemüse", "Bananen"],
  [/(paprika|chili|zucchini|aubergine)/i, "Obst & Gemüse", "Paprika"],
  [/(salat|rucola|spinat|feldsalat)/i, "Obst & Gemüse", "Salate"],
  [/(kohl|brokkoli|broccoli|blumenkohl|rosenkohl|wirsing)/i, "Obst & Gemüse", "Kohl & Brokkoli"],
  [/(beere|erdbeer|himbeer|heidelbeer|blaubeer)/i, "Obst & Gemüse", "Beeren"],
  [/(orange|mandarine|clementine|zitrone|limette|grapefruit)/i, "Obst & Gemüse", "Zitrusfrüchte"],
  [/(traube)/i, "Obst & Gemüse", "Trauben"],
  [/(zwiebel|knoblauch|lauch|porree)/i, "Obst & Gemüse", "Zwiebeln & Knoblauch"],
  [/(pilz|champignon)/i, "Obst & Gemüse", "Pilze"],
  [/(möhre|karotte)/i, "Obst & Gemüse", "Karotten & Möhren"],
  [/(avocado)/i, "Obst & Gemüse", "Avocados"],
  [/(litschi|physalis|kaki|kiwi|ananas|mango|melone|granatapfel|obst|gemüse|kräuter)/i, "Obst & Gemüse", null],
];

const ALCOHOL = new Set(["Wein & Sekt", "Bier", "Spirituosen"]);

export function categorize(...parts: (string | null | undefined)[]): Cat {
  const text = parts.filter(Boolean).join(" ");
  for (const [re, category, subcategory] of R) {
    if (re.test(text)) {
      const alcoholFree = /alkoholfrei/i.test(text);
      return {
        category,
        subcategory,
        is_alcohol: !!subcategory && ALCOHOL.has(subcategory) && !alcoholFree,
        is_non_food: category === "Non-Food",
      };
    }
  }
  return { category: "Sonstiges", subcategory: null, is_alcohol: false, is_non_food: false };
}
