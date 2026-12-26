import { Product } from '../types';
import { ProductBackLabelInfo } from '../data/productBackLabels';
import { SHOP_INFO } from './deliveryZone';

export interface ProductSpecsSummary {
  inTheBox: string;
  brand: string;
  type: string;
  quantity: string;
  form: string;
  fssaiNumber: string;
  commonName: string;
  organic: 'Yes' | 'No';
  containerType: string;
  maxShelfLife: string;
  nutrientContent: string;
  modelName: string;
  netQuantity: string;
  ingredients: string;
  storage: string;
  countryOfOrigin: string;
}

const KNOWN_BRANDS: string[] = [
  'Aashirvaad',
  'Gold Drop',
  'Healthy Heart',
  'Fortune',
  'Freedom',
  'Sunpure',
  'Saffola',
  'Daawat',
  'Lal Qilla',
  'India Gate',
  'Al-Noori',
  'Weikfield',
  'Shalimar',
  'Dalda',
  'Tata',
  'Brooke Bond',
  'Red Label',
  'Taj Mahal',
  'Society',
  'Wagh Bakri',
  'Everest',
  'MDH',
  'Sakthi',
  'Eastern',
  'Aachi',
  'Kissan',
  'Maggi',
  'Nestle',
  'Amul',
  'GRB',
  'Vijaya',
  'Heritage',
  'Nandini',
  'Swastik',
  'Priya',
  'MTR',
  'Catch',
  'Patanjali',
  'Bambino',
  'Morde',
  'Hershey',
  'Horlicks',
  'Bournvita',
  'Boost',
  'Complan',
  'Bru',
  'Nescafe',
  'Lipton',
  'Parle',
  'Britannia',
  'Quaker',
  'Kellogg',
  'Nutella',
  'Dabur',
  'Zandu',
  'Haldiram',
  'Bikaji',
  'Rooh Afza',
  'Hamdard',
  'Mapro',
  'Mala',
  'Keya',
  'Ching',
  'Tops',
  'Del Monte',
  'Veeba',
  'Dr. Oetker',
  'FunFoods',
  'Surya',
  'Kohinoor',
  'Royal',
  'Deccan',
  'Nizam',
  'Pearl',
  'Diamond',
  'Pillsbury',
  'Ashirvaad',
  'R.A.R',
  'RAR',
  'Gokul',
  'Gopal',
  'Double Horse',
  '24 Mantra',
  'Organic India',
];

const CATEGORY_TYPE_LABELS: Record<string, string> = {
  'dry-fruits': 'Dry Fruits & Nuts',
  'pulses-staples': 'Dals, Pulses & Staples',
  'flour-grains': 'Atta, Grains & Rice',
  'oils-ghee': 'Cooking Oil & Ghee',
  'spices-masalas': 'Spices & Masalas',
  'pantry-snacks': 'Tea, Breakfast & Pantry',
  'wedding-bulk': 'Function & Bulk Essentials',
};

const CATEGORY_SHELF_LIFE: Record<string, string> = {
  'dry-fruits': '6 Months',
  'pulses-staples': '6 Months',
  'flour-grains': '6 Months',
  'oils-ghee': '9 Months',
  'spices-masalas': '9 Months',
  'pantry-snacks': '9 Months',
  'wedding-bulk': '9 Months',
};

function inferBrand(product: Product): string {
  const explicitBrand = (product.brand || '').trim();
  if (explicitBrand) return explicitBrand;
  const haystack = `${product.name} ${product.origin || ''}`;
  for (const brand of KNOWN_BRANDS) {
    const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(haystack)) {
      return brand === 'Ashirvaad' ? 'Aashirvaad' : brand;
    }
  }
  const originClean = (product.origin || '').trim();
  if (
    originClean &&
    !/aziz|direct stock|hyderabad|india|farm|local|telangana|kashmir|iran|afghan|california|turk|usa|imported/i.test(
      originClean
    ) &&
    originClean.length <= 28
  ) {
    return originClean;
  }
  return 'Unbranded (Aziz&co.)';
}

