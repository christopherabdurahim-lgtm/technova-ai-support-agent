/**
 * DEMO CATALOGUE
 * ------------------------------------------------------------------
 * Brands and perfume names are real products. Fragrance notes follow the
 * houses' publicly listed compositions and should be re-checked against the
 * retailer's supplier sheets before launch.
 *
 * PRICES, STOCK, SKUs, LONGEVITY/SILLAGE GUIDES AND BRANCHES ARE DEMO DATA.
 * Every product is flagged `demoPrice: true` and the storefront shows a
 * "demo price" notice until a retailer replaces them in the admin panel.
 * Product images are original procedural 3D renders (see scripts/), not
 * brand photography — replace them with licensed imagery from the retailer.
 */
import type { Brand, BottleStyle, Campaign, Category, Family, Gender, Occasion, Product, Segment, StoreBranch, Concentration, I18nText } from "./types";

export const brands: Brand[] = [
  ["chanel", "Chanel", "France", "A Parisian maison whose fragrances are defined by abstraction, polish and restraint.", "Абстрактные, отточенные и сдержанные ароматы парижского дома.", "Abstrakt, nafis va vazmin ifor yaratuvchi Parij uyi."],
  ["dior", "Dior", "France", "French couture house with a fragrance wardrobe from crisp freshness to opulent florals.", "Французский дом высокой моды: от свежести до пышных цветочных композиций.", "Fransuz kutyur uyi: tetiklikdan boy gulli kompozitsiyalargacha."],
  ["tom-ford", "Tom Ford", "USA", "Bold, sensual compositions built around precious woods, resins and dark florals.", "Смелые чувственные композиции с драгоценными древесинами и смолами.", "Qimmatbaho yog'ochlar va smolalarga asoslangan jasur, shahvoniy kompozitsiyalar."],
  ["creed", "Creed", "France", "Fragrance house known for fruity-woody and fresh aromatic signatures.", "Парфюмерный дом с фруктово-древесными и свежими акцентами.", "Mevali-yog'ochli va tetik aromatik imzolari bilan tanilgan uy."],
  ["xerjoff", "Xerjoff", "Italy", "Italian niche house celebrated for rich, luminous and generous compositions.", "Итальянский нишевый дом с насыщенными, сияющими композициями.", "Boy va nurli kompozitsiyalari bilan mashhur italyan nish uyi."],
  ["byredo", "Byredo", "Sweden", "Stockholm house of minimalist, evocative scents with a modern sensibility.", "Стокгольмский дом минималистичных, образных ароматов.", "Minimalist va ta'sirchan iforlar yaratuvchi Stokgolm uyi."],
  ["mfk", "Maison Francis Kurkdjian", "France", "Parisian maison of luminous, precisely crafted compositions.", "Парижский дом светоносных, точно выверенных композиций.", "Nurli va aniq ishlangan kompozitsiyalar Parij uyi."],
  ["kilian", "Kilian Paris", "France", "Indulgent, cocktail-inspired fragrances with a nocturnal glamour.", "Чувственные ароматы с вечерним гламуром и коктейльным настроением.", "Kechki jozibali, kokteyl ruhidagi iforlar."],
  ["initio", "Initio Parfums Privés", "France", "Niche house exploring magnetic musks, ouds and addictive accords.", "Нишевый дом магнетических мускусов, удов и притягательных аккордов.", "Magnit mushk, ud va jozibali akkordlar nish uyi."],
  ["mancera", "Mancera", "France", "Generous, long-wearing compositions with bold, joyful character.", "Щедрые, стойкие композиции смелого характера.", "Jasur xarakterli, uzoq saqlanadigan boy kompozitsiyalar."],
  ["montale", "Montale", "France", "Paris-based house specialising in oud, rose and amber accords.", "Парижский дом, специализирующийся на уде, розе и амбре.", "Ud, atirgul va amber akkordlariga ixtisoslashgan Parij uyi."],
  ["roja", "Roja Parfums", "United Kingdom", "London house of richly layered, haute-parfumerie compositions.", "Лондонский дом многослойных композиций высокой парфюмерии.", "Ko'p qatlamli yuqori parfyumeriya kompozitsiyalari London uyi."],
].map(([slug, name, country, en, ru, uz]) => ({ id: slug, slug, name, country, description: { en, ru, uz }, active: true }));

