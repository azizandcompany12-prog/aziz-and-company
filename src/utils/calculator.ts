import { BulkEstimationResult, BulkEstimationItem } from '../types';

export function calculateBulkRequirements(
  guestCount: number,
  eventType: 'biryani-feast' | 'traditional-meal' | 'reception-buffet' | 'breakfast-snacks',
  includeDessert: boolean = true
): BulkEstimationResult {
  const safeGuests = Math.max(25, Math.min(5000, guestCount));
  const items: BulkEstimationItem[] = [];

  if (eventType === 'biryani-feast') {
    // Rice calculation
    const rawRiceKg = Math.ceil((safeGuests * 0.13) / 25) * 25; // in 25kg bags
    items.push({
      name: 'Royal Feast 1121 XXL Basmati Rice (25kg Sacks)',
      category: 'Grains & Rice',
      recommendedQty: rawRiceKg,
      unit: `kg (${rawRiceKg / 25} sacks of 25kg)`,
      approxRate: 0,
      approxTotal: 0,
      packingSpec: `${rawRiceKg / 25} x 25kg master jute sacks`
    });

    // Pure Desi Ghee
    const gheeKg = Math.ceil(safeGuests * 0.018 * (includeDessert ? 1.3 : 1.0));
    items.push({
      name: 'Pure Danedaar Desi Cow Ghee (Catering Grade)',
      category: 'Oils & Ghee',
      recommendedQty: gheeKg,
      unit: 'kg',
      approxRate: 720,
      approxTotal: gheeKg * 720,
      packingSpec: gheeKg >= 15 ? `${Math.ceil(gheeKg / 15)} x 15L commercial tins` : `${gheeKg} x 1L jars`
    });

    // Refined Cooking Oil
    const oilLiters = Math.ceil(safeGuests * 0.028);
    items.push({
      name: 'SunGold High-Heat Refined Frying Oil',
      category: 'Oils & Ghee',
      recommendedQty: oilLiters,
      unit: 'litres',
      approxRate: 143,
      approxTotal: oilLiters * 143,
      packingSpec: `${Math.ceil(oilLiters / 15)} x 15L commercial tins`
    });

    // Whole Spices Royal Potli Mix
    const spicesKg = Math.max(1, Math.round(safeGuests * 0.008 * 10) / 10);
    items.push({
      name: 'Royal Biryani Whole Spices Master Potli Mix',
      category: 'Spices',
      recommendedQty: spicesKg,
      unit: 'kg',
      approxRate: 980,
      approxTotal: Math.round(spicesKg * 980),
      packingSpec: 'Calibrated Cardamom, Cinnamon, Cloves, Mace, Star Anise & Shahi Jeera'
    });

    // Kashmiri Saffron
    const saffronGrams = Math.max(5, Math.ceil(safeGuests * 0.04));
    items.push({
      name: 'Grade-A Pure Kashmiri Mongra Saffron',
      category: 'Spices',
      recommendedQty: saffronGrams,
      unit: 'grams',
      approxRate: 314,
      approxTotal: saffronGrams * 314,
      packingSpec: saffronGrams >= 25 ? `${Math.ceil(saffronGrams / 25)} x 25g metal catering tins` : `${saffronGrams} x 1g phials`
    });

    // Dry Fruits Garnish
    const dryFruitsKg = Math.ceil(safeGuests * 0.012 * (includeDessert ? 1.4 : 1.0));
    items.push({
      name: 'Grade W320 Whole Cashews & California Almonds Mix',
      category: 'Dry Fruits',
      recommendedQty: dryFruitsKg,
      unit: 'kg',
      approxRate: 750,
      approxTotal: dryFruitsKg * 750,
      packingSpec: `${Math.ceil(dryFruitsKg / 10)} x 10kg sealed master boxes`
    });

    if (includeDessert) {
      const sugarKg = Math.ceil((safeGuests * 0.05) / 50) * 50; // in 50kg bags
      items.push({
        name: 'M-30 Sparkling White Pure Sugar',
        category: 'Staples',
        recommendedQty: Math.max(50, sugarKg),
        unit: 'kg',
        approxRate: 43,
        approxTotal: Math.max(50, sugarKg) * 43,
        packingSpec: `${Math.max(1, sugarKg / 50)} x 50kg HDPE bags`
      });
    }
  } else if (eventType === 'traditional-meal') {
    // Chakki Atta for Rotis / Puris
    const attaKg = Math.ceil((safeGuests * 0.12) / 10) * 10;
    items.push({
      name: '100% MP Sharbati Chakki Fresh Atta',
      category: 'Flour & Grains',
      recommendedQty: attaKg,
      unit: 'kg',
      approxRate: 50,
      approxTotal: attaKg * 50,
      packingSpec: `${attaKg / 10} x 10kg sacks`
    });

    // Toor Dal / Moong Dal
    const dalKg = Math.ceil(safeGuests * 0.065);
    items.push({
      name: 'Latur Fatka Desi Unpolished Toor Dal',
      category: 'Pulses',
      recommendedQty: dalKg,
      unit: 'kg',
      approxRate: 170,
      approxTotal: dalKg * 170,
      packingSpec: `${dalKg} kg in sealed bags`
    });

    // Daily Sona Masoori or Basmati Rice
    const riceKg = Math.ceil(safeGuests * 0.08);
    items.push({
      name: 'Aged Sona Masoori Feast Rice',
      category: 'Grains & Rice',
      recommendedQty: riceKg,
      unit: 'kg',
      approxRate: 72,
      approxTotal: riceKg * 72,
      packingSpec: `${Math.ceil(riceKg / 25)} x 25kg sacks`
    });

    // Desi Ghee & Oils
    const gheeOilMix = Math.ceil(safeGuests * 0.035);
    items.push({
      name: 'Cold-Pressed Groundnut Oil & Pure Cow Ghee Pack',
      category: 'Oils & Ghee',
      recommendedQty: gheeOilMix,
      unit: 'litres',
      approxRate: 280,
      approxTotal: gheeOilMix * 280,
      packingSpec: 'Commercial tins + glass jars'
    });

    // Haldi, Mirch, Dhaniya, Jeera Spices
    const kitchenSpices = Math.ceil(safeGuests * 0.015);
    items.push({
      name: 'Authentic Kitchen Spices & Masala Assortment',
      category: 'Spices',
      recommendedQty: kitchenSpices,
      unit: 'kg',
      approxRate: 360,
      approxTotal: kitchenSpices * 360,
      packingSpec: 'Sealed event pouches'
    });

    if (includeDessert) {
      const sugarJaggery = Math.ceil(safeGuests * 0.06);
      items.push({
        name: 'Chemical-Free Kolhapuri Jaggery & M-30 Sugar',
        category: 'Staples',
        recommendedQty: sugarJaggery,
        unit: 'kg',
        approxRate: 65,
        approxTotal: sugarJaggery * 65,
        packingSpec: 'Crushed blocks & bags'
      });
    }
  } else if (eventType === 'reception-buffet') {
    // Grand Reception Buffet
    const riceKg = Math.ceil((safeGuests * 0.10) / 25) * 25;
    items.push({
      name: '1121 XXL Aged Basmati Rice',
      category: 'Grains & Rice',
      recommendedQty: riceKg,
      unit: 'kg',
      approxRate: 138,
      approxTotal: riceKg * 138,
      packingSpec: `${riceKg / 25} x 25kg sacks`
    });

    const maidaAtta = Math.ceil(safeGuests * 0.11);
    items.push({
      name: 'Baker’s Special Fine Maida & Sharbati Atta (Naan & Kulchas)',
      category: 'Flour & Grains',
      recommendedQty: maidaAtta,
      unit: 'kg',
      approxRate: 46,
      approxTotal: maidaAtta * 46,
      packingSpec: 'Industrial bags'
    });

    const bulkOil = Math.ceil(safeGuests * 0.04);
    items.push({
      name: 'Refined Oil & Vanaspati / Ghee Combo for Live Counters',
      category: 'Oils & Ghee',
      recommendedQty: bulkOil,
      unit: 'litres',
      approxRate: 220,
      approxTotal: bulkOil * 220,
      packingSpec: `${Math.ceil(bulkOil / 15)} x 15L tins`
    });

    const richGravyNuts = Math.ceil(safeGuests * 0.018);
    items.push({
      name: 'Gravy Grade W320 Cashews & Almond Flakes',
      category: 'Dry Fruits',
      recommendedQty: richGravyNuts,
      unit: 'kg',
      approxRate: 760,
      approxTotal: richGravyNuts * 760,
      packingSpec: 'Master event cartons'
    });

    const spicesPotli = Math.max(2, Math.ceil(safeGuests * 0.01));
    items.push({
      name: 'Whole & Ground Banquet Spices Assortment',
      category: 'Spices',
      recommendedQty: spicesPotli,
      unit: 'kg',
      approxRate: 520,
      approxTotal: spicesPotli * 520,
      packingSpec: 'Moisture-proof master box'
    });
  } else {
    // breakfast-snacks
    const flourPoha = Math.ceil(safeGuests * 0.14);
    items.push({
      name: 'Sooji, Poha & Chakki Atta Morning Staples',
      category: 'Flour & Grains',
      recommendedQty: flourPoha,
      unit: 'kg',
      approxRate: 52,
      approxTotal: flourPoha * 52,
      packingSpec: 'Multi-ply sacks'
    });

    const teaLeaves = Math.max(1, Math.ceil(safeGuests * 0.007));
    items.push({
      name: 'Assam CTC Premium Catering Leaf Tea',
      category: 'Beverages & Spices',
      recommendedQty: teaLeaves,
      unit: 'kg',
      approxRate: 420,
      approxTotal: teaLeaves * 420,
      packingSpec: 'Silver foil barrier packs'
    });

    const sugarKg = Math.ceil(safeGuests * 0.025);
    items.push({
      name: 'Refined Sparkling Sugar',
      category: 'Staples',
      recommendedQty: sugarKg,
      unit: 'kg',
      approxRate: 43,
      approxTotal: sugarKg * 43,
      packingSpec: 'Cotton bags'
    });

    const cookingFat = Math.ceil(safeGuests * 0.022);
    items.push({
      name: 'Groundnut Oil & Desi Cow Ghee for Tiffin & Chutneys',
      category: 'Oils & Ghee',
      recommendedQty: cookingFat,
      unit: 'litres',
      approxRate: 240,
      approxTotal: cookingFat * 240,
      packingSpec: 'Sealed cans & bottles'
    });
  }

  const normalizedItems = items.map((item) => ({
    ...item,
    approxRate: 0,
    approxTotal: 0
  }));

  const eventLabelMap: Record<string, string> = {
    'biryani-feast': 'Royal Dum Biryani Wedding Feast',
    'traditional-meal': 'Traditional Multi-Course Home Style Feast',
    'reception-buffet': 'Grand Reception Banquet Buffet',
    'breakfast-snacks': 'Haldi / Sangeet Morning & Breakfast'
  };

  return {
    guestCount: safeGuests,
    eventType: eventLabelMap[eventType] || eventType,
    includeDessert,
    items: normalizedItems,
    estimatedTotal: 0
  };
}
