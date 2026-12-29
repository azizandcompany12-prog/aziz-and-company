export interface ProductBackLabelInfo {
  ingredients: string;
  highlights?: Array<{ label: string; value: string }>;
  storage?: string;
  note?: string;
}

// Reusable label profiles for multi-size / duplicate SKUs
const AASHIRVAAD_ATTA: ProductBackLabelInfo = {
  ingredients: '100% Whole Wheat Flour (selected Madhya Pradesh wheat grains)',
  highlights: [
    { label: 'Energy', value: '~338–367 kcal / 100g' },
    { label: 'Protein', value: '~10.7–10.9 g' },
    { label: 'Dietary Fibre', value: '~10.4–10.5 g' },
    { label: 'Added Sugars', value: '0 g' },
  ],
  storage: 'Store in a cool, dry, airtight container away from moisture.',
};

const RAR_ATTA: ProductBackLabelInfo = {
  ingredients: '100% Whole Wheat Flour (chakki-style milled)',
  highlights: [
    { label: 'Energy', value: '~340 kcal / 100g' },
    { label: 'Protein', value: '~10–11 g' },
    { label: 'Dietary Fibre', value: '~10–11 g' },
    { label: 'Added Sugars', value: '0 g' },
  ],
  storage: 'Transfer to a clean, dry, airtight drum after opening.',
};

const SHALIMAR_MAIDA: ProductBackLabelInfo = {
  ingredients: '100% Refined Wheat Flour (Maida)',
  highlights: [
    { label: 'Energy', value: '~350–360 kcal / 100g' },
    { label: 'Carbohydrates', value: '~73–76 g' },
    { label: 'Protein', value: '~9–10 g' },
    { label: 'Total Fat', value: '~1 g' },
  ],
  storage: 'Keep tightly sealed in a cool, dry place away from insects and moisture.',
};

const WEIKFIELD_CORN_STARCH: ProductBackLabelInfo = {
  ingredients: '100% Maize Starch (Corn Starch) — vegetarian & gluten-free',
  highlights: [
    { label: 'Energy', value: '350 kcal / 100g' },
    { label: 'Carbohydrates', value: '87.2 g' },
    { label: 'Total Fat', value: '0 g' },
    { label: 'Added Sugars', value: '0 g' },
  ],
  storage: 'Keep tightly sealed in a cool, dry place.',
};

const WEIKFIELD_CUSTARD: ProductBackLabelInfo = {
  ingredients: 'Maize Starch (Cornflour), Iodised Salt, Nature-Identical & Artificial Flavouring, Permitted Food Colours (INS 102, 110, 122).',
  highlights: [
    { label: 'Energy', value: '358 kcal / 100g' },
    { label: 'Carbohydrates', value: '88.4 g' },
    { label: 'Protein', value: '1.0 g' },
    { label: 'Total Fat', value: '0 g' },
  ],
  storage: 'Keep sealed in an airtight jar away from moisture.',
};

const GOLD_DROP_OIL: ProductBackLabelInfo = {
  ingredients: 'Refined Sunflower Oil, Permitted Antioxidant (INS 319 / TBHQ), Enriched with Vitamin E.',
  highlights: [
    { label: 'Energy', value: '884 kcal / 100g' },
    { label: 'Total Fat', value: '100 g' },
    { label: 'MUFA / PUFA', value: '~19.5 g / ~49 g' },
    { label: 'Cholesterol', value: '0 mg' },
  ],
  storage: 'Store away from direct sunlight and heat. Keep cap or tin tightly closed.',
};

const HEALTHY_HEART_OIL: ProductBackLabelInfo = {
  ingredients: 'Refined Sunflower Oil, fortified with Vitamins A, D & E.',
  highlights: [
    { label: 'Energy', value: '900 kcal / 100g' },
    { label: 'PUFA', value: '50–70 g / 100g' },
    { label: 'MUFA', value: '20–40 g / 100g' },
    { label: 'Cholesterol', value: '0 mg' },
  ],
  storage: 'Store away from direct sunlight and heat.',
};

const DALDA_GHEE: ProductBackLabelInfo = {
  ingredients: 'Interesterified / Hydrogenated Vegetable Oils (Palm, Palmolein, Sesame Oil), Vitamin A & Vitamin D.',
  highlights: [
    { label: 'Energy', value: '900 kcal / 100g' },
    { label: 'Total Fat', value: '100 g' },
    { label: 'Vitamin A', value: '750 mcg' },
    { label: 'Vitamin D', value: '5 mcg' },
  ],
  storage: 'Store in a cool, dry place away from direct sunlight.',
};

const PARACHUTE_OIL: ProductBackLabelInfo = {
  ingredients: '100% Pure Coconut Oil (Cocos nucifera)',
  highlights: [
    { label: 'Energy', value: '900 kcal / 100g' },
    { label: 'Total Fat', value: '100 g' },
    { label: 'Trans Fat', value: '0 g' },
    { label: 'Sodium', value: '0 mg' },
  ],
  storage: 'Store in a cool, dry place. May solidify naturally in cool weather.',
};

const BADSHAH_CHICKEN: ProductBackLabelInfo = {
  ingredients:
    'Red Chilli, Garlic, Coriander, Black Pepper, Iodised Salt, Dry Ginger, Cumin, Stone Flower, Turmeric, Methi Leaf, Cassia, Ajwain, Clove, Sesame, Large Cardamom, Hing, Star Anise.',
  storage: 'Store in a cool, dry place in an airtight container after opening.',
};

const BADSHAH_MUTTON: ProductBackLabelInfo = {
  ingredients:
    'Red Chilli, Kashmiri Chilli, Coriander, Black Pepper, Black Cumin, Garlic, Onion, Iodised Salt, Turmeric, Kasuri Methi, Clove, Cassia, Cardamom, Big Cardamom, Cumin, Sesame, Mint.',
  storage: 'Store in a cool, dry place in an airtight container after opening.',
};

const BADSHAH_CHAAT: ProductBackLabelInfo = {
  ingredients:
    'Dry Mango (Amchoor), Black Salt, Cumin, Iodised Salt, Red Chilli, Coriander, Celery, Black Pepper, Ginger, Kachari, Citric Acid, Ajwain, Compounded Asafoetida.',
  storage: 'Keep tightly closed to prevent clumping from humidity.',
};

const SAFFOLA_PLAIN_OATS: ProductBackLabelInfo = {
  ingredients: '100% Rolled Wholegrain Oats',
  highlights: [
    { label: 'Energy', value: '~386 kcal / 100g' },
    { label: 'Protein', value: '12.6 g' },
    { label: 'Dietary Fibre', value: '10.4 g' },
    { label: 'Added Sugars', value: '0 g' },
  ],
  storage: 'Keep pack tightly sealed in a cool, dry place.',
};

const NUTELLA_INFO: ProductBackLabelInfo = {
  ingredients: 'Sugar, Palm Oil, Hazelnuts (13%), Skimmed Milk Powder (8.7%), Fat-Reduced Cocoa (7.4%), Emulsifier (Soya Lecithin), Vanillin.',
  highlights: [
    { label: 'Energy', value: '539 kcal / 100g' },
    { label: 'Total Fat', value: '30.9 g' },
    { label: 'Carbohydrates', value: '57.5 g' },
    { label: 'Protein', value: '6.3 g' },
  ],
  storage: 'Store at room temperature (do not refrigerate) for smooth spreading.',
};

const MILKMAID_INFO: ProductBackLabelInfo = {
  ingredients: 'Milk Solids and Sugar (Sweetened Condensed Partly Skimmed Milk).',
  highlights: [
    { label: 'Energy', value: '302–303 kcal / 100g' },
    { label: 'Protein', value: '8.5 g' },
    { label: 'Carbohydrates', value: '58.4 g' },
    { label: 'Total Fat', value: '3.9 g' },
  ],
  storage: 'Keep sealed in a cool, dry place. Refrigerate after opening and use promptly.',
};

const SWAGAT_GG_PASTE: ProductBackLabelInfo = {
  ingredients: 'Fresh Ginger, Fresh Garlic, Iodised Salt, Acidity Regulator (INS 260), Stabiliser (INS 415), Permitted Preservative (INS 211).',
  highlights: [
    { label: 'Energy', value: '~66–94 kcal / 100g' },
    { label: 'Protein', value: '~2–6 g' },
    { label: 'Total Fat', value: '0–2 g' },
    { label: 'Cholesterol', value: '0 mg' },
  ],
  storage: 'Refrigerate after opening and use a clean, dry spoon.',
};

const ADRAK_LAHSUN_PASTE: ProductBackLabelInfo = {
  ingredients: 'Fresh Ginger, Fresh Garlic, Water, Iodised Salt, Acidity Regulator (Citric / Acetic Acid) & permitted stabilisers.',
  highlights: [
    { label: 'Energy', value: '~70–95 kcal / 100g' },
    { label: 'Total Fat', value: '< 1 g' },
    { label: 'Cholesterol', value: '0 mg' },
    { label: 'Use', value: 'Curries & marinades' },
  ],
  storage: 'Keep refrigerated after opening. Always scoop with a dry spoon.',
};