export const categories: Category[] = (
  [
    ["men", "gender", "Men", "Мужские", "Erkaklar uchun"],
    ["women", "gender", "Women", "Женские", "Ayollar uchun"],
    ["unisex", "gender", "Unisex", "Унисекс", "Uniseks"],
    ["niche", "segment", "Niche", "Нишевая парфюмерия", "Nish parfyumeriya"],
    ["designer", "segment", "Designer", "Дизайнерская парфюмерия", "Dizayner parfyumeriya"],
    ["arabic", "segment", "Arabic & Oud", "Арабская и уд", "Arab va ud"],
    ["exclusive", "collection", "Exclusive collections", "Эксклюзивные коллекции", "Eksklyuziv kolleksiyalar"],
    ["new", "collection", "New arrivals", "Новинки", "Yangi kelganlar"],
    ["bestseller", "collection", "Best sellers", "Бестселлеры", "Eng ko'p sotilganlar"],
    ["gift", "collection", "Gift sets & ideas", "Подарки", "Sovg'alar"],
  ] as const
).map(([slug, kind, en, ru, uz], i) => ({ id: slug, slug, kind, name: { en, ru, uz }, sort: i }));

type Row = {
  slug: string; brand: string; name: string; conc: Concentration; gender: Gender; segment: Segment;
  families: Family[]; col: string[]; sizes: [number, number][];
  top: string[]; heart: string[]; base: string[]; lon: number; sil: number; occ: Occasion[];
  d: [string, string, string]; b: BottleStyle;
};

const B = (shape: BottleStyle["shape"], glass: string, liquid: string, cap: BottleStyle["cap"], capColor: string, capMetal = true): BottleStyle => ({ shape, glass, liquid, cap, capColor, capMetal });
const GOLD = "#c8a86b", SILVER = "#c9ccd1", BLACK = "#121212", BRONZE = "#8a6a45";

