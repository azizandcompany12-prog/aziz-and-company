import { Product } from '../types';

const SYNONYMS: Record<string, string[]> = {
  cashew: ['kaju', 'cashew', 'cashews', 'w320', 'w-320'],
  almond: ['badam', 'almond', 'almonds', 'giri', 'mamda', 'mamra'],
  pistachio: ['pista', 'pistachio', 'pistachios'],
  dates: ['khajoor', 'khajur', 'date', 'dates', 'medjool'],
  raisins: ['kishmish', 'kush mish', 'kismis', 'raisin', 'raisins', 'munaqa', 'munakka'],
  walnut: ['akhroot', 'akhrot', 'walnut', 'walnuts'],
  fig: ['anjeer', 'anjir', 'fig', 'figs'],
  makhana: ['makhana', 'phool makhana', 'lotus seed'],
  apricot: ['qurbani', 'khubani', 'apricot'],
  basmati: ['basmati', '1121', 'biryani rice', 'xxl rice', 'abaida', 'kedia', 'al noori', 'veda gold'],
  rice: ['chawal', 'rice', 'chaval', 'golden green'],
  atta: ['atta', 'aata', 'wheat flour', 'chakki', 'sharbati', 'ghew', 'gehu', 'ashirwad', 'aashirvaad', 'rar'],
  maida: ['maida', 'all purpose', 'all-purpose', 'refined flour', 'shalimar'],
  besan: ['besan', 'basan', 'gram flour'],
  jawari: ['jawari', 'jowar', 'sorghum'],
  bajra: ['bajra', 'pearl millet'],
  ragi: ['raghi', 'ragi', 'nachni'],
  ghee: ['ghee', 'desi ghee', 'cow ghee', 'dalda'],
  oil: ['oil', 'gold drop', 'healthy heart', 'parachute', 'sunflower', 'cooking oil'],
  saffron: ['kesar', 'zafran', 'zaffran', 'saffron', 'minar'],
  cardamom: ['elaichi', 'elichi', 'ilachi', 'cardamom', 'green cardamom'],
  cumin: ['jeera', 'zeera', 'jira', 'cumin', 'shah zeera'],
  clove: ['laung', 'clove', 'cloves'],
  cinnamon: ['dalchini', 'cinnamon'],
  pepper: ['kali mirchi', 'black pepper', 'white pepper', 'white paper'],
  turmeric: ['haldi', 'turmeric'],
  coriander: ['dhaniya', 'coriander'],
  chilli: ['mirchi', 'chilli', 'swastik', 'kashmiri'],
  ginger: ['sont', 'sonth', 'dry ginger', 'adrak'],
  fennel: ['souf', 'saunf', 'fennel'],
  carom: ['ajwan', 'ajwain'],
  fenugreek: ['mathi', 'methi'],
  mustard: ['rai', 'sarson', 'mustard'],
  sesame: ['til', 'sesame'],
  peanut: ['phali', 'mungfali', 'moongfali', 'peanut', 'groundnut'],
  coconut: ['khopra', 'coconut', 'copra'],
  poppy: ['khash kas', 'khus khus', 'poppy'],
  toor: ['toor', 'tur', 'tuwar', 'arhar', 'pigeon pea'],
  masoor: ['masoor', 'red lentil'],
  chana: ['chana', 'gram', 'kabuli', 'phula chana'],
  moong: ['moong', 'mung', 'hari moong'],
  urad: ['mash', 'urad', 'gindu mash'],
  lobia: ['lobha', 'lobia', 'cowpea'],
  salt: ['salt', 'namak', 'tata', 'pink salt', 'mota salt'],
  sugar: ['cheeni', 'chini', 'shakkar', 'shakar', 'sugar', 'misri'],
  tea: ['patti', 'tea', 'chai', 'red label', 'red lable', 'lasa', 'ispahani', 'heivata'],
  oats: ['ots', 'oats', 'saffola', 'safola'],
  maggi: ['maggie', 'maggi', 'noodles', 'nodels'],
};

function expandTokens(text: string): Set<string> {
  const normalized = text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ');
  const tokens = new Set(normalized.split(/\s+/).filter((t) => t.length >= 2));

  for (const [canonical, words] of Object.entries(SYNONYMS)) {
    if (words.some((w) => normalized.includes(w))) {
      tokens.add(canonical);
    }
  }
  return tokens;
}

export function findBestProductMatch(
  scannedName: string,
  unit: string,
  quantity: number,
  catalog: Product[]
): Product | null {
  const nameLower = scannedName.toLowerCase().trim();
  if (!nameLower) return null;

  const queryTokens = expandTokens(nameLower);
  const prefersBulk =
    unit === 'bag' ||
    unit === 'tin' ||
    unit === 'box' ||
    (unit === 'kg' && quantity >= 10) ||
    (unit === 'L' && quantity >= 10) ||
    nameLower.includes('25kg') ||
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
      product.origin ?? '',
      product.category.replace('-', ' '),
    ].join(' ');
    const targetTokens = expandTokens(targetText);

    let score = 0;
    for (const token of queryTokens) {
      if (targetTokens.has(token)) {
        score += token.length >= 4 ? 3 : 2;
      }
    }

    // Bonus for exact phrase match
    if (
      product.shortName &&
      nameLower.includes(product.shortName.toLowerCase().split('(')[0].trim())
    ) {
      score += 4;
    }

    // Prefer retail vs bulk depending on unit/quantity
    if (score > 0) {
      if (prefersBulk && product.isBulk) score += 2;
      if (!prefersBulk && !product.isBulk) score += 2;
      if (!prefersBulk && product.bestSeller) score += 0.5;
    }

    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  }

  return bestScore >= 3 ? bestProduct : null;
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
