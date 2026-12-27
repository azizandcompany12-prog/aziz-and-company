import { Product } from '../types';

/**
 * Rich, zero-download offline grocery matcher covering English, Hindi, Urdu,
 * Hyderabadi, and Telugu aliases plus common voice/OCR misspellings.
 * Also matches requested pack sizes (250g, 500g, 1kg, 5L, 10kg, 15L, 26kg).
 */
const SYNONYMS: Record<string, string[]> = {
  // Dry fruits, nuts & seeds
  cashew: ['kaju', 'kajo', 'kaaju', 'cashew', 'cashews', 'w320', 'w-320', 'jeedipappu', 'kaju tukda', 'cashew split'],
  almond: ['badam', 'badaam', 'badami', 'almond', 'almonds', 'giri', 'mamda', 'mamra'],
  pistachio: ['pista', 'pishta', 'pistachio', 'pistachios', 'irani pista'],
  dates: ['khajoor', 'khajur', 'kajoor', 'date', 'dates', 'medjool', 'kharjuram'],
  raisins: ['kishmish', 'kush mish', 'kismis', 'kishmis', 'raisin', 'raisins', 'munaqa', 'munakka', 'draaksha', 'draksha'],
  walnut: ['akhroot', 'akhrot', 'akrot', 'walnut', 'walnuts'],
  fig: ['anjeer', 'anjir', 'fig', 'figs'],
  makhana: ['makhana', 'phool makhana', 'lotus seed', 'fox nut', 'foxnut', 'fox nuts'],
  apricot: ['qurbani', 'khubani', 'khurbani', 'apricot', 'apricots'],
  gond: ['gond', 'goan', 'edible gum', 'gum'],
  flax: ['alsi', 'flax', 'flaxseed', 'flax seed', 'linseed'],

  // Rice, flours, millets & grains
  basmati: ['basmati', 'baasmati', '1121', 'biryani rice', 'xxl rice', 'xxxl rice', 'abaida', 'abida', 'kedia', 'al noori', 'veda gold', 'golden grain'],
  rice: ['chawal', 'rice', 'chaval', 'biyyam', 'golden green', 'hmt'],
  atta: ['atta', 'aata', 'wheat flour', 'chakki', 'sharbati', 'ghew', 'gehu', 'ashirwad', 'aashirvaad', 'ashirvaad', 'rar', 'bombay atta'],
  maida: ['maida', 'meda', 'all purpose', 'all-purpose', 'refined flour', 'shalimar'],
  besan: ['besan', 'basan', 'gram flour', 'senagapindi'],
  sooji: ['sooji', 'suji', 'rawa', 'rava', 'semolina', 'upma rawa', 'haleem rawa', 'dalia'],
  idli_rawa: ['idli rawa', 'idly rawa', 'idli rava'],
  poha: ['poha', 'pohe', 'avalakki', 'atukulu', 'flattened rice', 'chivda'],
  murmura: ['murmura', 'murmure', 'puffed rice', 'maramaralu'],
  sabudana: ['sabudana', 'sabun dana', 'sabu dana', 'sago', 'saggubiyyam'],
  jawari: ['jawari', 'jowar', 'jonna', 'sorghum'],
  bajra: ['bajra', 'sajja', 'pearl millet'],
  ragi: ['raghi', 'ragi', 'nachni'],
  barley: ['barley', 'barli', 'jaw', 'jau'],
  cornflour: ['corn flour', 'cornflour', 'corn starch', 'cornstarch', 'ararot'],
  custard: ['custard', 'custard powder'],

  // Oils & ghee
  ghee: ['ghee', 'ghi', 'desi ghee', 'cow ghee', 'dalda', 'vanaspati', 'neyyi', 'murugan'],
  oil: ['oil', 'tel', 'tail', 'nune', 'gold drop', 'healthy heart', 'parachute', 'sunflower', 'cooking oil', 'refined oil'],

  // Spices, whole garam masala & herbs
  saffron: ['kesar', 'zafran', 'zaffran', 'saffron', 'minar', 'kashmiri kesar'],
  cardamom: ['elaichi', 'elichi', 'ilachi', 'elaiche', 'cardamom', 'green cardamom', 'yalukalu', 'choti elaichi'],
  cumin: ['jeera', 'zeera', 'jira', 'zeera powder', 'cumin', 'shah zeera', 'shahi jeera', 'jilakara'],
  clove: ['laung', 'long', 'lavang', 'lavangam', 'clove', 'cloves'],
  cinnamon: ['dalchini', 'daalchini', 'chekka', 'cinnamon'],
  pepper: ['kali mirchi', 'kali mirch', 'kalimirch', 'black pepper', 'white pepper', 'white paper', 'miriyalu'],
  turmeric: ['haldi', 'haldhi', 'turmeric', 'tumeric', 'pasupu'],
  coriander: ['dhaniya', 'dhania', 'coriander', 'corriander', 'dhaniyalu', 'sukha dhaniya'],
  chilli: ['mirchi', 'mirch', 'lal mirch', 'red chilli', 'chilli', 'chili', 'swastik', 'kashmiri mirchi', 'sukhi mirchi', 'mirapakaya'],
  ginger: ['sont', 'sonth', 'dry ginger', 'adrak', 'allam'],
  garlic_paste: ['adrak lahsun', 'adrak lehsun', 'ginger garlic', 'gg paste', 'swagat'],
  fennel: ['souf', 'saunf', 'sauf', 'fennel', 'sompu'],
  carom: ['ajwan', 'ajwain', 'vamu', 'carom'],
  fenugreek: ['mathi', 'methi', 'menthulu', 'fenugreek'],
  mustard: ['rai', 'sarson', 'aavalu', 'mustard'],
  sesame: ['til', 'tell', 'nuvvulu', 'sesame'],
  kalonji: ['kalonji', 'kalonjee', 'nigella', 'onion seed', 'mangrail'],
  bayleaf: ['tez patta', 'tej patta', 'tejpatta', 'bay leaf', 'bayleaf'],
  nutmeg: ['jaiphal', 'jauz', 'javitri', 'javtri', 'nutmeg', 'mace'],
  stone_flower: ['bhojwar', 'dagad phool', 'stone flower', 'pathar phool'],
  cubeb: ['kabab chini', 'kababchini', 'cubeb'],
  poppy: ['khash kas', 'khus khus', 'khas khas', 'poppy', 'gasagasalu'],
  potli: ['potli', 'potli masala', 'biryani masala', 'badshah'],
  ajinomoto: ['ajinomoto', 'tasting powder', 'aji no moto', 'msg'],
  masala_chicken: ['chicken masala', 'murgh masala'],
  masala_mutton: ['mutton masala', 'gosht masala'],
  masala_chaat: ['chaat masala', 'chat masala'],
  masala_chhole: ['chhole masala', 'chole masala', 'chana masala'],
  masala_tandoori: ['tandoori masala', 'tandoori'],
  masala_fish: ['fish masala', 'machli masala'],

  // Nuts, coconut, salt & sugar
  peanut: ['phali', 'mungfali', 'moongfali', 'shengdana', 'peanut', 'peanuts', 'groundnut', 'palli'],
  coconut: ['khopra', 'kopra', 'copra', 'coconut', 'kobbari', 'nariyal'],
  salt: ['salt', 'namak', 'tata', 'pink salt', 'sendha', 'rock salt', 'mota salt', 'uppu'],
  sugar: ['cheeni', 'chini', 'shakkar', 'shakar', 'sugar', 'misri', 'mishri', 'panchadara'],

  // Pulses & dals
  toor: ['toor', 'tur', 'tuwar', 'arhar', 'pigeon pea', 'kandi pappu'],
  masoor: ['masoor', 'masur', 'red lentil'],
  chana: ['chana', 'channa', 'gram', 'kabuli', 'phula chana', 'roasted chana', 'kacha chana', 'senaga'],
  moong: ['moong', 'mung', 'hari moong', 'pesara'],
  urad: ['mash', 'urad', 'gindu mash', 'minapa'],
  lobia: ['lobha', 'lobia', 'cowpea', 'black eyed pea'],
  rajma: ['rajma', 'rajmah', 'kidney bean', 'kidney beans'],
  peas: ['batana', 'vatana', 'dried pea', 'dried peas', 'safed matar'],

  // Tea, noodles, packaged & pantry
  tea: ['patti', 'chai patti', 'tea', 'chai', 'red label', 'red lable', 'lasa', 'ispahani', 'heivata', 'assam'],
  oats: ['ots', 'oats', 'saffola', 'safola'],
  maggi: ['maggie', 'maggi', 'noodles', 'nodels', 'hakka', 'pasta', 'macaroni', 'penne'],
  baking_powder: ['baking powder'],
  baking_soda: ['baking soda', 'meetha soda', 'mitha soda', 'cooking soda'],
  citric: ['lemon salt', 'citric acid', 'tatri', 'nimbu phool'],
  vinegar: ['vinegar', 'sirka'],
  soya: ['soya sauce', 'soy sauce'],
  chilli_sauce: ['red chilli sauce', 'green chilli sauce', 'chilli sauce'],
  ketchup: ['ketchup', 'tomato sauce', 'del monte'],
  mayo: ['mayo', 'mayonnaise', 'maayonise'],
  milkmaid: ['milkmaid', 'condensed milk', 'milk maida', 'nestle'],
  jam: ['jam', 'kissan', 'fruit jam'],
  pickle: ['pickle', 'achar', 'achaar', 'mango pickle'],
  papad: ['papad', 'pappadam', 'appalam', 'bajrang'],
  fryums: ['fryums', 'fryum', 'bati', 'baat'],
  gulab_jamun: ['gulab jamun', 'gulabjamun'],
  nutella: ['nutella', 'chocolate spread'],
  peanut_butter: ['peanut butter'],
  mukhwas: ['mukhwas', 'mukwas', 'sukmuk'],
  food_color: ['food color', 'food colour', 'rang', 'rasbari', 'bush color', 'yellow color', 'red color'],
  vanilla: ['vanilla', 'vanilla essence'],
  silver_leaf: ['waraq', 'varak', 'silver leaf', 'chandi waraq'],
  popcorn: ['popcorn', 'makka', 'maize'],
  mango_pulp: ['mango pulp', 'alphonso'],
  pineapple: ['pineapple', 'pineapple slice'],
  fruit_cocktail: ['fruit cocktail', 'mix fruit', 'golden crown'],
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'pack', 'packet', 'piece', 'pieces', 'pcs',
  'loose', 'premium', 'quality', 'fresh', 'pure', 'new', 'best', 'no', 'of',
  'kg', 'gm', 'gms', 'gram', 'grams', 'ltr', 'liter', 'litre', 'ml', 'bag', 'tin', 'box',
  'aur', 'bhi', 'chahiye', 'dena', 'laao', 'lao',
]);

