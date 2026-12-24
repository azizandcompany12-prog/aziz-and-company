import { Product, ProductCategory } from '../types';

export type CatalogFilter = ProductCategory | 'rice';

export type FunctionGroup = 'rice' | 'oil-ghee' | 'spices' | 'dry-fruits' | 'fruits-drinks' | 'kitchen';

export function isRetailRiceItem(p: Product): boolean {
  if (p.isBulk) return false;
  const id = (p.id || '').toLowerCase();
  const name = (p.name || '').toLowerCase();
  if (id.includes('poha') || id.includes('murmura') || name.includes('flattened') || name.includes('puffed')) {
    return false;
  }
  return id.includes('rice') || /\brice\b/.test(name);
}

export function isTeaItem(p: Product): boolean {
  const id = (p.id || '').toLowerCase();
  const name = (p.name || '').toLowerCase();
  return id.includes('tea') || id.includes('patti') || /\b(tea|chai|patti)\b/.test(name);
}

export function isDalItem(p: Product): boolean {
  const id = (p.id || '').toLowerCase();
  const name = (p.name || '').toLowerCase();
  return /\b(dal|tuwar|toor|masoor|chana|moong|mash|urad|rajma|lobha|lobia|batana)\b/.test(id) ||
    /\b(dal|lentil|chickpea|kidney)\b/.test(name);
}

export function getFunctionGroup(p: Product): FunctionGroup {
  const id = (p.id || '').toLowerCase();
  const name = (p.name || '').toLowerCase();
  if (id.includes('grain') || id.includes('abida') || id.includes('basmati') || /\brice\b/.test(name)) return 'rice';
  if (id.includes('oil') || id.includes('ghee')) return 'oil-ghee';
  if (id.includes('zeera') || id.includes('dalchini') || id.includes('elaichi') || id.includes('laung')) return 'spices';
  if (id.includes('kaju') || id.includes('badam') || id.includes('qurbani') || id.includes('pista')) return 'dry-fruits';
  if (id.includes('fruit') || id.includes('pineapple') || id.includes('mango') || id.includes('crush')) return 'fruits-drinks';
  return 'kitchen';
}

const FUNCTION_GROUP_RANK: Record<FunctionGroup, number> = {
  'rice': 0,
  'oil-ghee': 1,
  'spices': 2,
  'dry-fruits': 3,
  'fruits-drinks': 4,
  'kitchen': 5
};

/** Sort Function/Bulk items so Rice brands appear first, then Oil & Ghee, then remaining categories. */
export function sortFunctionProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) => {
    const rankDiff = FUNCTION_GROUP_RANK[getFunctionGroup(a)] - FUNCTION_GROUP_RANK[getFunctionGroup(b)];
    return rankDiff;
  });
}

/** Sort Tea items to the top of Pantry & Tea shelf. */
export function sortPantryWithTeaFirst(products: Product[]): Product[] {
  return [...products].sort((a, b) => Number(isTeaItem(b)) - Number(isTeaItem(a)));
}

/** Sort Dal items to the top of Dals & Staples shelf. */
export function sortPulsesWithDalFirst(products: Product[]): Product[] {
  return [...products].sort((a, b) => Number(isDalItem(b)) - Number(isDalItem(a)));
}
