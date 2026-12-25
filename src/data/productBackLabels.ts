export interface ProductBackLabelInfo {
  ingredients: string;
  highlights?: Array<{ label: string; value: string }>;
  storage?: string;
  note?: string;
}

const BACK_LABEL_INFO: Record<string, ProductBackLabelInfo> = {
  'aashirvaad-atta-5kg': {
    ingredients: '100% Whole Wheat Flour (selected Madhya Pradesh wheat grains)',
    highlights: [
      { label: 'Energy', value: '~338–367 kcal / 100g' },
      { label: 'Protein', value: '~10.7–10.9 g' },
      { label: 'Dietary Fibre', value: '~10.4–10.5 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Store in a cool, dry, airtight container away from moisture.',
  },
  'aashirvaad-atta-10kg': {
    ingredients: '100% Whole Wheat Flour (selected Madhya Pradesh wheat grains)',
    highlights: [
      { label: 'Energy', value: '~338–367 kcal / 100g' },
      { label: 'Protein', value: '~10.7–10.9 g' },
      { label: 'Dietary Fibre', value: '~10.4–10.5 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Store in a cool, dry, airtight container away from moisture.',
  },
  'tata-salt-1kg': {
    ingredients: 'Edible Common Salt, Potassium Iodate (source of Iodine)',
    highlights: [
      { label: 'Energy', value: '0 kcal / 100g' },
      { label: 'Sodium', value: '~38.7 g / 100g' },
      { label: 'Iodine', value: '≥ 15 ppm (at packing)' },
      { label: 'Fat / Sugar', value: '0 g' },
    ],
    storage: 'Store in a cool, dry place. Transfer to an airtight jar after opening.',
  },
  'corn-flour-wf-100g': {
    ingredients: '100% Maize Starch (Corn Starch) — vegetarian & gluten-free',
    highlights: [
      { label: 'Energy', value: '350 kcal / 100g' },
      { label: 'Carbohydrates', value: '87.2 g' },
      { label: 'Total Fat', value: '0 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Keep tightly sealed in a cool, dry place.',
  },
  'func-corn-starch-1kg': {
    ingredients: '100% Maize Starch (Corn Starch) — vegetarian & gluten-free',
    highlights: [
      { label: 'Energy', value: '350 kcal / 100g' },
      { label: 'Carbohydrates', value: '87.2 g' },
      { label: 'Total Fat', value: '0 g' },
      { label: 'Added Sugars', value: '0 g' },
    ],
    storage: 'Keep tightly sealed in a cool, dry place.',
  },
  'healthy-heart-1l': {
    ingredients: 'Refined Sunflower Oil, fortified with Vitamins A, D & E',
    highlights: [
      { label: 'Energy', value: '900 kcal / 100g' },
      { label: 'PUFA', value: '50–70 g / 100g' },
      { label: 'MUFA', value: '20–40 g / 100g' },
      { label: 'Cholesterol', value: '0 mg' },
    ],
    storage: 'Store away from direct sunlight and heat.',
  },
  'healthy-heart-5l': {
    ingredients: 'Refined Sunflower Oil, fortified with Vitamins A, D & E',
    highlights: [
      { label: 'Energy', value: '900 kcal / 100g' },
      { label: 'PUFA', value: '50–70 g / 100g' },
      { label: 'MUFA', value: '20–40 g / 100g' },
      { label: 'Cholesterol', value: '0 mg' },
    ],
    storage: 'Store away from direct sunlight and heat.',
  },
  'bulk-healthy-heart-15l': {
    ingredients: 'Refined Sunflower Oil, fortified with Vitamins A, D & E',
    highlights: [
      { label: 'Energy', value: '900 kcal / 100g' },
      { label: 'PUFA', value: '50–70 g / 100g' },
      { label: 'MUFA', value: '20–40 g / 100g' },
      { label: 'Vitamin A / D / E', value: 'Fortified' },
    ],
    storage: 'Keep sealed in a cool, dry place away from direct heat.',
  },
  'badshah-chicken-large': {
    ingredients:
      'Red Chilli, Garlic, Coriander, Black Pepper, Iodised Salt, Dry Ginger, Cumin, Stone Flower, Turmeric, Methi Leaf, Cassia, Ajwain, Clove, Sesame, Large Cardamom, Hing, Star Anise.',
    storage: 'Store in a cool, dry place in an airtight container after opening.',
  },
  'badshah-chicken-small': {
    ingredients:
      'Red Chilli, Garlic, Coriander, Black Pepper, Iodised Salt, Dry Ginger, Cumin, Stone Flower, Turmeric, Methi Leaf, Cassia, Ajwain, Clove, Sesame, Large Cardamom, Hing, Star Anise.',
    storage: 'Store in a cool, dry place in an airtight container after opening.',
  },
  'badshah-mutton-large': {
    ingredients:
      'Red Chilli, Kashmiri Chilli, Coriander, Black Pepper, Black Cumin, Garlic, Onion, Iodised Salt, Turmeric, Kasuri Methi, Clove, Cassia, Cardamom, Big Cardamom, Cumin, Sesame, Mint.',
    storage: 'Store in a cool, dry place in an airtight container after opening.',
  },
  'badshah-mutton-small': {
    ingredients:
      'Red Chilli, Kashmiri Chilli, Coriander, Black Pepper, Black Cumin, Garlic, Onion, Iodised Salt, Turmeric, Kasuri Methi, Clove, Cassia, Cardamom, Big Cardamom, Cumin, Sesame, Mint.',
    storage: 'Store in a cool, dry place in an airtight container after opening.',
  },
  'badshah-chaat-small': {
    ingredients:
      'Dry Mango (Amchoor), Black Salt, Cumin, Iodised Salt, Red Chilli, Coriander, Celery, Black Pepper, Ginger, Kachari, Citric Acid, Ajwain, Compounded Asafoetida.',
    storage: 'Keep tightly closed to prevent clumping from humidity.',
  },
  'badshah-chaat-large': {
    ingredients:
      'Dry Mango (Amchoor), Black Salt, Cumin, Iodised Salt, Red Chilli, Coriander, Celery, Black Pepper, Ginger, Kachari, Citric Acid, Ajwain, Compounded Asafoetida.',
    storage: 'Keep tightly closed to prevent clumping from humidity.',
  },
  'badshah-tandoori': {
    ingredients:
      'Coriander, Red/Kashmiri Chilli, Cumin, Black Pepper, Clove, Stone Flower, Fennel, Iodised Salt, Star Anise, Cassia, Green Cardamom, Garlic & Onion Flakes, Turmeric, Ginger, Kasuri Methi.',
    storage: 'Store in a cool, dry place away from direct sunlight.',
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
  'banne-nawabs-chicken-biryani': {
    ingredients:
      'Ready-to-cook Hyderabadi Dum Ki Chicken Biryani spice kit (marination blend + whole spice pouch). Designed for 1 kg chicken + 1 kg basmati rice.',
    storage: 'Keep pouch sealed in a cool, dry place until cooking.',
  },
  'nihari-biryani-mandi-masala': {
    ingredients:
      'Ready-to-cook Hyderabadi Paya Nehari spice kit (multi-stage spice blends). Designed for 12 trotters/zaban or 1 kg bone-in meat.',
    storage: 'Keep pouch sealed in a cool, dry place until cooking.',
  },
  'banne-nawabs-arabian-mandi': {
    ingredients:
      'Ready-to-cook Arabian Mandi spice blend kit designed for ~1.5 kg meat + 1 kg basmati rice.',
    storage: 'Keep pouch sealed in a cool, dry place until cooking.',
  },
};

export function getProductBackLabelInfo(productId: string): ProductBackLabelInfo | null {
  return BACK_LABEL_INFO[productId] || null;
}