// Escape regex special characters for safe word-boundary matching
function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasPhrase(normalizedText: string, phrase: string): boolean {
  if (!phrase) return false;
  // Use word boundaries so short aliases like "til", "no", "gram" never match inside unrelated words
  const re = new RegExp(`(?:^|\\s)${escapeRegex(phrase)}(?:$|\\s)`);
  return re.test(normalizedText);
}

function expandTokens(text: string): { rawTokens: string[]; canonicalTokens: Set<string>; normalized: string } {
  const normalized = normalizeText(text);
  const rawTokens = normalized
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  const canonicalTokens = new Set<string>(rawTokens);

  for (const [canonical, words] of Object.entries(SYNONYMS)) {
    for (const w of words) {
      if (hasPhrase(normalized, w)) {
        canonicalTokens.add(canonical);
        break;
      }
    }
  }

  return { rawTokens, canonicalTokens, normalized };
}

/**
 * Lightweight bounded Levenshtein distance for catching small typos
 * ("tumeric" -> "turmeric", "corriander" -> "coriander", "basmti" -> "basmati").
 */
function isCloseSpelling(a: string, b: string): boolean {
  if (a === b) return true;
  const maxDist = Math.min(a.length, b.length) >= 6 ? 2 : 1;
  if (Math.min(a.length, b.length) < 4) return false;
  if (Math.abs(a.length - b.length) > maxDist) return false;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > maxDist) return false;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length] <= maxDist;
}