function inferCommonName(product: Product): string {
  const base = (product.shortName || product.name)
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+\d+(\.\d+)?\s*(kg|g|gm|gms|l|ltr|litre|ml|pcs|pc|pack|tin|jar|box|bag|bottle)\b.*$/i, '')
    .trim();
  return base || product.name;
}

function inferType(product: Product): string {
  const lower = product.name.toLowerCase();
  if (/\b(kaju|cashew)\b/.test(lower)) return 'Cashew';
  if (/\b(badam|almond)\b/.test(lower)) return 'Almond';
  if (/\b(pista|pistachio)\b/.test(lower)) return 'Pistachio';
  if (/\b(akhrot|walnut)\b/.test(lower)) return 'Walnut';
  if (/\b(kishmish|raisin|munakka)\b/.test(lower)) return 'Raisin';
  if (/\b(anjeer|fig)\b/.test(lower)) return 'Dried Fig';
  if (/\b(khajoor|date)\b/.test(lower)) return 'Dates';
  if (/\b(peanut|groundnut|moongphali|mungaphali|shengdana)\b/.test(lower)) return 'Peanut';
  if (/\b(basmati)\b/.test(lower)) return 'Basmati Rice';
  if (/\b(sona masoori|hmt|rice|chawal)\b/.test(lower)) return 'Rice';
  if (/\b(atta|wheat flour)\b/.test(lower)) return 'Wheat Flour (Atta)';
  if (/\b(maida)\b/.test(lower)) return 'Refined Flour (Maida)';
  if (/\b(besan)\b/.test(lower)) return 'Gram Flour (Besan)';
  if (/\b(rava|rawa|sooji|suji)\b/.test(lower)) return 'Semolina (Rava)';
  if (/\b(sunflower oil)\b/.test(lower)) return 'Sunflower Oil';
  if (/\b(palm oil|palmolein)\b/.test(lower)) return 'Refined Palm Oil';
  if (/\b(groundnut oil|peanut oil)\b/.test(lower)) return 'Groundnut Oil';
  if (/\b(mustard oil)\b/.test(lower)) return 'Mustard Oil';
  if (/\b(coconut oil)\b/.test(lower)) return 'Coconut Oil';
  if (/\b(ghee|vanaspati|dalda)\b/.test(lower)) return 'Ghee / Cooking Fat';
  if (/\b(dal|lentil|moong|toor|chana|urad|masoor)\b/.test(lower)) return 'Pulse / Dal';
  if (/\b(rajma|kabuli|chole|lobia|vatana)\b/.test(lower)) return 'Legume / Bean';
  if (/\b(sugar|jaggery|gur)\b/.test(lower)) return 'Sweetener';
  if (/\b(salt)\b/.test(lower)) return 'Salt';
  if (/\b(tea|chai)\b/.test(lower)) return 'Tea';
  if (/\b(coffee)\b/.test(lower)) return 'Coffee';
  if (/\b(masala|spice|haldi|turmeric|mirch|chilli|jeera|cumin|elaichi|cardamom|clove|laung|cinnamon|dalchini|pepper|coriander|dhaniya)\b/.test(lower)) {
    return 'Spice / Masala';
  }
  return CATEGORY_TYPE_LABELS[product.category] || 'Grocery Essential';
}

function inferForm(product: Product): string {
  const lower = `${product.name} ${product.description || ''}`.toLowerCase();
  if (/\b(powder|haldi|atta|maida|besan|flour|custard|corn\s?flour|starch|masala|ground)\b/.test(lower)) return 'Powder';
  if (/\b(ghee|vanaspati)\b/.test(lower)) return 'Semi-Solid';
  if (/\b(oil|sauce|syrup|crush|vinegar|rose water|essence|liquid)\b/.test(lower)) return 'Liquid';
  if (/\b(paste|jam|butter|pickle|achar)\b/.test(lower)) return 'Paste';
  if (/\b(dal|split)\b/.test(lower)) return 'Split';
  if (/\b(flakes|poha|oats|cornflakes)\b/.test(lower)) return 'Flakes';
  if (/\b(seed|jeera|saunf|rai|mustard|methi|sesame|til|sabja|chia)\b/.test(lower)) return 'Seeds';
  if (/\b(tea|chai|leaf|leaves)\b/.test(lower)) return 'Granules / Leaves';
  if (/\b(rice|wheat|ragi|jowar|bajra|grain|sugar)\b/.test(lower)) return 'Grain / Crystal';
  if (/\b(whole|kaju|badam|pista|walnut|elaichi|clove|pepper|dates|khajoor|anjeer|raisin|kishmish|peanut|chana)\b/.test(lower)) return 'Whole';
  return 'Pack';
}