const ALMOND_INFO: ProductBackLabelInfo = {
  ingredients: '100% Whole Natural Almond Kernels (Badam Giri)',
  highlights: [
    { label: 'Energy', value: '~579 kcal / 100g' },
    { label: 'Protein', value: '~21 g' },
    { label: 'Dietary Fibre', value: '~12.5 g' },
    { label: 'Added Sugars', value: '0 g' },
  ],
  storage: 'Store airtight in a cool, dry place; refrigerate in warm weather for crunch.',
};

const PISTA_INFO: ProductBackLabelInfo = {
  ingredients: '100% Pistachio Kernels (natural green, unbleached)',
  highlights: [
    { label: 'Energy', value: '~560 kcal / 100g' },
    { label: 'Protein', value: '~20 g' },
    { label: 'Dietary Fibre', value: '~10 g' },
    { label: 'Cholesterol', value: '0 mg' },
  ],
  storage: 'Keep tightly sealed in a cool, dry place away from direct light.',
};

const CASHEW_INFO: ProductBackLabelInfo = {
  ingredients: '100% Whole/Split Cashew Nuts (Kaju)',
  highlights: [
    { label: 'Energy', value: '~553 kcal / 100g' },
    { label: 'Protein', value: '~18 g' },
    { label: 'Healthy Fats', value: '~44 g' },
    { label: 'Cholesterol', value: '0 mg' },
  ],
  storage: 'Store in an airtight container in a cool, dry place.',
};

const BASMATI_INFO: ProductBackLabelInfo = {
  ingredients: '100% Aged Long-Grain Basmati Rice (sorted & cleaned)',
  highlights: [
    { label: 'Energy', value: '~350 kcal / 100g' },
    { label: 'Carbohydrates', value: '~78 g' },
    { label: 'Protein', value: '~7–8 g' },
    { label: 'Total Fat', value: '< 1 g' },
  ],
  storage: 'Keep dry in a sealed bag or rice bin away from moisture.',
};

const APRICOT_INFO: ProductBackLabelInfo = {
  ingredients: '100% Dried Apricots (Khubani / Qurbani)',
  highlights: [
    { label: 'Energy', value: '~241 kcal / 100g' },
    { label: 'Carbohydrates', value: '~63 g' },
    { label: 'Dietary Fibre', value: '~7 g' },
    { label: 'Total Fat', value: '< 1 g' },
  ],
  storage: 'Store in a cool, dry airtight container. Soak overnight for Khubani ka Meetha.',
};

const SAFFRON_INFO: ProductBackLabelInfo = {
  ingredients: '100% Pure Saffron Strands (Crocus sativus stigmas / Zaffran)',
  highlights: [
    { label: 'Form', value: 'Whole dried strands' },
    { label: 'Grade', value: 'Culinary / sweet grade' },
    { label: 'Added Colour', value: 'None' },
    { label: 'Use', value: 'Biryani, kheer, milk' },
  ],
  storage: 'Keep tightly sealed away from light, heat, and moisture to lock aroma.',
};

const BLACK_TEA_INFO: ProductBackLabelInfo = {
  ingredients: '100% Black Tea Leaves / CTC Dust & Leaf Blend',
  highlights: [
    { label: 'Brewed Energy', value: '0 kcal (plain)' },
    { label: 'Fat', value: '0 g' },
    { label: 'Added Sugar', value: '0 g' },
    { label: 'Type', value: 'Daily chai blend' },
  ],
  storage: 'Store in an airtight tin away from strong spices and moisture.',
};

const JAWARI_INFO: ProductBackLabelInfo = {
  ingredients: '100% Whole Sorghum Grain (Jawari / Jowar)',
  highlights: [
    { label: 'Energy', value: '~329–349 kcal / 100g' },
    { label: 'Dietary Fibre', value: '~6.7–10 g' },
    { label: 'Protein', value: '~10 g' },
    { label: 'Gluten', value: 'Naturally gluten-free' },
  ],
  storage: 'Store dry in a sealed grain container.',
};

const RAWA_INFO: ProductBackLabelInfo = {
  ingredients: '100% Granulated Wheat Semolina (Sooji / Rawa)',
  highlights: [
    { label: 'Energy', value: '~348–360 kcal / 100g' },
    { label: 'Protein', value: '~10–12 g' },
    { label: 'Carbohydrates', value: '~72–75 g' },
    { label: 'Total Fat', value: '~1 g' },
  ],
  storage: 'Lightly dry-roast before long storage and keep airtight.',
};

const PASTA_INFO: ProductBackLabelInfo = {
  ingredients: 'Hard Wheat Semolina / Refined Wheat Flour (vegetarian pasta)',
  highlights: [
    { label: 'Energy', value: '~350–365 kcal / 100g' },
    { label: 'Carbohydrates', value: '~72–75 g' },
    { label: 'Protein', value: '~11–12 g' },
    { label: 'Total Fat', value: '~1.5 g' },
  ],
  storage: 'Keep dry in a sealed pack or jar away from humidity.',
};

const CHILLI_SAUCE_INFO: ProductBackLabelInfo = {
  ingredients: 'Water, Chilli Paste, Iodised Salt, Sugar, Thickener (INS 1422), Garlic, Acidity Regulators (INS 296, 260), Stabiliser (INS 415), Spices, Preservative (INS 211).',
  highlights: [
    { label: 'Energy', value: '~35–40 kcal / 100g' },
    { label: 'Carbohydrates', value: '~8–10 g' },
    { label: 'Total Fat', value: '0–0.2 g' },
    { label: 'Sodium', value: '~1,650–1,800 mg' },
  ],
  storage: 'Refrigerate after opening and shake well before use.',
};

const VINEGAR_INFO: ProductBackLabelInfo = {
  ingredients: 'Water, Acetic Acid (food-grade synthetic/brewed vinegar solution, ~4–5% acidity).',
  highlights: [
    { label: 'Energy', value: '~18 kcal / 100ml' },
    { label: 'Fat', value: '0 g' },
    { label: 'Sugar', value: '0 g' },
    { label: 'Use', value: 'Marinades & Chinese' },
  ],
  storage: 'Keep bottle tightly capped away from direct sunlight.',
};

const FOOD_COLOR_DRY_INFO: ProductBackLabelInfo = {
  ingredients: 'Permitted Synthetic Food Colour Blend & Edible Salt / Dextrose carrier (food-grade culinary use).',
  highlights: [
    { label: 'Form', value: 'Dry powder' },
    { label: 'Type', value: 'Food-grade colour' },
    { label: 'Dosage', value: 'Use pinch as needed' },
    { label: 'Use', value: 'Biryani & sweets' },
  ],
  storage: 'Keep tightly sealed away from moisture to prevent clumping.',
};

const FRYUMS_INFO: ProductBackLabelInfo = {
  ingredients: 'Cereal/Potato Starch, Refined Wheat Flour, Edible Salt, Permitted Food Colours (ready-to-fry snacks).',
  highlights: [
    { label: 'Form', value: 'Unfried dry pellets' },
    { label: 'Prep', value: 'Deep-fry until crisp' },
    { label: 'Diet', value: 'Vegetarian' },
  ],
  storage: 'Store dry in an airtight container away from moisture.',
};