/**
 * Extract requested pack size in grams (or ml) so "badam 250g" prefers
 * "Badam (Almond) (250 g)" over the 1 kg pack.
 */
function getComparableGrams(quantity: number, unit: string, text: string): number | null {
  const lower = text.toLowerCase();
  const explicitMatch = lower.match(/\b(\d+(?:\.\d+)?)\s*(kg|g|gm|gms|l|lt|ltr|ml)\b/);
  if (explicitMatch) {
    const val = Number(explicitMatch[1]);
    const u = explicitMatch[2];
    if (!Number.isFinite(val) || val <= 0) return null;
    if (u === 'kg' || u === 'l' || u === 'lt' || u === 'ltr') return Math.round(val * 1000);
    return Math.round(val);
  }
  if (unit === 'kg' || unit === 'L') return Math.round(quantity * 1000);
  if (unit === 'g' || unit === 'ml') return Math.round(quantity);
  return null;
}

export function findBestProductMatch(
  scannedName: string,
  unit: string,
  quantity: number,
  catalog: Product[]
): Product | null {
  const nameLower = scannedName.toLowerCase().trim();
  if (!nameLower) return null;

  const query = expandTokens(nameLower);
  const requestedGrams = getComparableGrams(quantity, unit, nameLower);
  const prefersBulk =
    unit === 'bag' ||
    unit === 'tin' ||
    unit === 'box' ||
    (unit === 'kg' && quantity >= 10) ||
    (unit === 'L' && quantity >= 10) ||
    nameLower.includes('25kg') ||
    nameLower.includes('26kg') ||
    nameLower.includes('15l') ||
    nameLower.includes('50kg') ||
    nameLower.includes('10kg') ||
    nameLower.includes('bulk') ||
    nameLower.includes('sack') ||
    nameLower.includes('tin');

  let bestProduct: Product | null = null;
  let bestScore = 0;

  for (const product of catalog) {
    if (product.pricePending) continue;

    const targetText = [
      product.name,
      product.shortName ?? '',
      product.subtitle ?? '',
      product.regionalName ?? '',
      product.brand ?? '',
      product.origin ?? '',
      product.category.replace('-', ' '),
    ].join(' ');
    const target = expandTokens(targetText);

    let score = 0;

    // 1. Canonical & exact token matches
    for (const token of query.canonicalTokens) {
      if (target.canonicalTokens.has(token)) {
        score += token.length >= 4 ? 3 : 2;
      }
    }

    // 2. Fuzzy typo tolerance (only if raw token didn't already match directly)
    for (const qTok of query.rawTokens) {
      if (target.canonicalTokens.has(qTok)) continue;
      if (target.rawTokens.some((tTok) => isCloseSpelling(qTok, tTok))) {
        score += 2.2;
      }
    }

    // 3. Exact phrase bonus on shortName
    if (product.shortName) {
      const baseShort = normalizeText(product.shortName.split('(')[0]);
      if (baseShort && hasPhrase(query.normalized, baseShort)) {
        score += 4;
      }
    }

    // 4. Boost matching pack size variant (e.g. 250 g / 500 g / 1 kg / 5 L / 15 L)
    if (score > 0 && requestedGrams !== null) {
      const productGrams = getComparableGrams(1, 'pcs', `${product.name} ${product.packageSize ?? ''} ${product.unit ?? ''}`);
      if (productGrams !== null && Math.abs(productGrams - requestedGrams) <= 5) {
        score += 3.5;
      }
    }

    // 5. Prefer retail vs bulk depending on unit/quantity
    if (score > 0) {
      if (prefersBulk && product.isBulk) score += 2;
      if (!prefersBulk && !product.isBulk) score += 2;
      if (!prefersBulk && product.bestSeller) score += 0.5;
      // Slight preference for in-stock items when scores tie
      if (product.inStock !== false) score += 0.2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  }

  return bestScore >= 2.8 ? bestProduct : null;
}

export function formatScannedListText(
  items: { name: string; quantity: number; unit: string; notes?: string; checked: boolean }[]
): string {
  const checked = items.filter((i) => i.checked && i.name.trim());
  if (checked.length === 0) return '';
  return checked
    .map((item) => {
      const note = item.notes?.trim() ? ` (${item.notes.trim()})` : '';
      return `• ${item.name.trim()} — ${item.quantity} ${item.unit}${note}`;
    })
    .join('\n');
}

/**
 * Smart storefront search scoring used by BOTH the Header live dropdown and
 * the full Shop grid so search behaves identically everywhere.
 *
 * Priorities (highest first):
 * 1. Exact product name / shortName / regionalName match
 * 2. Name starts with query or contains exact phrase
 * 3. Every query word matches name, regionalName, brand, subtitle, or canonical alias
 * 4. Typo-tolerant fuzzy match ("tumeric" -> Turmeric, "almod" -> Almond, "basmti" -> Basmati)
 * 5. Pack-size match ("badam 250g", "oil 5l", "25kg")
 *
 * Description-only mentions are intentionally penalized/suppressed when stronger
 * title/alias matches exist, so searching "oil" never mixes in spice packets.
 */
function expandQueryAliases(rawToken: string): Set<string> {
  const matches = new Set<string>([rawToken]);
  for (const [canonical, words] of Object.entries(SYNONYMS)) {
    if (
      canonical === rawToken ||
      words.some((w) => w === rawToken || (rawToken.length >= 4 && isCloseSpelling(rawToken, w.split(' ')[0]) && !w.includes(' ')))
    ) {
      matches.add(canonical);
    }
  }
  return matches;
}

export function scoreProductSearch(product: Product, rawQuery: string): { score: number; isPrimary: boolean } {
  const qNorm = normalizeText(rawQuery);
  if (!qNorm) return { score: 0, isPrimary: false };

  const titleNorm = normalizeText(`${product.shortName ?? ''} ${product.name}`).replace(/^oil\s+/, '');
  const regionalNorm = normalizeText(product.regionalName ?? '');
  const metaNorm = normalizeText(`${product.brand ?? ''} ${product.subtitle ?? ''} ${product.origin ?? ''} ${product.packageSize ?? ''} ${product.unit ?? ''} ${product.category.replace('-', ' ')}`);
  const descNorm = normalizeText(product.description ?? '');

  // Strip trailing size/qty hints out of title comparison only for exact base checks
  const baseName = normalizeText((product.shortName || product.name).split('(')[0]).replace(/^oil\s+/, '');
  const primaryText = `${titleNorm} ${regionalNorm}`.trim();
  const secondaryText = `${primaryText} ${metaNorm}`.trim();

  const qRawTokens = qNorm.split(/\s+/).filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  // Preserve single-letter/digit tokens like "5", "1", "l" if the user explicitly typed a size
  const qAllTokens = qNorm.split(/\s+/).filter((t) => t.length >= 1);
  const queryTokens = qRawTokens.length > 0 ? qRawTokens : qAllTokens;

  const titleTokens = primaryText.split(/\s+/).filter((t) => t.length >= 2);
  const metaTokens = metaNorm.split(/\s+/).filter((t) => t.length >= 2);
  const descTokens = descNorm.split(/\s+/).filter((t) => t.length >= 2);

  // Build canonical sets for title/meta (guard "kabab chini" so it never matches sugar)
  const primaryForAlias = primaryText.replace(/\bkabab chini\b/g, 'kababchini');
  const secondaryForAlias = secondaryText.replace(/\bkabab chini\b/g, 'kababchini');
  const primaryCanonical = new Set<string>(titleTokens);
  const metaCanonical = new Set<string>(metaTokens);
  for (const [canonical, words] of Object.entries(SYNONYMS)) {
    if (words.some((w) => !/^\d+$/.test(w) && hasPhrase(primaryForAlias, w))) primaryCanonical.add(canonical);
    if (words.some((w) => !/^\d+$/.test(w) && hasPhrase(secondaryForAlias, w))) metaCanonical.add(canonical);
  }

  let score = 0;
  let isPrimary = false;

  // 1. Exact full phrase matches on title / baseName
  if (baseName === qNorm || normalizeText(product.name) === qNorm) {
    score += 120;
    isPrimary = true;
  } else if (baseName.startsWith(qNorm) || titleNorm.startsWith(qNorm)) {
    score += 80;
    isPrimary = true;
  } else if (hasPhrase(primaryText, qNorm)) {
    score += 60;
    isPrimary = true;
  } else if (primaryText.includes(qNorm) && qNorm.length >= 3) {
    score += 40;
    isPrimary = true;
  } else if (hasPhrase(secondaryText, qNorm)) {
    score += 22;
    isPrimary = true;
  }

  // Also check full-phrase alias (e.g., "red chilli sauce", "phool makhana", "ginger garlic")
  for (const [canonical, words] of Object.entries(SYNONYMS)) {
    if (words.some((w) => w === qNorm || (qNorm.includes(' ') && hasPhrase(qNorm, w)))) {
      if (primaryCanonical.has(canonical)) {
        score += 55;
        isPrimary = true;
      } else if (metaCanonical.has(canonical)) {
        score += 28;
        isPrimary = true;
      }
    }
  }

  // 2. Per-token scoring (handles multi-word queries + typos + Hindi/Urdu/Telugu aliases)
  let matchedTokenCount = 0;
  for (const tok of queryTokens) {
    let tokScore = 0;
    let tokPrimary = false;

    const isNumericToken = /^\d+$/.test(tok);
    const tokAliases = isNumericToken ? new Set<string>([tok]) : expandQueryAliases(tok);

    // Exact word in title/regionalName
    if (titleTokens.includes(tok)) {
      tokScore = isNumericToken ? 36 : 24;
      tokPrimary = true;
    } else if (tok.length >= 3 && !isNumericToken && titleTokens.some((t) => t.startsWith(tok))) {
      tokScore = 18;
      tokPrimary = true;
    } else if (!isNumericToken && [...tokAliases].some((a) => primaryCanonical.has(a))) {
      tokScore = 20;
      tokPrimary = true;
    } else if (metaTokens.includes(tok)) {
      tokScore = isNumericToken ? 20 : 12;
      tokPrimary = true;
    } else if (tok.length >= 3 && !isNumericToken && metaTokens.some((t) => t.startsWith(tok))) {
      tokScore = 9;
      tokPrimary = true;
    } else if (!isNumericToken && [...tokAliases].some((a) => metaCanonical.has(a))) {
      tokScore = 11;
      tokPrimary = true;
    } else if (!isNumericToken && tok.length >= 4 && titleTokens.some((t) => isCloseSpelling(tok, t))) {
      // Typo in title word ("tumeric" -> "turmeric", "almod" -> "almond")
      tokScore = 14;
      tokPrimary = true;
    } else if (!isNumericToken && tok.length >= 4 && metaTokens.some((t) => isCloseSpelling(tok, t))) {
      tokScore = 8;
      tokPrimary = true;
    } else if (tok.length >= 3 && (descTokens.includes(tok) || hasPhrase(descNorm, tok))) {
      // Very low score for description-only mention so it never outranks real products
      tokScore = 2.5;
    }

    if (tokScore > 0) {
      matchedTokenCount += 1;
      score += tokScore;
      if (tokPrimary) isPrimary = true;
    }
  }

  // Reward matching EVERY word in a multi-word query (e.g. "basmati 1121", "badam 250g")
  if (queryTokens.length >= 2) {
    if (matchedTokenCount === queryTokens.length) {
      score += 30;
    } else if (matchedTokenCount === 0) {
      return { score: 0, isPrimary: false };
    } else {
      // Slightly demote partial matches on multi-word queries
      score *= 0.65;
    }
  } else if (matchedTokenCount === 0 && score === 0) {
    return { score: 0, isPrimary: false };
  }

  // 3. Explicit pack size boost (e.g. "250g", "500 g", "5l", "15 l", "25kg")
  const reqGrams = getComparableGrams(1, 'pcs', rawQuery);
  if (score > 0 && reqGrams !== null) {
    const prodGrams = getComparableGrams(1, 'pcs', `${product.name} ${product.packageSize ?? ''} ${product.unit ?? ''}`);
    if (prodGrams !== null && Math.abs(prodGrams - reqGrams) <= 5) {
      score += 22;
      isPrimary = true;
    }
  }

  // 4. Tie-breakers: retail first (unless query asks for bulk/tin/sack/kg>=10), in-stock, best sellers
  if (score > 0) {
    const wantsBulk = /\b(bulk|sack|bori|tin|25kg|26kg|50kg|15l|wedding|event)\b/i.test(rawQuery);
    if (wantsBulk && product.isBulk) score += 18;
    if (!wantsBulk && !product.isBulk) score += 14;
    if (product.inStock !== false) score += 1.5;
    if (product.bestSeller) score += 0.8;
  }

  return { score, isPrimary };
}

export function rankSearchResults(products: Product[], rawQuery: string): Product[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return products;

  const scored: { product: Product; score: number; isPrimary: boolean }[] = [];
  for (const product of products) {
    const { score, isPrimary } = scoreProductSearch(product, trimmed);
    if (score >= 2.5) {
      scored.push({ product, score, isPrimary });
    }
  }

  // If we have genuine title/regional/alias/meta matches, filter out weak description-only noise
  const hasPrimary = scored.some((entry) => entry.isPrimary && entry.score >= 10);
  const filtered = hasPrimary
    ? scored.filter((entry) => entry.isPrimary)
    : scored;

  filtered.sort((a, b) => b.score - a.score);
  return filtered.map((entry) => entry.product);
}

