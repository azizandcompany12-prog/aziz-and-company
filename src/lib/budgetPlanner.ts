import { Product } from '../types';

export type BudgetDuration = 'weekly' | 'biweekly' | 'monthly';
export type BudgetPreference = 'balanced' | 'saving' | 'family-dryfruits';

export type BudgetGroupKey =
  | 'rice'
  | 'dal'
  | 'atta'
  | 'dryfruits'
  | 'tea'
  | 'oils'
  | 'spices';

export interface BudgetGroupMeta {
  key: BudgetGroupKey;
  label: string;
  subtitle: string;
}

/** Strictly matches client's Retail order: Rice -> Dal -> Atta -> Dry Fruits -> Tea -> Oils & Ghee -> Spices & Masalas */
export const BUDGET_GROUPS: BudgetGroupMeta[] = [
  { key: 'rice', label: 'Rice', subtitle: 'Daily & biryani rice' },
  { key: 'dal', label: 'Dals & Staples', subtitle: 'Lentils, sugar & salt' },
  { key: 'atta', label: 'Atta & Grains', subtitle: 'Wheat flour, sooji & besan' },
  { key: 'dryfruits', label: 'Dry Fruits & Nuts', subtitle: 'Dates, raisins, kaju & badam' },
  { key: 'tea', label: 'Tea & Breakfast', subtitle: 'Chai patti & morning staples' },
  { key: 'oils', label: 'Oils & Ghee', subtitle: 'Cooking oil & ghee' },
  { key: 'spices', label: 'Spices & Masalas', subtitle: 'Daily mirchi, haldi & whole spices' },
];

export interface BudgetPlanItem {
  product: Product;
  quantity: number;
  group: BudgetGroupKey;
  essential: boolean;
  reason: string;
}

export interface BudgetPlanResult {
  items: BudgetPlanItem[];
  total: number;
  remaining: number;
  overBudgetBy: number;
  budget: number;
  familyMembers: number;
  duration: BudgetDuration;
  preference: BudgetPreference;
  recommendedMinimum: number;
  note: string;
}

const DURATION_FACTOR: Record<BudgetDuration, number> = {
  weekly: 0.25,
  biweekly: 0.5,
  monthly: 1.0,
};

export const DURATION_LABEL: Record<BudgetDuration, string> = {
  weekly: '1 Week (7 days)',
  biweekly: '15 Days',
  monthly: '1 Month (30 days)',
};

function findAvailable(products: Product[], ids: string[]): Product | null {
  for (const id of ids) {
    const found = products.find((p) => p.id === id && p.inStock && !p.pricePending && p.price > 0);
    if (found) return found;
  }
  return null;
}

function addOrIncrement(
  map: Map<string, BudgetPlanItem>,
  product: Product | null,
  qty: number,
  group: BudgetGroupKey,
  essential: boolean,
  reason: string
) {
  if (!product || qty <= 0) return;
  const existing = map.get(product.id);
  if (existing) {
    existing.quantity += qty;
  } else {
    map.set(product.id, { product, quantity: qty, group, essential, reason });
  }
}

function sumPlan(map: Map<string, BudgetPlanItem>): number {
  let total = 0;
  for (const item of map.values()) {
    total += item.product.price * item.quantity;
  }
  return total;
}

/**
 * Generates a practical Hyderabad household grocery list strictly fitted to the
 * customer's budget and family size using live catalog products & prices.
 */