const BACK_LABEL_INFO: Record<string, ProductBackLabelInfo> = {
  // 1. DRY FRUITS
  'kaju-1kg': CASHEW_INFO,
  'badam-1kg': ALMOND_INFO,
  'pista-1kg': PISTA_INFO,
  'khajoor-1kg': {
    ingredients: '100% Natural Soft Dates (Khajoor) — no added sugar or preservatives.',
    highlights: [
      { label: 'Energy', value: '~277 kcal / 100g' },
      { label: 'Carbohydrates', value: '~75 g' },
      { label: 'Dietary Fibre', value: '~7 g' },
      { label: 'Total Fat', value: '< 0.5 g' },
    ],
    storage: 'Keep sealed in a cool, dry place or refrigerate for lasting softness.',
  },
  'kishmish-1kg': {
    ingredients: '100% Sun-Dried Golden Raisins (seedless grapes)',
    highlights: [
      { label: 'Energy', value: '~299 kcal / 100g' },
      { label: 'Carbohydrates', value: '~79 g' },
      { label: 'Dietary Fibre', value: '~3.7 g' },
      { label: 'Total Fat', value: '0.5 g' },
    ],
    storage: 'Store airtight in a cool, dry place away from direct sunlight.',
  },
  'akhroot-250g': {
    ingredients: '100% Raw Walnut Kernels (Akhroot Giri)',
    highlights: [
      { label: 'Energy', value: '~654 kcal / 100g' },
      { label: 'Protein', value: '~15 g' },
      { label: 'Dietary Fibre', value: '~6.7 g' },
      { label: 'Omega-3 ALA', value: 'Rich natural source' },
    ],
    storage: 'Store airtight in a cool place or refrigerate to preserve natural oils.',
  },
  'anjeer-premium-1kg': {
    ingredients: '100% Whole Dried Figs (Premium Grade Anjeer)',
    highlights: [
      { label: 'Energy', value: '~249 kcal / 100g' },
      { label: 'Dietary Fibre', value: '~9.8 g' },
      { label: 'Calcium', value: 'Good natural source' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Keep tightly sealed in a cool, dry container.',
  },
  'anjeer-regular-1kg': {
    ingredients: '100% Whole Dried Figs (Regular Grade Anjeer)',
    highlights: [
      { label: 'Energy', value: '~249 kcal / 100g' },
      { label: 'Dietary Fibre', value: '~9.8 g' },
      { label: 'Total Fat', value: '< 1 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Keep tightly sealed in a cool, dry container.',
  },
  'phool-makhana-250g': {
    ingredients: '100% Popped Lotus Seeds (Phool Makhana / Fox Nuts)',
    highlights: [
      { label: 'Energy', value: '~347 kcal / 100g' },
      { label: 'Protein', value: '~9.7 g' },
      { label: 'Dietary Fibre', value: '~14 g' },
      { label: 'Total Fat', value: '< 0.5 g' },
    ],
    storage: 'Store completely airtight to keep fox nuts light and crunchy.',
  },
  'gond-250g': {
    ingredients: '100% Natural Edible Gum Crystals (Gond / Goan)',
    highlights: [
      { label: 'Form', value: 'Raw gum crystals' },
      { label: 'Diet', value: 'Vegetarian' },
      { label: 'Use', value: 'Laddoo, panjiri & drinks' },
    ],
    storage: 'Keep strictly dry in a sealed jar away from humidity.',
  },
  'black-kishmish-pack': {
    ingredients: '100% Dried Black Raisins (Kali Kishmish)',
    highlights: [
      { label: 'Energy', value: '~299 kcal / 100g' },
      { label: 'Carbohydrates', value: '~79 g' },
      { label: 'Dietary Fibre', value: '~3.7 g' },
      { label: 'Iron', value: 'Good natural source' },
    ],
    storage: 'Keep tightly sealed in a cool, dry place.',
  },
  'munakka-pack': {
    ingredients: '100% Seeded Dried Grapes (Munakka)',
    highlights: [
      { label: 'Energy', value: '~299 kcal / 100g' },
      { label: 'Carbohydrates', value: '~79 g' },
      { label: 'Dietary Fibre', value: '~3.7 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Store in an airtight container in a cool, dry place.',
  },
  'pista-salted-pack': {
    ingredients: 'Roasted In-Shell Pistachios, Edible Common Salt.',
    highlights: [
      { label: 'Energy', value: '~562 kcal / 100g' },
      { label: 'Protein', value: '~20 g' },
      { label: 'Dietary Fibre', value: '~10 g' },
      { label: 'Style', value: 'Lightly salted roasted' },
    ],
    storage: 'Reseal tightly after opening to retain crispness.',
  },
  'mamra-badam-250g': {
    ingredients: '100% Whole Mamra Almond Kernels (high natural oil variety)',
    highlights: [
      { label: 'Energy', value: '~600 kcal / 100g' },
      { label: 'Protein', value: '~21 g' },
      { label: 'Healthy Fats', value: 'Naturally rich' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Store airtight in a cool, dry place or refrigerate.',
  },
  'qurbani-1kg': APRICOT_INFO,
  'zaffran-minar': SAFFRON_INFO,
  'zaffran-india-gate': SAFFRON_INFO,
  'waraq-15pc': {
    ingredients: 'Food-grade Edible Silver Leaf Sheets (Chandi Waraq, interleaved in tissue paper).',
    highlights: [
      { label: 'Pack', value: '15 delicate sheets' },
      { label: 'Diet', value: 'Vegetarian culinary garnish' },
      { label: 'Use', value: 'Sweets, kheer, dates' },
    ],
    storage: 'Keep book flat and dry; avoid touching sheets with wet fingers.',
  },

  // 2. PULSES, DALS, SEEDS & STAPLES
  'masoor-dal-1kg': {
    ingredients: '100% Split Red Lentils (Masoor Dal), cleaned & unpolished.',
    highlights: [
      { label: 'Energy', value: '~343 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~10 g' },
      { label: 'Total Fat', value: '~1 g' },
    ],
    storage: 'Store in a dry, airtight container. Rinse well before cooking.',
  },
  'chana-dal-1kg': {
    ingredients: '100% Split Bengal Gram (Chana Dal).',
    highlights: [
      { label: 'Energy', value: '~364 kcal / 100g' },
      { label: 'Protein', value: '~22 g' },
      { label: 'Dietary Fibre', value: '~12 g' },
      { label: 'Total Fat', value: '~5 g' },
    ],
    storage: 'Store in a dry, airtight container away from moisture.',
  },
  'moong-dal-1kg': {
    ingredients: '100% Yellow Split Mung Beans (Moong Dal).',
    highlights: [
      { label: 'Energy', value: '~348 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~8 g' },
      { label: 'Total Fat', value: '~1.2 g' },
    ],
    storage: 'Store in a dry, airtight container away from moisture.',
  },
  'mash-dal-1kg': {
    ingredients: '100% Split White Urad Dal (Mash Dal).',
    highlights: [
      { label: 'Energy', value: '~341 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~11 g' },
      { label: 'Total Fat', value: '~1.5 g' },
    ],
    storage: 'Store in a dry, airtight container away from moisture.',
  },
  'tuwar-dal-1kg': {
    ingredients: '100% Split Pigeon Peas (Tuwar / Toor Dal).',
    highlights: [
      { label: 'Energy', value: '~343 kcal / 100g' },
      { label: 'Protein', value: '~22 g' },
      { label: 'Dietary Fibre', value: '~15 g' },
      { label: 'Total Fat', value: '~1.5 g' },
    ],
    storage: 'Store in a dry, airtight container away from moisture.',
  },
  'gindu-mash-1kg': {
    ingredients: '100% Whole Black Gram (Gindu Mash / Sabut Urad).',
    highlights: [
      { label: 'Energy', value: '~341 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~18 g' },
      { label: 'Total Fat', value: '~1.6 g' },
    ],
    storage: 'Store in a cool, dry airtight jar. Soak before slow cooking.',
  },
  'kacha-chana-1kg': {
    ingredients: '100% Whole Brown Chickpeas (Desi Kala Chana).',
    highlights: [
      { label: 'Energy', value: '~360 kcal / 100g' },
      { label: 'Protein', value: '~19 g' },
      { label: 'Dietary Fibre', value: '~17 g' },
      { label: 'Total Fat', value: '~5 g' },
    ],
    storage: 'Store in a dry, airtight container away from humidity.',
  },
  'phula-chana-dal-1kg': {
    ingredients: '100% Roasted Split Bengal Gram (Phula Chana / Chutney Dal).',
    highlights: [
      { label: 'Energy', value: '~369 kcal / 100g' },
      { label: 'Protein', value: '~22 g' },
      { label: 'Dietary Fibre', value: '~12 g' },
      { label: 'Style', value: 'Ready to eat / grind' },
    ],
    storage: 'Keep strictly airtight to preserve crispness.',
  },
  'kabuli-chana-1kg': {
    ingredients: '100% Whole White Chickpeas (Kabuli Chana).',
    highlights: [
      { label: 'Energy', value: '~364 kcal / 100g' },
      { label: 'Protein', value: '~19 g' },
      { label: 'Dietary Fibre', value: '~17 g' },
      { label: 'Total Fat', value: '~6 g' },
    ],
    storage: 'Store in a cool, dry airtight container. Soak overnight before boiling.',
  },
  'rajma-1kg': {
    ingredients: '100% Whole Red Kidney Beans (Rajma).',
    highlights: [
      { label: 'Energy', value: '~333 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~15 g' },
      { label: 'Total Fat', value: '~1 g' },
    ],
    storage: 'Store in a cool, dry airtight container. Soak thoroughly before cooking.',
  },
  'hari-moong-1kg': {
    ingredients: '100% Whole Green Gram (Hari Sabut Moong).',
    highlights: [
      { label: 'Energy', value: '~347 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~16 g' },
      { label: 'Total Fat', value: '~1.2 g' },
    ],
    storage: 'Store dry in an airtight container. Suitable for curries & sprouting.',
  },
  'batana-1kg': {
    ingredients: '100% Dried Whole Peas (Batana / Matar).',
    highlights: [
      { label: 'Energy', value: '~341 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~25 g' },
      { label: 'Total Fat', value: '~1.2 g' },
    ],
    storage: 'Store in a dry, airtight container. Soak overnight before boiling.',
  },
  'lobha-white-1kg': {
    ingredients: '100% Whole White Black-Eyed Peas (Safed Lobia).',
    highlights: [
      { label: 'Energy', value: '~336 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~11 g' },
      { label: 'Total Fat', value: '~1.3 g' },
    ],
    storage: 'Store in a dry, airtight container away from moisture.',
  },
  'lal-lobha-1kg': {
    ingredients: '100% Whole Red Cowpeas (Lal Lobia).',
    highlights: [
      { label: 'Energy', value: '~336 kcal / 100g' },
      { label: 'Protein', value: '~24 g' },
      { label: 'Dietary Fibre', value: '~11 g' },
      { label: 'Total Fat', value: '~1.3 g' },
    ],
    storage: 'Store in a dry, airtight container away from moisture.',
  },
  'til-1kg': {
    ingredients: '100% Whole White Sesame Seeds (Til), cleaned.',
    highlights: [
      { label: 'Energy', value: '~573 kcal / 100g' },
      { label: 'Protein', value: '~18 g' },
      { label: 'Healthy Fats', value: '~50 g' },
      { label: 'Calcium', value: 'Rich natural source' },
    ],
    storage: 'Store airtight in a cool, dry place to keep seeds fresh.',
  },
  'phali-1kg': {
    ingredients: '100% Raw Shelled Peanuts / Groundnuts (Phali).',
    highlights: [
      { label: 'Energy', value: '~567 kcal / 100g' },
      { label: 'Protein', value: '~26 g' },
      { label: 'Healthy Fats', value: '~49 g' },
      { label: 'Dietary Fibre', value: '~8.5 g' },
    ],
    storage: 'Store in a cool, dry airtight container.',
  },
  'khopra-1kg': {
    ingredients: '100% Sun-Dried Coconut Halves (Sukha Khopra / Copra).',
    highlights: [
      { label: 'Energy', value: '~660 kcal / 100g' },
      { label: 'Total Fat', value: '~65 g' },
      { label: 'Dietary Fibre', value: '~16 g' },
      { label: 'Protein', value: '~6.9 g' },
    ],
    storage: 'Keep dry and cool; grate or roast before using in korma/chutney.',
  },
  'khopra-powder-1kg': {
    ingredients: '100% Finely Grated Desiccated Coconut (Khopra Powder).',
    highlights: [
      { label: 'Energy', value: '~660 kcal / 100g' },
      { label: 'Total Fat', value: '~65 g' },
      { label: 'Dietary Fibre', value: '~16 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Keep tightly sealed in a cool, dry place or refrigerate.',
  },
  'khash-kas-1kg': {
    ingredients: '100% Whole White Poppy Seeds (Khash Kas).',
    highlights: [
      { label: 'Energy', value: '~525 kcal / 100g' },
      { label: 'Protein', value: '~18 g' },
      { label: 'Healthy Fats', value: '~42 g' },
      { label: 'Dietary Fibre', value: '~19 g' },
    ],
    storage: 'Keep airtight away from heat and sunlight to preserve aroma.',
  },
  'alsi-1kg': {
    ingredients: '100% Whole Flax Seeds (Alsi).',
    highlights: [
      { label: 'Energy', value: '~534 kcal / 100g' },
      { label: 'Protein', value: '~18 g' },
      { label: 'Dietary Fibre', value: '~27 g' },
      { label: 'Omega-3 ALA', value: 'Rich plant source' },
    ],
    storage: 'Store airtight in a cool, dark place; grind fresh as needed.',
  },
  'sabudana-1kg': {
    ingredients: '100% Tapioca Sago Pearls (Sabudana).',
    highlights: [
      { label: 'Energy', value: '~358 kcal / 100g' },
      { label: 'Carbohydrates', value: '~89 g' },
      { label: 'Total Fat', value: '0 g' },
      { label: 'Gluten', value: 'Naturally gluten-free' },
    ],
    storage: 'Keep dry in an airtight container. Soak before cooking.',
  },
  'sugar-1kg': {
    ingredients: '100% Refined White Cane Sugar (Sucrose crystals).',
    highlights: [
      { label: 'Energy', value: '~398 kcal / 100g' },
      { label: 'Carbohydrates', value: '99.8 g' },
      { label: 'Total Fat', value: '0 g' },
      { label: 'Protein', value: '0 g' },
    ],
    storage: 'Store tightly closed in a cool, dry jar away from moisture.',
  },
  'diamond-misri-100g': {
    ingredients: '100% Crystallised Rock Sugar (Diamond Misri).',
    highlights: [
      { label: 'Energy', value: '~398 kcal / 100g' },
      { label: 'Form', value: 'Uniform sugar crystals' },
      { label: 'Total Fat', value: '0 g' },
      { label: 'Use', value: 'Mukhwas, sweets, tea' },
    ],
    storage: 'Keep sealed in a dry container away from humidity.',
  },
  'salt-mota-1kg': {
    ingredients: 'Edible Common Crystal Salt (Sea Salt / Mota Namak).',
    highlights: [
      { label: 'Energy', value: '0 kcal / 100g' },
      { label: 'Sodium', value: '~38–39 g' },
      { label: 'Form', value: 'Coarse crystals' },
      { label: 'Fat / Sugar', value: '0 g' },
    ],
    storage: 'Store in a cool, dry, airtight container.',
  },
  'aashirvaad-salt-1kg': {
    ingredients: 'Edible Common Salt, Anticaking Agents (INS 551, INS 536), Potassium Iodate.',
    highlights: [
      { label: 'Energy', value: '0 kcal / 100g' },
      { label: 'Sodium', value: '~39.1–39.7 g' },
      { label: 'Iodine', value: '≥ 30 ppm (at packing)' },
      { label: 'Fat / Sugar', value: '0 g' },
    ],
    storage: 'Store in a cool, dry airtight jar after opening.',
  },
  'tata-salt-1kg': {
    ingredients: 'Edible Common Salt, Potassium Iodate (source of Iodine).',
    highlights: [
      { label: 'Energy', value: '0 kcal / 100g' },
      { label: 'Sodium', value: '~38.7 g / 100g' },
      { label: 'Iodine', value: '≥ 15 ppm (at packing)' },
      { label: 'Fat / Sugar', value: '0 g' },
    ],
    storage: 'Store in a cool, dry place. Transfer to an airtight jar after opening.',
  },
  'pink-salt-1kg': {
    ingredients: '100% Natural Himalayan Rock Salt (Sendha Namak / Pink Salt).',
    highlights: [
      { label: 'Energy', value: '0 kcal / 100g' },
      { label: 'Sodium', value: '~37–38 g' },
      { label: 'Trace Minerals', value: 'Naturally occurring' },
      { label: 'Fat / Sugar', value: '0 g' },
    ],
    storage: 'Keep tightly sealed in a cool, dry jar to avoid caking.',
  },

  // 3. ATTA, FLOUR, RAWA, MILLETS & RETAIL RICE
  'ghew-sharbati-1kg': {
    ingredients: '100% Whole Sharbati Wheat Grains (cleaned).',
    highlights: [
      { label: 'Energy', value: '~340 kcal / 100g' },
      { label: 'Protein', value: '~11–12 g' },
      { label: 'Dietary Fibre', value: '~10–12 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Store in a cool, dry, airtight steel or food-grade drum.',
  },
  'bombay-atta-1kg': {
    ingredients: '100% Milled Whole Wheat Flour (Bombay Atta).',
    highlights: [
      { label: 'Energy', value: '~340 kcal / 100g' },
      { label: 'Protein', value: '~10–11 g' },
      { label: 'Dietary Fibre', value: '~10 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Transfer to an airtight container away from moisture.',
  },
  'loose-atta-rar-1kg': RAR_ATTA,
  'aashirvaad-atta-5kg': AASHIRVAAD_ATTA,
  'aashirvaad-atta-10kg': AASHIRVAAD_ATTA,
  'rar-atta-5kg': RAR_ATTA,
  'rar-atta-10kg': RAR_ATTA,
  'maida-shalimar-1kg': SHALIMAR_MAIDA,
  'besan-no1-1kg': {
    ingredients: '100% Ground Bengal Gram Flour (Chana Besan).',
    highlights: [
      { label: 'Energy', value: '~387 kcal / 100g' },
      { label: 'Protein', value: '~22 g' },
      { label: 'Dietary Fibre', value: '~10 g' },
      { label: 'Gluten', value: 'Naturally gluten-free' },
    ],
    storage: 'Keep tightly sealed in a cool, dry place.',
  },
  'rawa-upma-1kg': RAWA_INFO,
  'idli-rawa-1kg': {
    ingredients: '100% Coarse Rice Rawa (Parboiled Rice Semolina).',
    highlights: [
      { label: 'Energy', value: '~350 kcal / 100g' },
      { label: 'Carbohydrates', value: '~78 g' },
      { label: 'Total Fat', value: '< 1 g' },
      { label: 'Gluten', value: 'Naturally gluten-free' },
    ],
    storage: 'Store dry in a sealed jar away from humidity.',
  },
  'haleem-rawa-1kg': {
    ingredients: '100% Cracked Wheat (Dalia / Haleem Rawa — mota, medium, or barik grade).',
    highlights: [
      { label: 'Energy', value: '~342 kcal / 100g' },
      { label: 'Protein', value: '~11 g' },
      { label: 'Dietary Fibre', value: '~10–12 g' },
      { label: 'Total Fat', value: '~1.5 g' },
    ],
    storage: 'Store in a dry, airtight container away from moisture.',
  },
  'jawari-no1-1kg': JAWARI_INFO,
  'jawari-no2-1kg': JAWARI_INFO,
  'yellow-jawari-1kg': JAWARI_INFO,
  'jawari-atta-no1-1kg': {
    ingredients: '100% Stone-Ground Sorghum Flour (Jawari / Jowar Atta).',
    highlights: [
      { label: 'Energy', value: '~349 kcal / 100g' },
      { label: 'Protein', value: '~10 g' },
      { label: 'Dietary Fibre', value: '~9–10 g' },
      { label: 'Gluten', value: 'Naturally gluten-free' },
    ],
    storage: 'Keep tightly sealed and use fresh for soft bhakri/roti.',
  },
  'bajra-1kg': {
    ingredients: '100% Whole Pearl Millet Grains (Bajra).',
    highlights: [
      { label: 'Energy', value: '~361 kcal / 100g' },
      { label: 'Protein', value: '~11.6 g' },
      { label: 'Dietary Fibre', value: '~8.5 g' },
      { label: 'Gluten', value: 'Naturally gluten-free' },
    ],
    storage: 'Store in a cool, dry airtight container.',
  },
  'raghi-1kg': {
    ingredients: '100% Whole Finger Millet Grains (Ragi / Nachni).',
    highlights: [
      { label: 'Energy', value: '~328 kcal / 100g' },
      { label: 'Dietary Fibre', value: '~11 g' },
      { label: 'Calcium', value: 'Very rich natural source' },
      { label: 'Gluten', value: 'Naturally gluten-free' },
    ],
    storage: 'Store in a cool, dry airtight container.',
  },
  'barli-1kg': {
    ingredients: '100% Pearled Barley (Barli).',
    highlights: [
      { label: 'Energy', value: '~352 kcal / 100g' },
      { label: 'Dietary Fibre', value: '~15 g' },
      { label: 'Protein', value: '~10 g' },
      { label: 'Total Fat', value: '~1.2 g' },
    ],
    storage: 'Keep dry in a sealed jar away from humidity.',
  },
  'jaw-1kg': {
    ingredients: '100% Whole Barley Grains (Sabut Jaw).',
    highlights: [
      { label: 'Energy', value: '~354 kcal / 100g' },
      { label: 'Dietary Fibre', value: '~17 g' },
      { label: 'Protein', value: '~12 g' },
      { label: 'Total Fat', value: '~2.3 g' },
    ],
    storage: 'Store dry in a sealed container. Ideal for porridge & soups.',
  },
  'popcorn-1kg': {
    ingredients: '100% Whole Dried Popcorn Maize Kernels.',
    highlights: [
      { label: 'Energy', value: '~382 kcal / 100g' },
      { label: 'Dietary Fibre', value: '~14.5 g' },
      { label: 'Protein', value: '~12 g' },
      { label: 'Wholegrain', value: '100%' },
    ],
    storage: 'Store airtight so kernels retain moisture needed to pop evenly.',
  },
  'corn-flour-wf-100g': WEIKFIELD_CORN_STARCH,
  'custard-wf-100g': WEIKFIELD_CUSTARD,
  'basmati-no1-1kg': BASMATI_INFO,
  'golden-green-rice-1kg': BASMATI_INFO,
  'abaida-rice-1kg': BASMATI_INFO,

  // 4. OILS & GHEE
  'gold-drop-1l': GOLD_DROP_OIL,
  'gold-drop-5l': GOLD_DROP_OIL,
  'healthy-heart-1l': HEALTHY_HEART_OIL,
  'healthy-heart-5l': HEALTHY_HEART_OIL,
  'dalda-ghee-1kg': DALDA_GHEE,
  'dalda-ghee-500g': DALDA_GHEE,
  'dalda-ghee-250g': DALDA_GHEE,
  'parachute-oil-large': PARACHUTE_OIL,
  'parachute-oil-medium': PARACHUTE_OIL,

  // 5. SPICES, WHOLE GARAM MASALA & BRANDED MASALAS
  'zeera-1kg': {
    ingredients: '100% Whole Cumin Seeds (Zeera)',
    highlights: [
      { label: 'Form', value: 'Whole dried seeds' },
      { label: 'Added Colour', value: 'None' },
      { label: 'Origin Style', value: 'Indian whole spice' },
      { label: 'Diet', value: 'Vegetarian' },
    ],
    storage: 'Store airtight in a cool, dark place to lock essential oils.',
  },
  'shah-zeera-100g': {
    ingredients: '100% Whole Royal Cumin Seeds (Shah Zeera / Caraway)',
    highlights: [
      { label: 'Form', value: 'Whole slender seeds' },
      { label: 'Aroma', value: 'Sweet, nutty, earthy' },
      { label: 'Added Colour', value: 'None' },
      { label: 'Use', value: 'Dum biryani & pulao' },
    ],
    storage: 'Keep tightly sealed away from light and heat.',
  },
  'dhaniya-1kg': {
    ingredients: '100% Whole Dried Coriander Seeds (Sabut Dhaniya)',
    storage: 'Keep airtight in a cool, dry place. Roast lightly before grinding.',
  },
  'rai-100g': {
    ingredients: '100% Whole Mustard Seeds (Rai)',
    storage: 'Store airtight in a cool, dry place away from moisture.',
  },
  'methi-250g': {
    ingredients: '100% Whole Fenugreek Seeds (Methi Dana)',
    storage: 'Store dry in a tightly sealed jar.',
  },
  'kalonji-100g': {
    ingredients: '100% Whole Nigella Seeds (Kalonji)',
    storage: 'Store airtight in a cool, dry place away from light.',
  },
  'saunf-100g': {
    ingredients: '100% Whole Fennel Seeds (Saunf)',
    storage: 'Store airtight in a cool, dry place to preserve sweet aroma.',
  },
  'ajwain-100g': {
    ingredients: '100% Whole Carom Seeds (Ajwain)',
    storage: 'Keep tightly closed in a cool, dry spice jar.',
  },
  'dalchini-pack': {
    ingredients: '100% Whole Dried Cinnamon Bark (Dalchini)',
    storage: 'Store airtight away from sunlight and humidity.',
  },
  'elaichi-no1-pack': {
    ingredients: '100% Whole Green Cardamom Pods (Elaichi — Bold No. 1 Grade)',
    storage: 'Keep tightly sealed in an airtight jar to retain natural aroma.',
  },
  'elaichi-no2-pack': {
    ingredients: '100% Whole Green Cardamom Pods (Elaichi — Standard No. 2 Grade)',
    storage: 'Keep tightly sealed in an airtight jar to retain natural aroma.',
  },
  'laung-pack': {
    ingredients: '100% Whole Dried Clove Buds (Laung)',
    storage: 'Store airtight away from heat and light to preserve clove oil.',
  },
  'kali-mirchi-whole': {
    ingredients: '100% Whole Black Peppercorns (Kali Mirchi)',
    storage: 'Store airtight in a cool, dry place; crush fresh for best aroma.',
  },
  'kali-mirchi-powder-100g': {
    ingredients: '100% Ground Black Pepper Powder (Kali Mirchi Powder)',
    storage: 'Keep tightly sealed away from steam and direct light.',
  },
  'white-pepper-powder-100g': {
    ingredients: '100% Ground White Pepper Powder (Safed Mirchi)',
    storage: 'Keep tightly sealed in a cool, dry jar.',
  },
  'white-pepper-sabit-100g': {
    ingredients: '100% Whole White Peppercorns (Safed Mirchi Sabit)',
    storage: 'Store airtight away from moisture and heat.',
  },
  'kabab-chini-pack': {
    ingredients: '100% Whole Cubeb Pepper Berries (Kabab Chini / Allspice-like tailed pepper)',
    storage: 'Keep tightly sealed in a dry jar for biryani, haleem & nihari blends.',
  },
  'mirchi-swastik-1kg': {
    ingredients: '100% Pure Sun-Dried Red Chillies (finely ground, no artificial colours).',
    highlights: [
      { label: 'Form', value: 'Fine ground powder' },
      { label: 'Added Colour', value: 'None' },
      { label: 'Use', value: 'Curries, pickles, fry' },
    ],
    storage: 'Store airtight in a cool, dark place or refrigerate to retain bright red colour.',
  },
  'sukhi-mirchi-100g': {
    ingredients: '100% Whole Sun-Dried Red Chillies (Sukhi Lal Mirchi)',
    storage: 'Store in a dry, airtight bag away from humidity.',
  },
  'haldi-100g': {
    ingredients: '100% Pure Ground Turmeric Powder (Haldi)',
    storage: 'Keep tightly sealed away from direct light to retain colour & curcumin.',
  },
  'dhaniya-powder-100g': {
    ingredients: '100% Ground Coriander Powder (Dhaniya Powder)',
    storage: 'Store airtight in a cool, dry spice jar.',
  },
  'zeera-powder-pack': {
    ingredients: '100% Ground Cumin Powder (Zeera Powder)',
    storage: 'Keep tightly closed away from steam to preserve aroma.',
  },
  'sont-powder-pack': {
    ingredients: '100% Dried Ginger Powder (Sont Powder)',
    storage: 'Store airtight in a cool, dry place.',
  },
  'sont-sabit-pack': {
    ingredients: '100% Whole Dried Ginger Rhizomes (Sont Sabit)',
    storage: 'Keep dry in a sealed container away from humidity.',
  },
  'jauz-javitri-10g': {
    ingredients: '100% Whole Nutmeg Seed (Jaiphal) & Mace Blades (Javitri)',
    storage: 'Store airtight; grate small amounts fresh for biryani & korma.',
  },
  'bhojwar-phool': {
    ingredients: '100% Dried Stone Flower (Bhojwar ka Phool / Dagad Phool / Kalpasi)',
    storage: 'Keep tightly sealed away from moisture to preserve smoky aroma.',
  },
  'tez-patta': {
    ingredients: '100% Whole Dried Indian Bay Leaves (Tez Patta)',
    storage: 'Keep dry in a sealed pouch away from direct sunlight.',
  },
  'potli-masala': {
    ingredients: 'Traditional Hyderabadi whole-spice aromatic infusion blend (coriander seeds, bay leaf, stone flower, black cardamom, kabab chini, rose petals & select roots).',
    storage: 'Keep pouch tightly sealed in a cool, dry place until cooking.',
  },
  'silver-potli-masala': {
    ingredients: 'Khashkadi (vetiver root), Coriander Seeds, Pankijad, Bay Leaf (Tej Patta), Stone Flower, Dried Rose Petals, Black Pepper, Kabab Chini, Kapoor Kajli, Black Cardamom & aromatic spices.',
    storage: 'Keep sealed in a cool, dry place. Steep tied in cloth for paya, nihari, biryani & haleem.',
  },
  'testing-powder-100g': {
    ingredients: 'Monosodium Glutamate (MSG / INS 621) food-grade crystalline seasoning.',
    highlights: [
      { label: 'Form', value: 'Fine white crystals' },
      { label: 'Use', value: 'Pinch in savoury dishes' },
    ],
    storage: 'Keep tightly sealed away from humidity.',
  },
  'lemon-salt-100g': {
    ingredients: '100% Food-Grade Citric Acid Crystals (Nimboo Sat / Lemon Salt).',
    storage: 'Store strictly airtight to avoid moisture absorption.',
  },
  'baking-soda': {
    ingredients: '100% Food-Grade Sodium Bicarbonate (INS 500(ii)).',
    storage: 'Keep tightly sealed in a cool, dry place away from strong odours.',
  },
  'baking-powder': {
    ingredients: 'Maize Starch, Raising Agent (Sodium Bicarbonate INS 500(ii)), Acidity Regulator (Sodium Aluminium Sulphate / Acid Salt).',
    storage: 'Keep lid tightly closed in a dry place to retain leavening power.',
  },
  'adrak-lahsun-large': ADRAK_LAHSUN_PASTE,
  'adrak-lahsun-small': ADRAK_LAHSUN_PASTE,
  'adrak-lahsun-swagat-1kg': SWAGAT_GG_PASTE,
  'badshah-chicken-large': BADSHAH_CHICKEN,
  'badshah-chicken-small': BADSHAH_CHICKEN,
  'badshah-chaat-small': BADSHAH_CHAAT,
  'badshah-chaat-large': BADSHAH_CHAAT,
  'badshah-mutton-large': BADSHAH_MUTTON,
  'badshah-mutton-small': BADSHAH_MUTTON,
  'badshah-tandoori': {
    ingredients:
      'Coriander, Red/Kashmiri Chilli, Cumin, Black Pepper, Clove, Stone Flower, Fennel, Iodised Salt, Star Anise, Cassia, Green Cardamom, Garlic & Onion Flakes, Turmeric, Ginger, Kasuri Methi.',
    storage: 'Store in a cool, dry place away from direct sunlight.',
  },
  'badshah-fish': {
    ingredients: 'Coriander, Red Chilli, Cumin, Black Pepper, Iodised Salt, Garlic, Onion, Turmeric & blended whole spices.',
    storage: 'Store in a cool, dry place in an airtight jar after opening.',
  },
  'badshah-kashmiri-mirchi': {
    ingredients: 'Dried Kashmiri Red Chillies (finely ground for vibrant colour & mild heat; trace edible oil as per batch).',
    storage: 'Keep tightly sealed in a cool, dark place to preserve rich red colour.',
  },
  'badshah-rajwadi': {
    ingredients: 'Coriander, Red Chilli, Cumin, Clove, Bay Leaf (Tejpatta), Stone Flower (Dagad Phool), Iodised Salt & Cassia/Cinnamon.',
    storage: 'Store in a cool, dry airtight container after opening.',
  },
  'badshah-chhole': {
    ingredients:
      'Coriander, Red Chilli, Cumin, Black Pepper, Dry Mango (Amchoor), Fennel, Methi, Black Salt, Iodised Salt, Dry Ginger, Turmeric, Bay Leaf, Cassia, Clove, Cardamom, Star Anise, Shah-jeera, Kasuri Methi, Onion & Garlic Flakes.',
    storage: 'Store in a cool, dry place in an airtight jar after opening.',
  },
  'banna-nawab-masala': {
    ingredients:
      'Ready-to-cook Hyderabadi Dum Ki Mutton Biryani spice kit (marination blend + whole spice pouch). Designed for 1 kg mutton + 1 kg basmati rice.',
    storage: 'Keep pouch sealed in a cool, dry place until cooking.',
  },
  'nihari-biryani-mandi-masala': {
    ingredients:
      'Ready-to-cook Hyderabadi Paya Nehari spice kit (multi-stage spice blends). Designed for 12 trotters/zaban or 1 kg bone-in meat.',
    storage: 'Keep pouch sealed in a cool, dry place until cooking.',
  },
  'banne-nawabs-chicken-biryani': {
    ingredients:
      'Ready-to-cook Hyderabadi Dum Ki Chicken Biryani spice kit (marination blend + whole spice pouch). Designed for 1 kg chicken + 1 kg basmati rice.',
    storage: 'Keep pouch sealed in a cool, dry place until cooking.',
  },
  'banne-nawabs-arabian-mandi': {
    ingredients:
      'Ready-to-cook Arabian Mandi spice blend kit designed for ~1.5 kg meat + 1 kg basmati rice.',
    storage: 'Keep pouch sealed in a cool, dry place until cooking.',
  },
  'maggi-masala-5': {
    ingredients:
      'Mixed Spices (35.6% — Cumin, Coriander, Turmeric, Aniseed, Black Pepper, Fenugreek, Ginger, Clove, Green Cardamom, Nutmeg, Red Chilli, Onion, Garlic), Sugar, Iodised Salt, Starch, INS 635, INS 508, INS 330, Palm Oil, Vitamins & Iron.',
    highlights: [
      { label: 'Energy', value: '166 kcal / 100g' },
      { label: 'Carbohydrates', value: '30.7 g' },
      { label: 'Dietary Fibre', value: '9.1 g' },
      { label: 'Fortified', value: 'Iron & Vitamin B9' },
    ],
    storage: 'Store sachet in a cool, dry place. Reseal tightly after opening.',
  },
  'maggi-cube-20': {
    ingredients:
      'Iodised Salt, Sugar, INS 635, Mixed Spices (Onion, Garlic, Black Pepper, Turmeric, Nutmeg), Palm Oil, Starch, Dehydrated Carrot & Coriander, INS 330, Colour (INS 150d).',
    highlights: [
      { label: 'Energy', value: '130 kcal / 100g' },
      { label: 'Carbohydrates', value: '19.7 g' },
      { label: 'Protein', value: '2.9 g' },
      { label: 'Total Fat', value: '3.4 g' },
    ],
    storage: 'Keep foil-wrapped cubes in a cool, dry place.',
  },
  'bush-yellow-100g': FOOD_COLOR_DRY_INFO,
  'bush-red-100g': FOOD_COLOR_DRY_INFO,
  'vanilla-essence': {
    ingredients: 'Water, Permitted Carrier/Propylene Glycol, Nature-Identical & Artificial Vanilla Flavouring, Caramel Colour.',
    highlights: [
      { label: 'Form', value: 'Liquid flavouring' },
      { label: 'Use', value: 'Cakes, custard, shakes' },
    ],
    storage: 'Keep bottle tightly capped in a cool, dark cabinet.',
  },
  'rasbari-red-green-liquid': {
    ingredients: 'Water, Permitted Food-Grade Colour / Flavouring Substances (Rose / Red / Green culinary liquid).',
    highlights: [
      { label: 'Form', value: 'Liquid food colour' },
      { label: 'Use', value: 'Sweets, sherbet, desserts' },
    ],
    storage: 'Keep tightly capped away from direct sunlight.',
  },

  // 6. TEA, BREAKFAST, NOODLES, SAUCES & PANTRY
  'assam-patti-250g': BLACK_TEA_INFO,
  'lasa-lamsa-tea-1kg': BLACK_TEA_INFO,
  'heivata-tea-1kg': BLACK_TEA_INFO,
  'ispahani-mazadar-tea-1kg': BLACK_TEA_INFO,
  'red-label-tea-1kg': BLACK_TEA_INFO,
  'saffola-plain-oats-1kg': SAFFOLA_PLAIN_OATS,
  'saffola-plain-oats-500g': SAFFOLA_PLAIN_OATS,
  'saffola-masala-oats-500g': {
    ingredients: 'Oats (73.9%), Maltodextrin, Salt, Spices & Condiments (Onion, Turmeric, Pepper, Cumin, Garlic, Fenugreek, Clove, Nutmeg, Red Chilli), Dried Vegetables, Sugar, Starch, Edible Oil, INS 627 & 631.',
    highlights: [
      { label: 'Energy', value: '~390 kcal / 100g' },
      { label: 'Protein', value: '~9.5–11 g' },
      { label: 'Dietary Fibre', value: '~8–9.5 g' },
      { label: 'Wholegrain Oats', value: '73.9%' },
    ],
    storage: 'Keep pouch tightly sealed in a cool, dry place.',
  },
  'kissan-jam-500g': {
    ingredients: 'Sugar, Mixed Fruit Pulp Blend (60% — Papaya, Pear, Apple, Banana, Pineapple, Orange, Mango, Grape), INS 330, Pectin (INS 440), Iodised Salt, Vitamins & Minerals, INS 202, Colour (INS 122).',
    highlights: [
      { label: 'Energy', value: '285 kcal / 100g' },
      { label: 'Carbohydrates', value: '70.5 g' },
      { label: 'Total Fat', value: '0.1 g' },
      { label: 'Sodium', value: '51 mg' },
    ],
    storage: 'Store cool & dry; keep jar tightly closed and use a clean dry spoon.',
  },
  'nutella-small': NUTELLA_INFO,
  'nutella-large': NUTELLA_INFO,
  'milkmaid-tin': MILKMAID_INFO,
  'maggi-noodles-10': {
    ingredients:
      'Noodles: Refined Wheat Flour (Maida), Palm Oil, Iodised Salt, Gluten, Thickeners (INS 508, 412). Tastemaker: Mixed Spices (26.2%), Hydrolysed Groundnut Protein, Sugar, Starch, INS 635, INS 330, Iron.',
    highlights: [
      { label: 'Energy', value: '384 kcal / 100g' },
      { label: 'Carbohydrates', value: '59.6 g' },
      { label: 'Protein', value: '8.2 g' },
      { label: 'Iron', value: '6.90 mg' },
    ],
    storage: 'Store pack in a cool, dry place away from moisture.',
  },
  'noodles-40': {
    ingredients: 'Refined Wheat Flour (Maida), Water, Edible Salt & permitted acidity regulator (plain/hakka noodles).',
    highlights: [
      { label: 'Energy', value: '~355 kcal / 100g' },
      { label: 'Carbohydrates', value: '~73 g' },
      { label: 'Protein', value: '~10 g' },
      { label: 'Total Fat', value: '~1.5 g' },
    ],
    storage: 'Keep dry in a sealed pack away from humidity.',
  },
  'macaroni-pasta-60': PASTA_INFO,
  'penne-pasta-70': PASTA_INFO,
  'papad-bajrang-pkt': {
    ingredients: 'Urad Dal Flour (Black Gram), Edible Salt, Asafoetida (Hing), Black Pepper, Edible Vegetable Oil, Raising Agent.',
    highlights: [
      { label: 'Prep', value: 'Roast or fry crisp' },
      { label: 'Protein', value: '~20 g / 100g' },
    ],
    storage: 'Keep tightly sealed in a dry container.',
  },
  'fryums-baat': FRYUMS_INFO,
  'fryums-samosa': FRYUMS_INFO,
  'poha-60': {
    ingredients: '100% Flattened Rice Flakes (Poha / Atukulu).',
    highlights: [
      { label: 'Energy', value: '~350 kcal / 100g' },
      { label: 'Carbohydrates', value: '~78 g' },
      { label: 'Protein', value: '~6.5–7 g' },
      { label: 'Total Fat', value: '~1 g' },
    ],
    storage: 'Store dry in a sealed container away from moisture.',
  },
  'murmura-20': {
    ingredients: '100% Puffed Rice (Murmura / Mandakki).',
    highlights: [
      { label: 'Energy', value: '~380 kcal / 100g' },
      { label: 'Carbohydrates', value: '~87 g' },
      { label: 'Total Fat', value: '< 1 g' },
    ],
    storage: 'Keep strictly airtight to stay light and crispy.',
  },
  'sukmuk-40': {
    ingredients: 'Roasted Fennel Seeds (Saunf), Sesame, Coriander Splits (Dhana Dal), Sugar-coated Seeds, Rock Salt & Natural Flavourings (Mukhwas).',
    storage: 'Keep tightly sealed to retain crunch and freshness.',
  },
  'mango-pickle-swastik-500g': {
    ingredients: 'Raw Mango Pieces (~55%), Iodised Salt, Refined Rice Bran Oil, Mixed Spice Powder, INS 260, Asafoetida, Preservative (INS 211).',
    highlights: [
      { label: 'Energy', value: '132 kcal / 100g' },
      { label: 'Carbohydrates', value: '16.3 g' },
      { label: 'Total Fat', value: '6.0 g' },
      { label: 'Sodium', value: '5,470 mg' },
    ],
    storage: 'Store cool & dry. Always use a clean, dry spoon and keep oil layer topped.',
  },
  'gulab-jamun-mix-swastik': {
    ingredients: 'Refined Wheat Flour (Maida), Skimmed Milk Powder / Milk Solids, Edible Vegetable Oil / Ghee, Raising Agent (INS 500(ii)), Acidity Regulator (INS 330/334).',
    highlights: [
      { label: 'Form', value: 'Instant dessert mix' },
      { label: 'Diet', value: 'Vegetarian' },
    ],
    storage: 'Keep pack sealed in a cool, dry place.',
  },
  'tomato-ketchup-delmonte': {
    ingredients: 'Water, Tomato Paste, Sugar, Modified Starch, Iodised Salt, Acidity Regulators (Acetic & Citric Acid), Stabilisers (Xanthan, Guar Gum), Spices (Onion, Garlic, Clove).',
    highlights: [
      { label: 'Energy', value: '~88–100 kcal / 100g' },
      { label: 'Carbohydrates', value: '~21–23 g' },
      { label: 'Total Fat', value: '0 g' },
      { label: 'Protein', value: '~1 g' },
    ],
    storage: 'Refrigerate after opening and recap tightly.',
  },
  'vinegar-small': VINEGAR_INFO,
  'vinegar-large': VINEGAR_INFO,
  'red-chilli-sauce': CHILLI_SAUCE_INFO,
  'green-chilli-sauce': CHILLI_SAUCE_INFO,
  'soya-sauce': {
    ingredients: 'Water, Soy Sauce Extract (Soybean, Wheat, Salt), Sugar, Caramel Colour (INS 150d), Acidity Regulator (INS 260), Preservative (INS 211).',
    highlights: [
      { label: 'Energy', value: '~55–70 kcal / 100g' },
      { label: 'Total Fat', value: '0 g' },
      { label: 'Use', value: 'Stir-fry, noodles, rice' },
    ],
    storage: 'Keep tightly capped in a cool, dry place or refrigerate after opening.',
  },
  'tomato-sauce': {
    ingredients: 'Water, Tomato Paste, Sugar, Iodised Salt, Modified Starch, Acidity Regulators, Spices & Condiments.',
    highlights: [
      { label: 'Energy', value: '~90–105 kcal / 100g' },
      { label: 'Carbohydrates', value: '~22–24 g' },
      { label: 'Total Fat', value: '0 g' },
    ],
    storage: 'Refrigerate after opening and shake well before pouring.',
  },
  'mayonnaise': {
    ingredients: 'Refined Vegetable Oil, Water, Sugar, Milk Solids / Emulsifiers, Iodised Salt, Acidity Regulators (INS 260, 330), Stabiliser (INS 415), Spices (veg mayo style).',
    highlights: [
      { label: 'Energy', value: '~300–450 kcal / 100g' },
      { label: 'Style', value: 'Creamy sandwich / dip' },
    ],
    storage: 'Refrigerate immediately after opening; do not freeze.',
  },
  'peanut-butter': {
    ingredients: 'Roasted Peanuts (typically 90%+), Sugar, Salt & Permitted Stabiliser (check pack for unsweetened/creamy/crunchy variant).',
    highlights: [
      { label: 'Energy', value: '~590–610 kcal / 100g' },
      { label: 'Protein', value: '~25–28 g' },
      { label: 'Dietary Fibre', value: '~6–8 g' },
      { label: 'Cholesterol', value: '0 mg' },
    ],
    storage: 'Store tightly sealed in a cool, dry place. Stir if natural oil separates.',
  },
  'murkul-maki-chudwa': {
    ingredients: 'Rice / Corn Flakes, Gram Flour (Besan), Peanuts, Edible Vegetable Oil, Salt & Mild Traditional Spices.',
    highlights: [
      { label: 'Style', value: 'Crunchy tea-time snack' },
      { label: 'Diet', value: 'Vegetarian' },
    ],
    storage: 'Reseal tightly after opening to keep crunchy.',
  },

  // 7. FUNCTIONS & EVENTS SUPPLY (BULK)
  'bulk-shah-zeera': {
    ingredients: '100% Whole Royal Cumin Seeds (Shah Zeera) — 1 kg catering pack.',
    storage: 'Store airtight in a cool, dry place away from sunlight.',
  },
  'bulk-dalchini': {
    ingredients: '100% Whole Dried Cinnamon Bark (Dalchini) — event bulk lot.',
    storage: 'Keep dry and sealed until event prep.',
  },
  'bulk-elaichi': {
    ingredients: '100% Whole Bold Green Cardamom Pods (Elaichi No. 1) — 1 kg function pack.',
    storage: 'Keep tightly sealed in an airtight container to lock fragrance.',
  },
  'bulk-laung': {
    ingredients: '100% Whole Dried Clove Buds (Laung) — 1 kg function pack.',
    storage: 'Store airtight away from heat and moisture.',
  },
  'bulk-gold-drop-15l': GOLD_DROP_OIL,
  'bulk-healthy-heart-15l': HEALTHY_HEART_OIL,
  'al-noori-hmt-26kg': {
    ingredients: '100% Satake Sorted Long-Grain HMT Rice (26 kg sealed sack).',
    highlights: [
      { label: 'Energy', value: '~350 kcal / 100g' },
      { label: 'Carbohydrates', value: '~78 g' },
      { label: 'Protein', value: '~6.8–7.5 g' },
      { label: 'Pack', value: '26 kg function bag' },
    ],
    storage: 'Store bag elevated on a dry pallet away from walls and dampness.',
  },
  'vasavi-aclass-hmt-26kg': {
    ingredients: "100% Premium Quality HMT Rice (Vasavi's A Class sealed wholesale sack).",
    highlights: [
      { label: 'Energy', value: '~350 kcal / 100g' },
      { label: 'Carbohydrates', value: '~78 g' },
      { label: 'Protein', value: '~6.8–7.5 g' },
      { label: 'Pack', value: 'Wholesale bag' },
    ],
    storage: 'Store bag elevated on a dry pallet away from walls and dampness.',
  },
  'func-milkmaid-5kg': MILKMAID_INFO,
  'func-murugan-ghee-1l': {
    ingredients: '100% Pure Clarified Milk Fat (Cow / Buffalo Ghee, no artificial colours or preservatives).',
    highlights: [
      { label: 'Energy', value: '900 kcal / 100g' },
      { label: 'Total Fat', value: '99.7 g' },
      { label: 'Cholesterol', value: '200 mg' },
      { label: 'Protein / Sugar', value: '0 g' },
    ],
    storage: 'Keep jar tightly closed in a cool, dry place.',
  },
  'func-swagat-ginger-garlic-1kg': SWAGAT_GG_PASTE,
  'func-kaju-2piece-1kg': CASHEW_INFO,
  'func-badam-1kg': ALMOND_INFO,
  'func-qurbani-1kg': APRICOT_INFO,
  'func-irani-pista-1kg': PISTA_INFO,
  'func-shalimar-maida-1kg': SHALIMAR_MAIDA,
  'shalimar-maida-50kg': SHALIMAR_MAIDA,
  'func-chings-sauce': CHILLI_SAUCE_INFO,
  'func-golden-grain-1kg': BASMATI_INFO,
  'func-abida-1121-1kg': BASMATI_INFO,
  'func-basmati-1121-1kg': BASMATI_INFO,
  'func-mix-fruit-3kg': {
    ingredients: 'Assorted Fruits (Pineapple, Papaya, Musk Melon, Red Cherry, Grapes), Water, Sugar Syrup, Citric Acid (INS 330), Permitted Food Colour.',
    highlights: [
      { label: 'Energy', value: '~70–75 kcal / 100g' },
      { label: 'Carbohydrates', value: '~16.5–17 g' },
      { label: 'Total Fat', value: '0–0.1 g' },
      { label: 'Sodium', value: '~8 mg' },
    ],
    storage: 'Store sealed tin cool & dry. Refrigerate unused fruit in a non-metallic bowl after opening.',
  },
  'func-pineapple-slice-3kg': {
    ingredients: 'Pineapple Slices, Water, Sugar, Acidity Regulator (Citric Acid / INS 330) — packed in light syrup.',
    highlights: [
      { label: 'Energy', value: '~60–70 kcal / 100g' },
      { label: 'Carbohydrates', value: '~16 g' },
      { label: 'Total Fat', value: '0.1 g' },
      { label: 'Dietary Fibre', value: '~1 g' },
    ],
    storage: 'Keep sealed tin cool & dry. Transfer leftovers to a covered glass/plastic container and refrigerate.',
  },
  'func-mango-pulp-3kg': {
    ingredients: 'Pure Alphonso Mango Pulp, Sugar, Acidity Regulator (Citric Acid / INS 330).',
    highlights: [
      { label: 'Energy', value: '~95–110 kcal / 100g' },
      { label: 'Carbohydrates', value: '~23–26 g' },
      { label: 'Total Fat', value: '0–0.4 g' },
      { label: 'Protein', value: '~0.5–0.8 g' },
    ],
    storage: 'Store sealed tin cool & dry. Refrigerate in a clean non-metallic jar after opening.',
  },
  'func-crushes-1bt': {
    ingredients: 'Sugar, Water, Fruit Pulp/Juice Concentrate (Litchi / Pineapple / Strawberry), Citric Acid (INS 330), Pectin/Stabiliser, Permitted Flavour & Preservative (INS 211).',
    highlights: [
      { label: 'Energy', value: '~220–260 kcal / 100ml' },
      { label: 'Use', value: '1:4 with chilled water/milk' },
    ],
    storage: 'Shake well before use. Keep bottle capped in a cool place or refrigerate.',
  },
  'func-custard-1kg': {
    ingredients: 'Maize Starch (Cornflour), Iodised Salt, Flavouring (Butterscotch/Vanilla variant), Permitted Food Colours.',
    highlights: [
      { label: 'Energy', value: '~358 kcal / 100g' },
      { label: 'Carbohydrates', value: '~88 g' },
      { label: 'Total Fat', value: '0 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Keep tightly sealed in a dry container away from moisture.',
  },
  'func-corn-starch-1kg': WEIKFIELD_CORN_STARCH,
};

const VARIANT_PARENT_LABEL_ID: Record<string, string> = {
  'kaju-250g': 'kaju-1kg',
  'kaju-500g': 'kaju-1kg',
  'badam-250g': 'badam-1kg',
  'badam-500g': 'badam-1kg',
  'pista-250g': 'pista-1kg',
  'pista-500g': 'pista-1kg',
  'khajoor-250g': 'khajoor-1kg',
  'khajoor-500g': 'khajoor-1kg',
  'kishmish-250g': 'kishmish-1kg',
  'kishmish-500g': 'kishmish-1kg',
  'akhroot-500g': 'akhroot-250g',
  'akhroot-1kg': 'akhroot-250g',
  'anjeer-premium-250g': 'anjeer-premium-1kg',
  'anjeer-premium-500g': 'anjeer-premium-1kg',
  'anjeer-regular-250g': 'anjeer-regular-1kg',
  'anjeer-regular-500g': 'anjeer-regular-1kg',
  'phool-makhana-500g': 'phool-makhana-250g',
  'phool-makhana-1kg': 'phool-makhana-250g',
  'mamra-badam-500g': 'mamra-badam-250g',
  'mamra-badam-1kg': 'mamra-badam-250g',
  'qurbani-250g': 'qurbani-1kg',
  'qurbani-500g': 'qurbani-1kg',
  'khopra-250g': 'khopra-1kg',
  'khopra-500g': 'khopra-1kg',
  'khopra-powder-250g': 'khopra-powder-1kg',
  'khopra-powder-500g': 'khopra-powder-1kg',
  'khash-kas-250g': 'khash-kas-1kg',
  'khash-kas-500g': 'khash-kas-1kg',
  'zeera-250g': 'zeera-1kg',
  'zeera-500g': 'zeera-1kg',
};

export function getProductBackLabelInfo(
  productId: string,
  fallback?: { name: string; packageSize: string; category: string }
): ProductBackLabelInfo | null {
  const resolvedId = BACK_LABEL_INFO[productId]
    ? productId
    : VARIANT_PARENT_LABEL_ID[productId];
  if (resolvedId && BACK_LABEL_INFO[resolvedId]) {
    return BACK_LABEL_INFO[resolvedId];
  }
  if (!fallback) return null;
  return {
    ingredients: `${fallback.name} (${fallback.packageSize}) — sealed / clean stock from Aziz&co. (Est. 1977).`,
    storage: 'Store in a cool, dry place away from moisture and direct sunlight.',
    note: 'General pack info · exact batch label shown on physical pack',
  };
}