function inferContainerType(product: Product): string {
  const lower = `${product.name} ${product.packageSize} ${product.unit}`.toLowerCase();
  if (/\btin\b/.test(lower)) return 'Tin';
  if (/\bbottle|ltr|litre\b/.test(lower) && /\b(oil|sauce|syrup|crush|vinegar|water|drink|juice|honey|ghee)\b/.test(lower)) {
    return 'Bottle';
  }
  if (/\bjar\b/.test(lower)) return 'Jar';
  if (/\bbox|carton|case\b/.test(lower)) return 'Box';
  if (/\bsack|bag|bori|25\s*kg|26\s*kg|30\s*kg|50\s*kg\b/.test(lower)) return 'Bag';
  if (/\bpouch|pack\b/.test(lower)) return 'Pouch';
  return 'Pouch';
}

function inferInTheBox(product: Product): string {
  const m = product.name.match(/pack of\s+(\d+)/i);
  if (m) return `Pack of ${m[1]}`;
  return 'Pack of 1';
}

function inferShelfLife(product: Product): string {
  const lower = product.name.toLowerCase();
  if (/\b(salt|sugar|tea|honey|vinegar|basmati|rice)\b/.test(lower)) return '12 Months';
  if (/\b(oil|ghee|pickle|sauce|jam|crush|syrup)\b/.test(lower)) return '9 Months';
  return CATEGORY_SHELF_LIFE[product.category] || '6 Months';
}

function inferCountryOfOrigin(product: Product): string {
  const origin = (product.origin || '').trim();
  if (/iran/i.test(origin)) return 'Iran';
  if (/afghan/i.test(origin)) return 'Afghanistan';
  if (/california|usa|america/i.test(origin)) return 'USA';
  if (/turkey|turk/i.test(origin)) return 'Turkey';
  if (/uae|dubai|arab/i.test(origin)) return 'UAE / Middle East';
  if (/australia/i.test(origin)) return 'Australia';
  if (/vietnam/i.test(origin)) return 'Vietnam';
  return 'India';
}

export function buildProductSpecs(
  product: Product,
  backLabelInfo?: ProductBackLabelInfo
): ProductSpecsSummary {
  const isOrganic = /\borganic\b/i.test(`${product.name} ${product.description || ''}`);
  const nutrientContent =
    backLabelInfo?.highlights && backLabelInfo.highlights.length > 0
      ? backLabelInfo.highlights
          .slice(0, 2)
          .map((h) => `${h.label}: ${h.value}`)
          .join(' · ')
      : 'See pack label';

  return {
    inTheBox: inferInTheBox(product),
    brand: inferBrand(product),
    type: inferType(product),
    quantity: product.packageSize,
    form: inferForm(product),
    fssaiNumber: SHOP_INFO.fssai,
    commonName: inferCommonName(product),
    organic: isOrganic ? 'Yes' : 'No',
    containerType: inferContainerType(product),
    maxShelfLife: (product.shelfLife || '').trim() || inferShelfLife(product),
    nutrientContent,
    modelName: product.name,
    netQuantity: product.packageSize,
    ingredients: (product.ingredients || '').trim() || backLabelInfo?.ingredients || 'See pack label',
    storage: backLabelInfo?.storage || 'Store in a cool, dry place away from sunlight.',
    countryOfOrigin: inferCountryOfOrigin(product),
  };
}
