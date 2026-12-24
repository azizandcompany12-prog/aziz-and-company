import { Product } from '../types';

export interface VariantOption {
  product: Product;
  label: string;
}

export interface GroupedProductEntry {
  groupKey: string;
  displayTitle: string;
  variants: VariantOption[];
}

interface VariantGroupDef {
  key: string;
  displayTitle: string;
  members: { id: string; label: string }[];
}

/**
 * Same-product multi-pack groups shown as 1 combined card where the customer
 * picks the pack size (e.g., Aashirvaad Atta 5 kg / 10 kg).
 * Individual Product rows stay untouched in products.ts and Supabase so all
 * owner overrides, photos, descriptions, carts & order history keep working.
 */
const VARIANT_GROUPS: VariantGroupDef[] = [
  {
    key: 'group-aashirvaad-atta',
    displayTitle: 'Aashirvaad Atta MP Superior',
    members: [
      { id: 'aashirvaad-atta-5kg', label: '5 kg' },
      { id: 'aashirvaad-atta-10kg', label: '10 kg' },
    ],
  },
  {
    key: 'group-rar-atta',
    displayTitle: 'RAR Atta',
    members: [
      { id: 'loose-atta-rar-1kg', label: '1 kg' },
      { id: 'rar-atta-5kg', label: '5 kg' },
      { id: 'rar-atta-10kg', label: '10 kg' },
    ],
  },
  {
    key: 'group-gold-drop-oil',
    displayTitle: 'Gold Drop Refined Oil',
    members: [
      { id: 'gold-drop-1l', label: '1 L' },
      { id: 'gold-drop-5l', label: '5 L' },
    ],
  },
  {
    key: 'group-healthy-heart-oil',
    displayTitle: 'Healthy Heart Oil',
    members: [
      { id: 'healthy-heart-1l', label: '1 L' },
      { id: 'healthy-heart-5l', label: '5 L' },
    ],
  },
  {
    key: 'group-dalda-ghee',
    displayTitle: 'Dalda Ghee',
    members: [
      { id: 'dalda-ghee-250g', label: '250 g' },
      { id: 'dalda-ghee-500g', label: '500 g' },
      { id: 'dalda-ghee-1kg', label: '1 kg' },
    ],
  },
  {
    key: 'group-parachute-oil',
    displayTitle: 'Parachute Coconut Oil',
    members: [
      { id: 'parachute-oil-medium', label: 'Medium' },
      { id: 'parachute-oil-large', label: 'Large' },
    ],
  },
  {
    key: 'group-adrak-lahsun-paste',
    displayTitle: 'Adrak Lahsun Paste',
    members: [
      { id: 'adrak-lahsun-small', label: 'Small' },
      { id: 'adrak-lahsun-large', label: 'Large' },
    ],
  },
  {
    key: 'group-badshah-chicken',
    displayTitle: 'Badshah Chicken Masala',
    members: [
      { id: 'badshah-chicken-small', label: 'Small' },
      { id: 'badshah-chicken-large', label: 'Large' },
    ],
  },
  {
    key: 'group-badshah-chaat',
    displayTitle: 'Badshah Chaat Masala',
    members: [
      { id: 'badshah-chaat-small', label: 'Small' },
      { id: 'badshah-chaat-large', label: 'Large' },
    ],
  },
  {
    key: 'group-badshah-mutton',
    displayTitle: 'Badshah Mutton Masala',
    members: [
      { id: 'badshah-mutton-small', label: 'Small' },
      { id: 'badshah-mutton-large', label: 'Large' },
    ],
  },
  {
    key: 'group-saffola-plain-oats',
    displayTitle: 'Saffola Plain Oats',
    members: [
      { id: 'saffola-plain-oats-500g', label: '500 g' },
      { id: 'saffola-plain-oats-1kg', label: '1 kg' },
    ],
  },
  {
    key: 'group-nutella-spread',
    displayTitle: 'Nutella Spread',
    members: [
      { id: 'nutella-small', label: 'Medium' },
      { id: 'nutella-large', label: 'Large' },
    ],
  },
  {
    key: 'group-vinegar',
    displayTitle: 'Vinegar',
    members: [
      { id: 'vinegar-small', label: 'Small' },
      { id: 'vinegar-large', label: 'Large' },
    ],
  },
];

const PRODUCT_ID_TO_GROUP = new Map<string, VariantGroupDef>();
for (const group of VARIANT_GROUPS) {
  for (const m of group.members) {
    PRODUCT_ID_TO_GROUP.set(m.id, group);
  }
}

/**
 * Collapses products belonging to the same multi-size family into 1 card entry,
 * preserving shelf ordering based on each group's first visible item.
 */
export function groupProductsByVariant(products: Product[]): GroupedProductEntry[] {
  const byId = new Map<string, Product>();
  for (const p of products) byId.set(p.id, p);

  const seenGroups = new Set<string>();
  const result: GroupedProductEntry[] = [];

  for (const p of products) {
    const groupDef = PRODUCT_ID_TO_GROUP.get(p.id);
    if (!groupDef) {
      result.push({
        groupKey: p.id,
        displayTitle: p.shortName || p.name,
        variants: [{ product: p, label: p.packageSize }],
      });
      continue;
    }

    if (seenGroups.has(groupDef.key)) continue;
    seenGroups.add(groupDef.key);

    const availableVariants: VariantOption[] = [];
    for (const member of groupDef.members) {
      const match = byId.get(member.id);
      if (match) {
        availableVariants.push({ product: match, label: member.label });
      }
    }

    if (availableVariants.length > 0) {
      result.push({
        groupKey: groupDef.key,
        displayTitle: groupDef.displayTitle,
        variants: availableVariants,
      });
    }
  }

  return result;
}

/**
 * Returns all pack-size sibling options for a given product on the Product Detail Page.
 */
export function getVariantOptionsForProduct(
  product: Product,
  allProducts: Product[]
): VariantOption[] {
  const groupDef = PRODUCT_ID_TO_GROUP.get(product.id);
  if (!groupDef) return [];

  const byId = new Map<string, Product>();
  for (const p of allProducts) byId.set(p.id, p);

  const options: VariantOption[] = [];
  for (const member of groupDef.members) {
    const match = byId.get(member.id);
    if (match) {
      options.push({ product: match, label: member.label });
    }
  }
  return options.length > 1 ? options : [];
}
