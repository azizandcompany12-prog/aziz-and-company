import React, { useMemo, useState, useEffect } from 'react';
import {
  Wallet,
  Users,
  CalendarDays,
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  RotateCcw,
  Copy,
  Check,
  FileText,
  Sparkles,
  AlertTriangle,
  Truck,
  ArrowRight
} from 'lucide-react';
import { Product } from '../types';
import { SHOP_INFO } from '../lib/deliveryZone';
import {
  BUDGET_GROUPS,
  BudgetDuration,
  BudgetPlanItem,
  BudgetPreference,
  DURATION_LABEL,
  buildFamilyBudgetPlan,
  formatBudgetPlanText
} from '../lib/budgetPlanner';

interface BudgetPlannerPageProps {
  products: Product[];
  onAddListToCart: (entries: { product: Product; quantity: number }[]) => void;
  onSendListToQuote: (formattedText: string) => void;
  onOpenProduct: (productId: string) => void;
  onShopDaily: () => void;
}

const BUDGET_PRESETS = [2000, 3500, 5000, 7500, 10000, 15000];
const FAMILY_PRESETS = [2, 4, 6, 8, 10];

export const BudgetPlannerPage: React.FC<BudgetPlannerPageProps> = React.memo(({
  products,
  onAddListToCart,
  onSendListToQuote,
  onOpenProduct,
  onShopDaily
}) => {
  const [budget, setBudget] = useState<number>(5000);
  const [budgetInput, setBudgetInput] = useState<string>('5000');
  const [familyMembers, setFamilyMembers] = useState<number>(4);
  const [duration, setDuration] = useState<BudgetDuration>('monthly');
  const [preference, setPreference] = useState<BudgetPreference>('balanced');
  const [customItems, setCustomItems] = useState<BudgetPlanItem[] | null>(null);
  const [copied, setCopied] = useState(false);

  const generatedPlan = useMemo(
    () => buildFamilyBudgetPlan(products, budget, familyMembers, duration, preference),
    [products, budget, familyMembers, duration, preference]
  );

  // Whenever inputs change, reset manual tweaks so list stays fitted to new inputs
  useEffect(() => {
    setCustomItems(null);
  }, [budget, familyMembers, duration, preference, products]);

  const activeItems = customItems ?? generatedPlan.items;

  const liveTotal = useMemo(
    () => activeItems.reduce((acc, it) => acc + it.product.price * it.quantity, 0),
    [activeItems]
  );
  const liveRemaining = Math.max(0, budget - liveTotal);
  const liveOverBy = Math.max(0, liveTotal - budget);
  const progressPct = budget > 0 ? Math.min(100, Math.round((liveTotal / budget) * 100)) : 0;
  const totalPacks = activeItems.reduce((acc, it) => acc + it.quantity, 0);

  const groupedSections = useMemo(() => {
    return BUDGET_GROUPS.map((group) => ({
      ...group,
      items: activeItems.filter((it) => it.group === group.key)
    })).filter((g) => g.items.length > 0);
  }, [activeItems]);

  const handleBudgetPreset = (amount: number) => {
    setBudget(amount);
    setBudgetInput(String(amount));
  };

  const handleBudgetInputChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setBudgetInput(clean);
    const num = Number(clean);
    if (Number.isFinite(num) && num >= 500) {
      setBudget(num);
    }
  };

  const handleBudgetBlur = () => {
    const num = Math.max(500, Math.round(Number(budgetInput) || 2000));
    setBudget(num);
    setBudgetInput(String(num));
  };

  const updateItemQty = (productId: string, nextQty: number) => {
    const source = customItems ?? generatedPlan.items;
    if (nextQty <= 0) {
      setCustomItems(source.filter((it) => it.product.id !== productId));
    } else {
      setCustomItems(
        source.map((it) => (it.product.id === productId ? { ...it, quantity: nextQty } : it))
      );
    }
  };

  const handleAddAll = () => {
    if (activeItems.length === 0) return;
    onAddListToCart(activeItems.map((it) => ({ product: it.product, quantity: it.quantity })));
  };

  const handleCopyList = async () => {
    const text = formatBudgetPlanText(activeItems, budget, familyMembers, duration);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.focus();
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors silently
    }
  };

  const handleSendToQuote = () => {
    if (activeItems.length === 0) return;
    const text = formatBudgetPlanText(activeItems, budget, familyMembers, duration);
    onSendListToQuote(text);
  };

  return (
    <section className="py-6 sm:py-10 bg-[#FAF9F5] min-h-[70vh] pb-28 lg:pb-16">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6">
        {/* Hero Title */}
        <div className="rounded-2xl bg-[#05231A] text-white p-5 sm:p-8 shadow-sm border border-emerald-900">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#EBC986] font-mono">
              <Wallet className="w-3.5 h-3.5" />
              <span>Smart Monthly Ration Builder</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#F5E1B5] leading-tight">
              Family Budget Grocery List
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
              Enter your budget and family members — get an instant list of essential groceries from live Aziz&amp;co. prices, adjust any quantity, and add everything to your cart in one tap.
            </p>
          </div>
        </div>

        {/* Controls Card */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Budget Input */}
            <div className="lg:col-span-5 space-y-2.5">
              <label
                htmlFor="az-budget-input"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-700"
              >
                <Wallet className="w-4 h-4 text-[#06281E]" />
                <span>Your Budget (₹)</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-stone-500 text-base">
                  ₹
                </span>
                <input
                  id="az-budget-input"
                  type="text"
                  inputMode="numeric"
                  value={budgetInput}
                  onChange={(e) => handleBudgetInputChange(e.target.value)}
                  onBlur={handleBudgetBlur}
                  placeholder="5000"
                  className="w-full pl-8 pr-4 py-3 text-lg font-mono font-bold text-stone-900 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#06281E] focus:bg-white tabular-nums"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BUDGET_PRESETS.map((amt) => {
                  const active = budget === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleBudgetPreset(amt)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E]'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      ₹{amt.toLocaleString('en-IN')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Family Members */}
            <div className="lg:col-span-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-700">
                <Users className="w-4 h-4 text-[#06281E]" />
                <span>Family Members</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFamilyMembers((prev) => Math.max(1, prev - 1))}
                  aria-label="Decrease family members"
                  className="w-11 h-12 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 flex items-center justify-center text-stone-900 cursor-pointer shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex-1 h-12 rounded-xl border border-stone-300 bg-stone-50 flex items-center justify-center font-mono text-lg font-bold text-stone-900 tabular-nums">
                  {familyMembers} {familyMembers === 1 ? 'Member' : 'Members'}
                </div>
                <button
                  type="button"
                  onClick={() => setFamilyMembers((prev) => Math.min(25, prev + 1))}
                  aria-label="Increase family members"
                  className="w-11 h-12 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 flex items-center justify-center text-stone-900 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FAMILY_PRESETS.map((count) => {
                  const active = familyMembers === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setFamilyMembers(count)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E]'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      {count} ppl
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration */}
            <div className="lg:col-span-3 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-700">
                <CalendarDays className="w-4 h-4 text-[#06281E]" />
                <span>Supply Period</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {(['monthly', 'biweekly', 'weekly'] as BudgetDuration[]).map((d) => {
                  const active = duration === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDuration(d)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E]'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      {DURATION_LABEL[d]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Style Preference */}
          <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              <span>Basket Style</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'balanced' as BudgetPreference, label: 'Balanced Home' },
                { id: 'saving' as BudgetPreference, label: 'Max Saving (Staples First)' },
                { id: 'family-dryfruits' as BudgetPreference, label: 'Include Dry Fruits' }
              ].map((opt) => {
                const active = preference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreference(opt.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FBF2E4] text-[#06281E] border-[#D8B986]'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Budget Progress Summary */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 font-mono">
                Estimated List Total ({activeItems.length} products · {totalPacks} packs)
              </div>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className={`text-2xl sm:text-3xl font-mono font-bold tabular-nums ${liveOverBy > 0 ? 'text-rose-700' : 'text-[#06281E]'}`}>
                  ₹{liveTotal.toLocaleString('en-IN')}
                </span>
                <span className="text-xs sm:text-sm text-stone-500 font-mono tabular-nums">
                  / ₹{budget.toLocaleString('en-IN')} budget
                </span>
              </div>
            </div>

            <div className="text-left sm:text-right">
              {liveOverBy > 0 ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Over budget by ₹{liveOverBy.toLocaleString('en-IN')}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#06281E] text-xs font-bold font-mono tabular-nums">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>₹{liveRemaining.toLocaleString('en-IN')} saved under budget</span>
                </div>
              )}
            </div>
          </div>

          <progress
            value={progressPct}
            max={100}
            aria-label="Budget used"
            className={`w-full h-2.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-stone-200 ${
              liveOverBy > 0
                ? 'accent-rose-600 [&::-webkit-progress-value]:bg-rose-600 [&::-moz-progress-bar]:bg-rose-600'
                : 'accent-[#06281E] [&::-webkit-progress-value]:bg-[#06281E] [&::-moz-progress-bar]:bg-[#06281E]'
            }`}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] sm:text-xs text-stone-600">
            <span>{generatedPlan.note}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#06281E] shrink-0">
              <Truck className="w-3.5 h-3.5" />
              <span>
                {liveTotal >= SHOP_INFO.minOnlineOrder
                  ? `Free delivery ≤5 km (within 6 hrs)`
                  : `Add ₹${(SHOP_INFO.minOnlineOrder - liveTotal).toLocaleString('en-IN')} for ₹${SHOP_INFO.minOnlineOrder.toLocaleString('en-IN')} min online order`}
              </span>
            </span>
          </div>

          {customItems && (
            <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
              <span className="text-amber-900 font-medium">
                You customized this list manually.
              </span>
              <button
                type="button"
                onClick={() => setCustomItems(null)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#06281E] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Recommended</span>
              </button>
            </div>
          )}
        </div>

        {/* Grouped Recommended Items List (Client Retail Order) */}
        {groupedSections.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-10 text-center space-y-3">
            <p className="text-sm text-stone-600">
              All items were removed from your list. Reset to generate a fresh list for your family budget.
            </p>
            <button
              type="button"
              onClick={() => setCustomItems(null)}
              className="px-4 py-2.5 rounded-xl bg-[#06281E] text-[#F5E1B5] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Regenerate List</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedSections.map((group) => {
              const groupTotal = group.items.reduce(
                (acc, it) => acc + it.product.price * it.quantity,
                0
              );
              return (
                <div
                  key={group.key}
                  className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-2xs"
                >
                  <div className="px-4 py-3 bg-[#EBF3EE] border-b border-emerald-900/10 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-serif text-base sm:text-lg font-bold text-[#06281E] leading-tight">
                        {group.label}
                      </h2>
                      <p className="text-[11px] text-stone-600">{group.subtitle}</p>
                    </div>
                    <span className="font-mono text-xs sm:text-sm font-bold text-[#06281E] tabular-nums">
                      ₹{groupTotal.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="divide-y divide-stone-100">
                    {group.items.map((item) => (
                      <div
                        key={item.product.id}
                        className="p-3 sm:p-4 flex items-center gap-3 sm:gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenProduct(item.product.id)}
                          className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-stone-200 bg-white overflow-hidden shrink-0 cursor-pointer"
                          aria-label={`View ${item.product.name}`}
                        >
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain p-1"
                          />
                        </button>

                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenProduct(item.product.id)}
                            className="text-left cursor-pointer group"
                          >
                            <h3 className="text-xs sm:text-sm font-bold text-stone-900 group-hover:text-[#06281E] leading-snug truncate">
                              {item.product.shortName || item.product.name}
                            </h3>
                          </button>
                          {item.product.regionalName && (
                            <p className="text-[11px] text-emerald-900/80 truncate">
                              {item.product.regionalName}
                            </p>
                          )}
                          <div className="text-[11px] text-stone-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span>{item.product.packageSize}</span>
                            <span>·</span>
                            <span className="font-mono font-semibold text-stone-700 tabular-nums">
                              ₹{item.product.price.toLocaleString('en-IN')} each
                            </span>
                            <span className="hidden sm:inline">· {item.reason}</span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 sm:gap-4 shrink-0">
                          <div className="h-8 sm:h-9 rounded-full bg-[#06281E] text-white flex items-center px-1 gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.product.id, item.quantity - 1)}
                              aria-label={`Decrease quantity of ${item.product.name}`}
                              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5 text-[#EBC986]" />
                            </button>
                            <span className="text-xs font-mono font-bold w-5 text-center tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.product.id, item.quantity + 1)}
                              aria-label={`Increase quantity of ${item.product.name}`}
                              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#EBC986]" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs sm:text-sm font-bold text-stone-900 min-w-[60px] text-right tabular-nums">
                              ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.product.id, 0)}
                              aria-label={`Remove ${item.product.name}`}
                              className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Action Bar */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyList}
              disabled={activeItems.length === 0}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-50 text-xs font-bold text-stone-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" />
                  <span>Copied List</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-stone-600" />
                  <span>Copy List</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSendToQuote}
              disabled={activeItems.length === 0}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-[#DFC7A0] bg-[#FBF2E4] hover:bg-[#f2e2c8] disabled:opacity-50 text-xs font-bold text-[#06281E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#9A6533]" />
              <span>Send to Quote</span>
            </button>

            <button
              type="button"
              onClick={onShopDaily}
              className="w-full sm:w-auto px-3 py-2 text-xs font-semibold text-stone-600 hover:text-[#06281E] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>Browse More Items</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddAll}
            disabled={activeItems.length === 0}
            className="px-6 py-3.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-50 text-[#F5E1B5] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>
              Add All {activeItems.length} Items to Cart (₹{liveTotal.toLocaleString('en-IN')})
            </span>
          </button>
        </div>

        <p className="text-[11px] text-stone-500 text-center">
          Note: Quantities are estimated for typical Indian household consumption using live Aziz&amp;co. store prices. You can adjust any item quantity before adding to your cart.
        </p>
      </div>
    </section>
  );
});