const rows: Row[] = [
  { slug: "chanel-bleu-de-chanel-edp", brand: "chanel", name: "Bleu de Chanel", conc: "EDP", gender: "men", segment: "designer", families: ["woody", "fresh"], col: ["bestseller", "gift"], sizes: [[50, 1890000], [100, 2650000], [150, 3390000]],
    top: ["Grapefruit", "Lemon", "Mint", "Pink pepper"], heart: ["Ginger", "Nutmeg", "Jasmine"], base: ["Incense", "Vetiver", "Cedar", "Sandalwood", "Labdanum"], lon: 4, sil: 3, occ: ["day", "office", "evening"],
    d: ["A woody aromatic built on a clean citrus opening that settles into incense and sandalwood — polished from morning meetings to late dinners.", "Древесно-ароматическая композиция: чистые цитрусы раскрываются ладаном и сандалом — безупречно от утренних встреч до позднего ужина.", "Toza sitrus ochilishi tutatqi va sandal daraxtiga o'tadigan yog'ochli-aromatik ifor — ertalabki uchrashuvdan kechki ziyofatgacha."],
    b: B("tall", "#2a3f6e", "#2f5596", "cube", BLACK, false) },
  { slug: "chanel-coco-mademoiselle-edp", brand: "chanel", name: "Coco Mademoiselle", conc: "EDP", gender: "women", segment: "designer", families: ["oriental", "floral"], col: ["bestseller", "gift"], sizes: [[50, 1950000], [100, 2790000]],
    top: ["Orange", "Mandarin", "Bergamot"], heart: ["Rose", "Jasmine", "Mimosa", "Ylang-ylang"], base: ["Patchouli", "Vetiver", "Vanilla", "White musk"], lon: 4, sil: 3, occ: ["day", "evening", "special"],
    d: ["Bright citrus meets a rose-and-jasmine heart, resting on a crisp patchouli base — modern, confident and effortlessly elegant.", "Яркие цитрусы, сердце из розы и жасмина и чёткая база пачули — современно, уверенно и элегантно.", "Yorqin sitruslar, atirgul va yasmin yuragi hamda pachuli asosi — zamonaviy, ishonchli va nafis."],
    b: B("square", "#f3d6b8", "#e7a77b", "cube", GOLD) },
  { slug: "chanel-n5-edp", brand: "chanel", name: "N°5", conc: "EDP", gender: "women", segment: "designer", families: ["floral"], col: ["exclusive", "gift"], sizes: [[35, 1450000], [50, 1890000], [100, 2690000]],
    top: ["Aldehydes", "Ylang-ylang", "Neroli", "Bergamot", "Lemon"], heart: ["Iris", "Jasmine", "Rose", "Lily of the valley"], base: ["Vetiver", "Sandalwood", "Vanilla", "Amber", "Patchouli"], lon: 4, sil: 3, occ: ["evening", "special"],
    d: ["The archetypal aldehydic floral: a sparkling abstract bouquet of jasmine, rose and iris over warm sandalwood and vanilla.", "Архетип альдегидного цветочного аромата: искрящийся букет жасмина, розы и ириса на тёплом сандале и ванили.", "Aldegidli gul iforining namunasi: yasmin, atirgul va zambaqning yorqin guldastasi iliq sandal va vanil ustida."],
    b: B("square", "#f6e8c8", "#e8c77e", "facet", "#e8e3d6", false) },
  { slug: "dior-sauvage-edp", brand: "dior", name: "Sauvage", conc: "EDP", gender: "men", segment: "designer", families: ["fresh", "spicy"], col: ["bestseller"], sizes: [[60, 1590000], [100, 2190000], [200, 3490000]],
    top: ["Calabrian bergamot"], heart: ["Sichuan pepper", "Lavender", "Star anise", "Nutmeg"], base: ["Ambroxan", "Vanilla"], lon: 4, sil: 4, occ: ["day", "evening", "office"],
    d: ["Juicy bergamot charged with spice and an ambery trail — a magnetic freshness that carries across a room.", "Сочный бергамот, специи и амбровый шлейф — магнетическая свежесть, которую замечают.", "Shirali bergamot, ziravorlar va amber izi — xonani to'ldiradigan jozibali tetiklik."],
    b: B("tall", "#3b4f72", "#4a6aa0", "facet", SILVER) },
  { slug: "dior-jadore-edp", brand: "dior", name: "J'adore", conc: "EDP", gender: "women", segment: "designer", families: ["floral", "sweet"], col: ["bestseller", "gift"], sizes: [[50, 1690000], [100, 2390000]],
    top: ["Pear", "Melon", "Magnolia", "Peach", "Mandarin", "Bergamot"], heart: ["Jasmine", "Lily of the valley", "Tuberose", "Freesia", "Rose", "Orchid"], base: ["Musk", "Vanilla", "Blackberry", "Cedar"], lon: 4, sil: 3, occ: ["day", "evening", "special"],
    d: ["A golden floral bouquet of jasmine and tuberose softened by ripe fruit — luminous, feminine and generous.", "Золотой букет жасмина и тубероз, смягчённый спелыми фруктами — сияющий и женственный.", "Pishgan mevalar bilan yumshatilgan yasmin va tuberoza oltin guldastasi — nurli va nafis."],
    b: B("flask", "#f5dca0", "#e9b949", "sphere", GOLD) },
  { slug: "tom-ford-oud-wood-edp", brand: "tom-ford", name: "Oud Wood", conc: "EDP", gender: "unisex", segment: "arabic", families: ["woody", "oriental"], col: ["exclusive", "bestseller"], sizes: [[30, 2190000], [50, 3190000], [100, 4890000]],
    top: ["Rosewood", "Cardamom", "Chinese pepper"], heart: ["Oud", "Sandalwood", "Vetiver"], base: ["Tonka bean", "Vanilla", "Amber"], lon: 4, sil: 3, occ: ["evening", "office", "special"],
    d: ["Smooth oud wrapped in sandalwood, cardamom and tonka — a refined, approachable take on a precious wood.", "Мягкий уд в обрамлении сандала, кардамона и бобов тонка — утончённое прочтение драгоценной древесины.", "Sandal, kardamon va tonka bilan o'ralgan mayin ud — qimmatbaho yog'ochning nafis talqini."],
    b: B("square", "#5a3a22", "#8a5524", "cube", BRONZE) },
  { slug: "tom-ford-black-orchid-edp", brand: "tom-ford", name: "Black Orchid", conc: "EDP", gender: "unisex", segment: "designer", families: ["oriental", "spicy"], col: ["exclusive"], sizes: [[50, 1990000], [100, 2890000]],
    top: ["Truffle", "Gardenia", "Blackcurrant", "Ylang-ylang", "Bergamot"], heart: ["Orchid", "Spices", "Fruity notes", "Lotus"], base: ["Patchouli", "Incense", "Vanilla", "Sandalwood", "Vetiver", "Dark chocolate"], lon: 5, sil: 4, occ: ["evening", "special"],
    d: ["Dark, opulent and velvety: black truffle and orchid over patchouli, incense and a touch of dark chocolate.", "Тёмный, роскошный, бархатный: чёрный трюфель и орхидея на пачули, ладане и тёмном шоколаде.", "Qorong'i, hashamatli va baxmal: qora truffel va orxideya pachuli, tutatqi va qora shokolad ustida."],
    b: B("octagon", "#2a1a24", "#5a1f3a", "sphere", GOLD) },
  { slug: "tom-ford-lost-cherry-edp", brand: "tom-ford", name: "Lost Cherry", conc: "EDP", gender: "unisex", segment: "niche", families: ["sweet", "oriental"], col: ["new"], sizes: [[30, 2390000], [50, 3390000], [100, 4990000]],
    top: ["Black cherry", "Cherry liqueur", "Bitter almond"], heart: ["Griotte syrup", "Turkish rose", "Jasmine sambac"], base: ["Peru balsam", "Roasted tonka bean", "Sandalwood", "Vetiver", "Cedar"], lon: 4, sil: 4, occ: ["evening", "special"],
    d: ["Glossy black cherry and almond liqueur over roasted tonka — a playful, addictive gourmand.", "Глянцевая чёрная вишня и миндальный ликёр на обжаренных бобах тонка — игривый, притягательный гурманский аромат.", "Yaltiroq qora gilos va bodom likyori qovurilgan tonka ustida — o'ynoqi va jozibali gurman ifor."],
    b: B("square", "#5a0f1c", "#7a0d22", "cube", "#c43a4e", false) },
  { slug: "creed-aventus-edp", brand: "creed", name: "Aventus", conc: "EDP", gender: "men", segment: "niche", families: ["woody", "fresh"], col: ["exclusive", "bestseller"], sizes: [[50, 3690000], [100, 5290000]],
    top: ["Pineapple", "Bergamot", "Blackcurrant", "Apple"], heart: ["Birch", "Patchouli", "Jasmine", "Rose"], base: ["Musk", "Oakmoss", "Ambergris", "Vanilla"], lon: 4, sil: 4, occ: ["day", "office", "special"],
    d: ["Smoky birch and ripe pineapple over oakmoss and musk — a confident fruity-woody signature.", "Дымная берёза и спелый ананас на дубовом мху и мускусе — уверенная фруктово-древесная подпись.", "Tutunli qayin va pishgan ananas eman moxi va mushk ustida — ishonchli mevali-yog'och imzo."],
    b: B("tall", "#cfd6dc", "#d9cf9a", "cylinder", SILVER) },
  { slug: "creed-silver-mountain-water-edp", brand: "creed", name: "Silver Mountain Water", conc: "EDP", gender: "unisex", segment: "niche", families: ["fresh"], col: ["new"], sizes: [[50, 3490000], [100, 4890000]],
    top: ["Bergamot", "Mandarin"], heart: ["Green tea", "Blackcurrant"], base: ["Musk", "Petitgrain", "Sandalwood", "Galbanum"], lon: 3, sil: 3, occ: ["day", "office"],
    d: ["Crisp citrus, green tea and blackcurrant evoke cold mountain air — clean, airy and serene.", "Цитрусы, зелёный чай и чёрная смородина — словно холодный горный воздух: чисто и безмятежно.", "Sitrus, yashil choy va qora smorodina tog' havosini eslatadi — toza va osoyishta."],
    b: B("tall", "#dfe9ef", "#a9cfe0", "cylinder", SILVER) },
  { slug: "xerjoff-naxos-edp", brand: "xerjoff", name: "Naxos", conc: "EDP", gender: "unisex", segment: "niche", families: ["sweet", "spicy"], col: ["exclusive"], sizes: [[100, 4290000]],
    top: ["Lavender", "Bergamot", "Lemon"], heart: ["Honey", "Cinnamon", "Cashmeran", "Jasmine sambac"], base: ["Tobacco leaf", "Tonka bean", "Vanilla"], lon: 5, sil: 4, occ: ["evening", "special"],
    d: ["Sicilian sunshine in a bottle: lavender and honey melting into warm tobacco and vanilla.", "Сицилийское солнце во флаконе: лаванда и мёд растворяются в тёплом табаке и ванили.", "Shishadagi Sitsiliya quyoshi: lavanda va asal iliq tamaki va vanilga eriydi."],
    b: B("pillar", "#e9c27a", "#d79b2c", "facet", GOLD) },
  { slug: "xerjoff-erba-pura-edp", brand: "xerjoff", name: "Erba Pura", conc: "EDP", gender: "unisex", segment: "niche", families: ["sweet", "fresh"], col: ["new", "bestseller"], sizes: [[50, 2690000], [100, 3790000]],
    top: ["Sicilian orange", "Calabrian bergamot", "Lemon"], heart: ["Fruity notes"], base: ["White musk", "Madagascar vanilla", "Amber"], lon: 5, sil: 5, occ: ["day", "evening"],
    d: ["A burst of Mediterranean citrus over a radiant cloud of fruit, musk and vanilla.", "Вспышка средиземноморских цитрусов над сияющим облаком фруктов, мускуса и ванили.", "Mevalar, mushk va vanilning nurli buluti ustida O'rta yer dengizi sitruslari."],
    b: B("pillar", "#f1e6b8", "#e2c25a", "facet", GOLD) },
  { slug: "byredo-gypsy-water-edp", brand: "byredo", name: "Gypsy Water", conc: "EDP", gender: "unisex", segment: "niche", families: ["woody", "fresh"], col: ["new"], sizes: [[50, 2390000], [100, 3490000]],
    top: ["Bergamot", "Lemon", "Pepper", "Juniper berries"], heart: ["Incense", "Pine needles", "Orris"], base: ["Amber", "Vanilla", "Sandalwood"], lon: 3, sil: 2, occ: ["day", "office"],
    d: ["Fresh earth, pine and incense softened by vanilla and sandalwood — a quiet, free-spirited woody scent.", "Свежая земля, хвоя и ладан, смягчённые ванилью и сандалом — тихий, свободный древесный аромат.", "Yangi tuproq, qarag'ay va tutatqi vanil va sandal bilan yumshatilgan — sokin va erkin ifor."],
    b: B("round", "#eef0ec", "#d9bf78", "cylinder", BLACK, false) },
  { slug: "byredo-mojave-ghost-edp", brand: "byredo", name: "Mojave Ghost", conc: "EDP", gender: "unisex", segment: "niche", families: ["floral", "woody"], col: ["exclusive"], sizes: [[50, 2390000], [100, 3490000]],
    top: ["Ambrette", "Sapodilla"], heart: ["Magnolia", "Violet", "Sandalwood"], base: ["Cedar", "Chantilly musk", "Amber"], lon: 3, sil: 2, occ: ["day", "office"],
    d: ["A soft, powdery woody floral — magnolia and violet drifting over musk like warm desert air.", "Мягкий пудровый древесно-цветочный аромат: магнолия и фиалка над мускусом, как тёплый воздух пустыни.", "Mayin pudrali gul-yog'och ifor: magnoliya va binafsha mushk ustida, iliq cho'l havosidek."],
    b: B("round", "#f3ecef", "#e9b9c4", "cylinder", BLACK, false) },
  { slug: "mfk-baccarat-rouge-540-edp", brand: "mfk", name: "Baccarat Rouge 540", conc: "EDP", gender: "unisex", segment: "niche", families: ["oriental", "sweet"], col: ["exclusive", "bestseller", "gift"], sizes: [[35, 2690000], [70, 4290000], [200, 8490000]],
    top: ["Saffron", "Jasmine"], heart: ["Amberwood", "Ambergris"], base: ["Fir resin", "Cedar"], lon: 5, sil: 5, occ: ["evening", "special", "day"],
    d: ["An airy, crystalline amber: saffron and jasmine over ambergris and cedar, leaving an unmistakable trail.", "Воздушная кристальная амбра: шафран и жасмин на амбре и кедре — узнаваемый шлейф.", "Havodor, billur amber: za'faron va yasmin ambergris va kedr ustida — unutilmas iz."],
    b: B("square", "#f2dcd8", "#c8323a", "facet", GOLD) },
  { slug: "mfk-aqua-universalis-edt", brand: "mfk", name: "Aqua Universalis", conc: "EDT", gender: "unisex", segment: "niche", families: ["fresh", "floral"], col: ["new"], sizes: [[35, 1690000], [70, 2590000]],
    top: ["Bergamot", "Sicilian lemon"], heart: ["Lily of the valley", "Sweet pea"], base: ["Light woods", "Musk"], lon: 2, sil: 2, occ: ["day", "office"],
    d: ["The scent of clean linen and citrus — bright, minimal and comforting at any hour.", "Аромат чистого белья и цитрусов — светлый, минималистичный, уютный в любое время.", "Toza choyshab va sitrus ifori — yorqin, minimalist va har doim qulay."],
    b: B("square", "#eef4f6", "#dfe3c8", "facet", SILVER) },
  { slug: "kilian-love-dont-be-shy-edp", brand: "kilian", name: "Love, Don't Be Shy", conc: "EDP", gender: "women", segment: "niche", families: ["sweet", "floral"], col: ["exclusive", "gift"], sizes: [[50, 4190000]],
    top: ["Neroli", "Pink pepper", "Bergamot", "Coriander"], heart: ["Orange blossom", "Jasmine", "Honeysuckle", "Iris", "Rose"], base: ["Marshmallow", "Vanilla", "Musk", "Labdanum"], lon: 4, sil: 4, occ: ["evening", "special"],
    d: ["Orange blossom wrapped in a cloud of marshmallow and vanilla — tender, sweet and quietly seductive.", "Флёрдоранж в облаке маршмеллоу и ванили — нежный, сладкий и соблазнительный.", "Marshmallow va vanil bulutiga o'ralgan apelsin guli — nozik, shirin va jozibali."],
    b: B("pillar", "#f4d0d4", "#f0b7c0", "cylinder", BLACK) },
  { slug: "kilian-angels-share-edp", brand: "kilian", name: "Angels' Share", conc: "EDP", gender: "unisex", segment: "niche", families: ["sweet", "spicy"], col: ["new", "bestseller"], sizes: [[50, 4190000]],
    top: ["Cognac"], heart: ["Cinnamon", "Tonka bean", "Oak"], base: ["Praline", "Vanilla", "Sandalwood"], lon: 4, sil: 4, occ: ["evening", "special"],
    d: ["Warm cognac, cinnamon and praline — the cosy glow of a winter evening by the fire.", "Тёплый коньяк, корица и пралине — уют зимнего вечера у камина.", "Iliq konyak, dolchin va pralin — kamin yonidagi qishki oqshom iliqligi."],
    b: B("pillar", "#b9772b", "#a35a17", "cylinder", GOLD) },
  { slug: "initio-oud-for-greatness-edp", brand: "initio", name: "Oud for Greatness", conc: "EDP", gender: "unisex", segment: "arabic", families: ["woody", "spicy"], col: ["exclusive"], sizes: [[90, 4690000]],
    top: ["Saffron", "Nutmeg", "Lavender"], heart: ["Agarwood (oud)"], base: ["Patchouli", "Musk"], lon: 5, sil: 5, occ: ["evening", "special"],
    d: ["A commanding oud lifted by saffron and nutmeg, settling into patchouli and musk.", "Властный уд с шафраном и мускатным орехом, переходящий в пачули и мускус.", "Za'faron va muskat yong'og'i bilan ko'tarilgan qudratli ud, pachuli va mushkka o'tadi."],
    b: B("octagon", "#3a2c1c", "#7a5520", "facet", GOLD) },
  { slug: "initio-side-effect-edp", brand: "initio", name: "Side Effect", conc: "EDP", gender: "men", segment: "niche", families: ["sweet", "spicy"], col: ["new"], sizes: [[90, 4590000]],
    top: ["Rum"], heart: ["Tobacco", "Cinnamon"], base: ["Vanilla"], lon: 5, sil: 4, occ: ["evening", "special"],
    d: ["Rum, tobacco and cinnamon fused with vanilla — dark, warm and intoxicating.", "Ром, табак и корица, слитые с ванилью — тёмный, тёплый, пьянящий.", "Rom, tamaki va dolchin vanil bilan uyg'unlashgan — qorong'i, iliq va mast qiluvchi."],
    b: B("octagon", "#4a2020", "#8a2c18", "facet", GOLD) },
  { slug: "mancera-cedrat-boise-edp", brand: "mancera", name: "Cedrat Boisé", conc: "EDP", gender: "unisex", segment: "niche", families: ["fresh", "woody"], col: ["bestseller"], sizes: [[120, 1890000]],
    top: ["Sicilian lemon", "Blackcurrant", "Bergamot", "Spicy notes"], heart: ["Fruity notes", "Patchouli", "Water jasmine"], base: ["Leather", "Sandalwood", "Vanilla", "Cedar", "Oakmoss", "White musk"], lon: 4, sil: 4, occ: ["day", "office"],
    d: ["Sparkling lemon and blackcurrant over leather and cedar — fresh, versatile and long-lasting.", "Искрящийся лимон и смородина на коже и кедре — свежо, универсально и стойко.", "Teri va kedr ustida yaltiroq limon va smorodina — tetik, universal va uzoq saqlanadi."],
    b: B("square", "#efe6c4", "#d8c26b", "cube", GOLD) },
  { slug: "mancera-roses-vanille-edp", brand: "mancera", name: "Roses Vanille", conc: "EDP", gender: "women", segment: "niche", families: ["floral", "sweet"], col: ["gift"], sizes: [[120, 1790000]],
    top: ["Lemon", "Rose water"], heart: ["Rose", "Sugar"], base: ["Vanilla", "White musk", "Cedar"], lon: 4, sil: 4, occ: ["day", "evening"],
    d: ["Fresh roses dusted with sugar and wrapped in creamy vanilla — romantic and radiant.", "Свежие розы, присыпанные сахаром, в сливочной ванили — романтично и сияюще.", "Shakar sepilgan va qaymoqli vanilga o'ralgan yangi atirgullar — romantik va nurli."],
    b: B("square", "#f6dde0", "#f0bfc6", "cube", GOLD) },
  { slug: "montale-intense-cafe-edp", brand: "montale", name: "Intense Café", conc: "EDP", gender: "unisex", segment: "arabic", families: ["oriental", "sweet"], col: ["bestseller"], sizes: [[100, 1690000]],
    top: ["Rose"], heart: ["Coffee"], base: ["Vanilla", "Amber", "White musk"], lon: 5, sil: 4, occ: ["evening", "special"],
    d: ["Roasted coffee laced with rose and vanilla on an ambery base — rich, enveloping and modern.", "Обжаренный кофе с розой и ванилью на амбровой базе — насыщенно и обволакивающе.", "Atirgul va vanil bilan qovurilgan qahva amber asosida — boy va o'rab oluvchi."],
    b: B("cylinder" as never, "#2a1c14", "#4a2e1c", "cylinder", GOLD) },
  { slug: "montale-black-aoud-edp", brand: "montale", name: "Black Aoud", conc: "EDP", gender: "men", segment: "arabic", families: ["woody", "oriental"], col: ["exclusive"], sizes: [[100, 1690000]],
    top: ["Mandarin"], heart: ["Rose", "Patchouli"], base: ["Oud", "Musk", "Labdanum"], lon: 5, sil: 5, occ: ["evening", "special"],
    d: ["Deep oud and dark rose with patchouli — an intense, smouldering Middle Eastern-inspired signature.", "Глубокий уд и тёмная роза с пачули — интенсивная, тлеющая подпись в восточном стиле.", "Chuqur ud va to'q atirgul pachuli bilan — sharqona ruhdagi kuchli imzo."],
    b: B("cylinder" as never, "#101010", "#1c1410", "cylinder", SILVER) },
  { slug: "roja-elysium-pour-homme-parfum", brand: "roja", name: "Elysium Pour Homme", conc: "Parfum", gender: "men", segment: "niche", families: ["fresh", "woody"], col: ["exclusive", "new"], sizes: [[50, 4290000], [100, 6290000]],
    top: ["Grapefruit", "Lemon", "Lime", "Bergamot", "Thyme", "Galbanum"], heart: ["Vetiver", "Juniper berries", "Apple", "Blackcurrant", "Lily of the valley"], base: ["Ambergris", "Leather", "Cedar", "Benzoin", "Vanilla"], lon: 4, sil: 4, occ: ["day", "office", "special"],
    d: ["Sparkling citrus and green vetiver over ambergris and leather — an effortlessly refined fresh scent.", "Искристые цитрусы и зелёный ветивер на амбре и коже — безупречно утончённая свежесть.", "Ambergris va teri ustida yaltiroq sitrus va yashil vetiver — nafis tetiklik."],
    b: B("tall", "#e6ecf0", "#b8d6c4", "facet", GOLD) },
];