export function buildFamilyBudgetPlan(
  products: Product[],
  budgetInput: number,
  familyMembersInput: number,
  duration: BudgetDuration = 'monthly',
  preference: BudgetPreference = 'balanced'
): BudgetPlanResult {
  const budget = Math.max(500, Math.round(Number(budgetInput) || 0));
  const familyMembers = Math.max(1, Math.min(25, Math.round(Number(familyMembersInput) || 4)));
  const factor = DURATION_FACTOR[duration];
  const personMonths = familyMembers * factor;

  const isSaving = preference === 'saving';
  const wantsDryFruits = preference === 'family-dryfruits';

  // Pick live products (falls back safely if owner pauses any SKU)
  const riceValue = findAvailable(products, ['basmati-no1-1kg', 'abaida-rice-1kg', 'golden-green-rice-1kg']);
  const riceBest = findAvailable(products, ['abaida-rice-1kg', 'golden-green-rice-1kg', 'basmati-no1-1kg']);
  const ricePick = isSaving ? riceValue : riceBest;

  const toorDal = findAvailable(products, ['tuwar-dal-1kg']);
  const masoorDal = findAvailable(products, ['masoor-dal-1kg']);
  const chanaDal = findAvailable(products, ['chana-dal-1kg']);
  const moongDal = findAvailable(products, ['moong-dal-1kg']);
  const kachaChana = findAvailable(products, ['kacha-chana-1kg']);
  const kabuliChana = findAvailable(products, ['kabuli-chana-1kg']);
  const rajma = findAvailable(products, ['rajma-1kg']);

  const sugar = findAvailable(products, ['sugar-1kg']);
  const salt = findAvailable(products, isSaving ? ['aashirvaad-salt-1kg', 'tata-salt-1kg'] : ['tata-salt-1kg', 'aashirvaad-salt-1kg']);

  const atta10 = findAvailable(products, isSaving ? ['rar-atta-10kg', 'aashirvaad-atta-10kg'] : ['aashirvaad-atta-10kg', 'rar-atta-10kg']);
  const atta5 = findAvailable(products, isSaving ? ['rar-atta-5kg', 'aashirvaad-atta-5kg'] : ['aashirvaad-atta-5kg', 'rar-atta-5kg']);
  const atta1 = findAvailable(products, ['loose-atta-rar-1kg', 'bombay-atta-1kg']);
  const rawa = findAvailable(products, ['rawa-upma-1kg']);
  const besan = findAvailable(products, ['besan-no1-1kg']);

  const oil5 = findAvailable(products, isSaving ? ['healthy-heart-5l', 'gold-drop-5l'] : ['gold-drop-5l', 'healthy-heart-5l']);
  const oil1 = findAvailable(products, isSaving ? ['healthy-heart-1l', 'gold-drop-1l'] : ['gold-drop-1l', 'healthy-heart-1l']);
  const ghee250 = findAvailable(products, ['dalda-ghee-250g']);
  const ghee500 = findAvailable(products, ['dalda-ghee-500g']);
  const ghee1k = findAvailable(products, ['dalda-ghee-1kg']);

  const tea250 = findAvailable(products, ['assam-patti-250g']);
  const tea1kg = findAvailable(products, isSaving ? ['lasa-lamsa-tea-1kg', 'heivata-tea-1kg', 'red-label-tea-1kg'] : ['red-label-tea-1kg', 'heivata-tea-1kg', 'lasa-lamsa-tea-1kg']);
  const poha = findAvailable(products, ['poha-60']);
  const oats500 = findAvailable(products, ['saffola-plain-oats-500g']);

  const mirchi1kg = findAvailable(products, ['mirchi-swastik-1kg']);
  const haldi = findAvailable(products, ['haldi-100g']);
  const dhaniyaPdr = findAvailable(products, ['dhaniya-powder-100g']);
  const zeeraPdr = findAvailable(products, ['zeera-powder-pack']);
  const zeeraWhole = findAvailable(products, ['zeera-1kg']);
  const gingerGarlicS = findAvailable(products, ['adrak-lahsun-small']);
  const gingerGarlicL = findAvailable(products, ['adrak-lahsun-large']);
  const rai = findAvailable(products, ['rai-100g']);
  const kaliMirchi = findAvailable(products, ['kali-mirchi-powder-100g', 'kali-mirchi-whole']);
  const elaichi = findAvailable(products, ['elaichi-no2-pack', 'elaichi-no1-pack']);

  const khajoor = findAvailable(products, ['khajoor-1kg']);
  const kishmishBlack = findAvailable(products, ['black-kishmish-pack']);
  const kishmish = findAvailable(products, ['kishmish-1kg']);
  const makhana = findAvailable(products, ['phool-makhana-250g']);
  const kaju = findAvailable(products, ['kaju-1kg']);
  const badam = findAvailable(products, ['badam-1kg']);
  const pistaSalted = findAvailable(products, ['pista-salted-pack']);

  // Target realistic quantities based on family size & period
  const targetRiceKg = Math.max(1, Math.round(personMonths * 2.2));
  const targetAttaKg = Math.max(1, Math.round(personMonths * 2.2));
  const targetOilL = Math.max(1, Math.round(personMonths * 0.9));
  const targetToorKg = Math.max(1, Math.round(personMonths * 0.45));
  const targetMasoorKg = Math.max(1, Math.round(personMonths * 0.35));
  const targetSugarKg = Math.max(1, Math.round(personMonths * 0.6));
  const targetSaltKg = Math.max(1, Math.ceil(personMonths * 0.25));

  // Rough minimum starter estimate for helpful UI messaging
  const minStarterEstimate =
    (riceValue?.price || 125) * Math.max(1, Math.min(2, targetRiceKg)) +
    (masoorDal?.price || 85) +
    (toorDal?.price || 140) +
    (atta5?.price || 300) +
    (oil1?.price || 160) * Math.max(1, Math.min(2, targetOilL)) +
    (sugar?.price || 56) +
    (salt?.price || 24) +
    (tea250?.price || 120) +
    (haldi?.price || 35) +
    (dhaniyaPdr?.price || 30);

  const plan = new Map<string, BudgetPlanItem>();

  // 1. Core essential starter basket (so every family always gets a balanced base)
  addOrIncrement(plan, ricePick, Math.max(1, targetRiceKg), 'rice', true, 'Daily meals rice');
  addOrIncrement(plan, masoorDal, Math.max(1, targetMasoorKg), 'dal', true, 'Everyday dal');
  addOrIncrement(plan, toorDal, Math.max(1, targetToorKg), 'dal', true, 'Main family dal');
  addOrIncrement(plan, sugar, Math.max(1, targetSugarKg), 'dal', true, 'Tea & kitchen sugar');
  addOrIncrement(plan, salt, Math.max(1, targetSaltKg), 'dal', true, 'Cooking salt');

  // Smart Atta pack selection (10 kg > 5 kg > 1 kg for best value)
  let remAtta = targetAttaKg;
  if (atta10 && remAtta >= 8) {
    const bags10 = Math.floor(remAtta / 10) + (remAtta % 10 >= 8 ? 1 : 0);
    addOrIncrement(plan, atta10, bags10, 'atta', true, 'Value 10 kg wheat flour pack');
    remAtta = Math.max(0, remAtta - bags10 * 10);
  }
  if (atta5 && remAtta >= 4) {
    const bags5 = Math.floor(remAtta / 5) + (remAtta % 5 >= 4 ? 1 : 0);
    addOrIncrement(plan, atta5, bags5, 'atta', true, '5 kg wheat flour pack');
    remAtta = Math.max(0, remAtta - bags5 * 5);
  }
  if (atta1 && remAtta >= 1) {
    addOrIncrement(plan, atta1, remAtta, 'atta', true, 'Daily wheat flour');
  } else if (sumPlan(plan) === 0 || (!plan.has(atta10?.id || '') && !plan.has(atta5?.id || '') && !plan.has(atta1?.id || ''))) {
    addOrIncrement(plan, atta5 || atta1, 1, 'atta', true, 'Daily wheat flour');
  }

  // Smart Oil pack selection (5 L can when >= 4 L)
  let remOil = targetOilL;
  if (oil5 && remOil >= 4) {
    const cans5 = Math.floor(remOil / 5) + (remOil % 5 >= 4 ? 1 : 0);
    addOrIncrement(plan, oil5, cans5, 'oils', true, 'Value 5 L cooking oil can');
    remOil = Math.max(0, remOil - cans5 * 5);
  }
  if (oil1 && remOil >= 1) {
    addOrIncrement(plan, oil1, remOil, 'oils', true, 'Cooking oil pouch');
  }

  // Tea
  if (personMonths >= 3.2 && tea1kg) {
    addOrIncrement(plan, tea1kg, 1, 'tea', true, 'Monthly family chai pack');
  } else {
    addOrIncrement(plan, tea250 || tea1kg, Math.max(1, Math.round(personMonths * 0.45)), 'tea', true, 'Daily chai patti');
  }

  // Core daily spices
  addOrIncrement(plan, haldi, 1, 'spices', true, 'Daily turmeric powder');
  addOrIncrement(plan, dhaniyaPdr, 1, 'spices', true, 'Coriander powder');
  addOrIncrement(plan, mirchi1kg, personMonths >= 3 ? 1 : 0, 'spices', false, 'Swastik chilli powder');
  addOrIncrement(plan, gingerGarlicS, 1, 'spices', true, 'Cooking paste');
  addOrIncrement(plan, rai, 1, 'spices', true, 'Tadka mustard seeds');

  // 2. Trim down progressively if initial core basket exceeds budget
  const trimToBudget = () => {
    const optionalOrder = [
      mirchi1kg?.id,
      tea1kg?.id,
      gingerGarlicS?.id,
      rai?.id,
      dhaniyaPdr?.id,
      toorDal?.id,
    ].filter(Boolean) as string[];

    // First remove non-essential items
    for (const id of optionalOrder) {
      if (sumPlan(plan) <= budget) return;
      const item = plan.get(id);
      if (item && !item.essential) {
        plan.delete(id);
      }
    }

    // Swap 10 kg atta -> 5 kg atta -> 1 kg atta if over budget
    while (sumPlan(plan) > budget && atta10 && plan.has(atta10.id)) {
      const it = plan.get(atta10.id)!;
      if (it.quantity > 1) {
        it.quantity -= 1;
      } else {
        plan.delete(atta10.id);
        addOrIncrement(plan, atta5 || atta1, 1, 'atta', true, 'Smaller pack to fit budget');
      }
    }
    while (sumPlan(plan) > budget && atta5 && plan.has(atta5.id) && atta1) {
      const it = plan.get(atta5.id)!;
      if (it.quantity > 1) {
        it.quantity -= 1;
      } else {
        plan.delete(atta5.id);
        addOrIncrement(plan, atta1, Math.min(3, Math.max(1, Math.floor((budget - sumPlan(plan) + atta5.price) / atta1.price))), 'atta', true, 'Flexible pack to fit budget');
      }
    }

    // Swap 5 L oil -> 1 L pouches if over budget
    while (sumPlan(plan) > budget && oil5 && plan.has(oil5.id) && oil1) {
      const it = plan.get(oil5.id)!;
      if (it.quantity > 1) {
        it.quantity -= 1;
      } else {
        plan.delete(oil5.id);
        addOrIncrement(plan, oil1, 2, 'oils', true, 'Adjusted oil qty to fit budget');
      }
    }

    // Reduce multi-quantity staples down to minimum 1 while over budget
    const reducibleIds = [
      ricePick?.id,
      oil1?.id,
      sugar?.id,
      masoorDal?.id,
      toorDal?.id,
      tea250?.id,
      atta1?.id,
      salt?.id,
    ].filter(Boolean) as string[];

    let safety = 0;
    while (sumPlan(plan) > budget && safety < 60) {
      safety += 1;
      let changed = false;
      for (const id of reducibleIds) {
        const it = plan.get(id);
        if (it && it.quantity > 1) {
          it.quantity -= 1;
          changed = true;
          if (sumPlan(plan) <= budget) return;
        }
      }
      if (!changed) break;
    }

    // Last resort: drop secondary items (keep at least rice, 1 dal, atta, oil, salt)
    const fallbackDropIds = [rai?.id, gingerGarlicS?.id, haldi?.id, dhaniyaPdr?.id, toorDal?.id, tea250?.id, sugar?.id];
    for (const id of fallbackDropIds) {
      if (sumPlan(plan) <= budget) return;
      if (id && plan.has(id) && plan.size > 4) {
        plan.delete(id);
      }
    }
  };

  trimToBudget();

  // 3. Fill remaining budget with useful extras tailored to preference
  const extrasQueue: { product: Product | null; group: BudgetGroupKey; reason: string; maxQty: number }[] =
    wantsDryFruits
      ? [
          { product: chanaDal, group: 'dal', reason: 'Everyday chana dal', maxQty: 1 },
          { product: khajoor, group: 'dryfruits', reason: 'Energy-rich dates for family', maxQty: 1 },
          { product: kishmishBlack, group: 'dryfruits', reason: 'Healthy black raisins', maxQty: 1 },
          { product: makhana, group: 'dryfruits', reason: 'Light snack fox nuts', maxQty: 1 },
          { product: moongDal, group: 'dal', reason: 'Protein-rich yellow dal', maxQty: 1 },
          { product: rawa, group: 'atta', reason: 'Breakfast upma / halwa', maxQty: 1 },
          { product: poha, group: 'tea', reason: 'Quick morning breakfast', maxQty: 1 },
          { product: kaju, group: 'dryfruits', reason: 'Whole cashew nuts', maxQty: 1 },
          { product: badam, group: 'dryfruits', reason: 'Daily almonds pack', maxQty: 1 },
          { product: ghee500, group: 'oils', reason: 'Cooking ghee', maxQty: 1 },
          { product: pistaSalted, group: 'dryfruits', reason: 'Roasted snack pista', maxQty: 1 },
          { product: kishmish, group: 'dryfruits', reason: 'Golden raisins pack', maxQty: 1 },
          { product: besan, group: 'atta', reason: 'Bhajia & gravies flour', maxQty: 1 },
          { product: gingerGarlicL, group: 'spices', reason: 'Family ginger-garlic pack', maxQty: 1 },
          { product: zeeraPdr, group: 'spices', reason: 'Roasted cumin powder', maxQty: 1 },
          { product: kaliMirchi, group: 'spices', reason: 'Black pepper spice', maxQty: 1 },
          { product: elaichi, group: 'spices', reason: 'Green cardamom for tea/sweets', maxQty: 1 },
          { product: oats500, group: 'tea', reason: 'Healthy breakfast oats', maxQty: 1 },
        ]
      : isSaving
      ? [
          { product: chanaDal, group: 'dal', reason: 'Budget protein dal', maxQty: 2 },
          { product: kachaChana, group: 'dal', reason: 'Whole chana for curries', maxQty: 1 },
          { product: moongDal, group: 'dal', reason: 'Light everyday dal', maxQty: 1 },
          { product: rawa, group: 'atta', reason: 'Breakfast upma sooji', maxQty: 1 },
          { product: besan, group: 'atta', reason: 'Multipurpose gram flour', maxQty: 1 },
          { product: poha, group: 'tea', reason: 'Budget breakfast poha', maxQty: 1 },
          { product: zeeraPdr, group: 'spices', reason: 'Daily cumin powder', maxQty: 1 },
          { product: ghee250, group: 'oils', reason: 'Small ghee pack', maxQty: 1 },
          { product: gingerGarlicS, group: 'spices', reason: 'Everyday paste', maxQty: 1 },
          { product: kabuliChana, group: 'dal', reason: 'Weekend chole', maxQty: 1 },
          { product: rajma, group: 'dal', reason: 'Family curry beans', maxQty: 1 },
          { product: kishmishBlack, group: 'dryfruits', reason: 'Healthy raisins', maxQty: 1 },
          { product: mirchi1kg, group: 'spices', reason: 'Value chilli powder pack', maxQty: 1 },
          { product: zeeraWhole, group: 'spices', reason: 'Whole cumin seeds', maxQty: 1 },
          { product: khajoor, group: 'dryfruits', reason: 'Sweet dates pack', maxQty: 1 },
        ]
      : [
          { product: chanaDal, group: 'dal', reason: 'Everyday chana dal', maxQty: 1 },
          { product: moongDal, group: 'dal', reason: 'Nutritious moong dal', maxQty: 1 },
          { product: rawa, group: 'atta', reason: 'Breakfast sooji', maxQty: 1 },
          { product: besan, group: 'atta', reason: 'Gram flour for cooking', maxQty: 1 },
          { product: poha, group: 'tea', reason: 'Quick morning breakfast', maxQty: 1 },
          { product: ghee250, group: 'oils', reason: 'Cooking ghee', maxQty: 1 },
          { product: zeeraPdr, group: 'spices', reason: 'Cumin powder', maxQty: 1 },
          { product: kishmishBlack, group: 'dryfruits', reason: 'Healthy black raisins', maxQty: 1 },
          { product: kabuliChana, group: 'dal', reason: 'Weekend chole chickpeas', maxQty: 1 },
          { product: khajoor, group: 'dryfruits', reason: 'Dates for family', maxQty: 1 },
          { product: oats500, group: 'tea', reason: 'Breakfast oats', maxQty: 1 },
          { product: mirchi1kg, group: 'spices', reason: 'Swastik chilli powder', maxQty: 1 },
          { product: makhana, group: 'dryfruits', reason: 'Light snack fox nuts', maxQty: 1 },
          { product: rajma, group: 'dal', reason: 'Rajma curry beans', maxQty: 1 },
          { product: kaliMirchi, group: 'spices', reason: 'Black pepper spice', maxQty: 1 },
          { product: ghee1k, group: 'oils', reason: 'Family ghee pack', maxQty: 1 },
          { product: kaju, group: 'dryfruits', reason: 'Whole cashew nuts', maxQty: 1 },
          { product: badam, group: 'dryfruits', reason: 'California almonds', maxQty: 1 },
          { product: elaichi, group: 'spices', reason: 'Cardamom for tea & kheer', maxQty: 1 },
          { product: zeeraWhole, group: 'spices', reason: 'Whole cumin seeds', maxQty: 1 },
        ];

  for (const extra of extrasQueue) {
    if (!extra.product) continue;
    if (plan.has(extra.product.id)) continue;
    if (extra.product.id === ghee1k?.id && plan.has(ghee250?.id || '')) continue;
    if (sumPlan(plan) + extra.product.price <= budget) {
      addOrIncrement(plan, extra.product, 1, extra.group, false, extra.reason);
    }
  }

  // If still significant budget left, gently top up rice/atta/oil/sugar for comfortable stock
  const topUpOrder: { product: Product | null; group: BudgetGroupKey; reason: string; maxAdd: number }[] = [
    { product: ricePick, group: 'rice', reason: 'Extra rice buffer', maxAdd: isSaving ? 4 : 3 },
    { product: atta5, group: 'atta', reason: 'Extra atta pack', maxAdd: 2 },
    { product: oil1, group: 'oils', reason: 'Extra oil buffer', maxAdd: 2 },
    { product: sugar, group: 'dal', reason: 'Extra sugar stock', maxAdd: 2 },
    { product: toorDal, group: 'dal', reason: 'Extra toor dal', maxAdd: 1 },
    { product: masoorDal, group: 'dal', reason: 'Extra masoor dal', maxAdd: 1 },
  ];

  for (const t of topUpOrder) {
    if (!t.product) continue;
    for (let i = 0; i < t.maxAdd; i++) {
      if (sumPlan(plan) + t.product.price <= budget) {
        addOrIncrement(plan, t.product, 1, t.group, false, t.reason);
      } else {
        break;
      }
    }
  }

  // Sort strictly by client's Retail order
  const groupRank: Record<BudgetGroupKey, number> = {
    rice: 0,
    dal: 1,
    atta: 2,
    dryfruits: 3,
    tea: 4,
    oils: 5,
    spices: 6,
  };

  const items = Array.from(plan.values()).sort((a, b) => {
    const diff = groupRank[a.group] - groupRank[b.group];
    if (diff !== 0) return diff;
    return a.product.name.localeCompare(b.product.name);
  });

  const total = items.reduce((acc, it) => acc + it.product.price * it.quantity, 0);
  const remaining = Math.max(0, budget - total);
  const overBudgetBy = Math.max(0, total - budget);

  const note =
    overBudgetBy > 0
      ? `Your ₹${budget.toLocaleString('en-IN')} budget is tight for ${familyMembers} member${familyMembers === 1 ? '' : 's'} (${DURATION_LABEL[duration]}). Here is a minimal essential starter basket — remove any item or raise budget slightly.`
      : `Tailored for ${familyMembers} member${familyMembers === 1 ? '' : 's'} (${DURATION_LABEL[duration]}) within your ₹${budget.toLocaleString('en-IN')} budget using live Aziz&co. prices.`;

  return {
    items,
    total,
    remaining,
    overBudgetBy,
    budget,
    familyMembers,
    duration,
    preference,
    recommendedMinimum: Math.round(minStarterEstimate),
    note,
  };
}

export function formatBudgetPlanText(
  items: BudgetPlanItem[],
  budget: number,
  familyMembers: number,
  duration: BudgetDuration
): string {
  const total = items.reduce((acc, it) => acc + it.product.price * it.quantity, 0);
  const lines = [
    `Aziz&co. Family Budget Grocery List`,
    `Family: ${familyMembers} members · ${DURATION_LABEL[duration]} · Budget: ₹${budget.toLocaleString('en-IN')}`,
    `----------------------------------------`,
    ...items.map(
      (it) =>
        `• ${it.product.name} (${it.product.packageSize}) × ${it.quantity} = ₹${(
          it.product.price * it.quantity
        ).toLocaleString('en-IN')}`
    ),
    `----------------------------------------`,
    `Total: ₹${total.toLocaleString('en-IN')}`,
  ];
  return lines.join('\n');
}