// "cylinder" bottle shape is mapped to "round" for the bottle geometry.
for (const r of rows) if ((r.b.shape as string) === "cylinder") r.b.shape = "round";

const created = new Date("2026-11-01T09:00:00Z").getTime();

export const products: Product[] = rows.map((r, i) => {
  const brand = brands.find((b) => b.id === r.brand)!;
  return {
    id: r.slug,
    slug: r.slug,
    brandId: r.brand,
    name: r.name,
    concentration: r.conc,
    gender: r.gender,
    segment: r.segment,
    families: r.families,
    collections: r.col,
    variants: r.sizes.map(([ml, price], j) => ({ ml, price, stock: 3 + ((i * 7 + j * 5) % 14), sku: `${brand.slug.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, "0")}-${ml}` })),
    notes: { top: r.top, heart: r.heart, base: r.base },
    longevity: r.lon,
    sillage: r.sil,
    occasions: r.occ,
    description: { en: r.d[0], ru: r.d[1], uz: r.d[2] } as I18nText,
    images: [0, 1, 2].map((n) => `/products/${r.slug}-${n}.webp`),
    bottle: r.b,
    active: true,
    demoPrice: true,
    createdAt: new Date(created + i * 86400000).toISOString(),
  };
});

export const campaigns: Campaign[] = [
  { id: "welcome10", code: "WELCOME10", title: { en: "Welcome — 10% off your first order (demo campaign)", ru: "Добро пожаловать — 10% на первый заказ (демо-акция)", uz: "Xush kelibsiz — birinchi buyurtmaga 10% (demo aksiya)" }, type: "percent", value: 10, minSubtotal: 1000000, active: true, startsAt: null, endsAt: null },
];

/**
 * DEMO branches. Directory listings for the researched retailers disagree on
 * addresses, phones and hours (see docs/RESEARCH.md), so none of them are
 * reproduced here. Replace with the retailer's verified branches in the admin.
 */
export const stores: StoreBranch[] = [
  { id: "demo-1", name: "LUXÉ Boutique — Demo branch A", address: { en: "Demo address, Yunusabad district, Tashkent", ru: "Демо-адрес, Юнусабадский район, Ташкент", uz: "Demo manzil, Yunusobod tumani, Toshkent" }, city: "Tashkent", phone: "", hours: "10:00–22:00 (demo)", lat: 41.3653, lng: 69.2869, services: ["consultation", "giftwrap", "pickup"], isDemo: true },
  { id: "demo-2", name: "LUXÉ Boutique — Demo branch B", address: { en: "Demo address, Mirabad district, Tashkent", ru: "Демо-адрес, Мирабадский район, Ташкент", uz: "Demo manzil, Mirobod tumani, Toshkent" }, city: "Tashkent", phone: "", hours: "10:00–21:00 (demo)", lat: 41.2925, lng: 69.2797, services: ["consultation", "engraving", "pickup"], isDemo: true },
  { id: "demo-3", name: "LUXÉ Boutique — Demo branch C", address: { en: "Demo address, Samarkand", ru: "Демо-адрес, Самарканд", uz: "Demo manzil, Samarqand" }, city: "Samarkand", phone: "", hours: "10:00–21:00 (demo)", lat: 39.6542, lng: 66.9597, services: ["consultation", "pickup"], isDemo: true },
];
