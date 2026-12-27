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
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EBC986]">
              <Wallet className="w-4 h-4" />
              <span>Monthly &amp; Weekly Ration Planner</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F5E1B5] leading-tight">
              Family Budget Grocery List
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
              Pick your budget, family size, and time period below — we build your full grocery list automatically from live Aziz&amp;co. prices.
            </p>
          </div>
        </div>

        {/* Controls Card */}
        <div className="bg-white rounded-2xl border-2 border-stone-200 shadow-xs p-5 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Budget Input */}
            <div className="lg:col-span-5 space-y-3">
              <label
                htmlFor="az-budget-input"
                className="flex items-center gap-2 text-sm font-bold text-stone-900"
              >
                <span className="w-6 h-6 rounded-full bg-[#06281E] text-[#F5E1B5] text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Your Budget (₹)</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono font-bold text-stone-500 text-xl">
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
                  className="w-full pl-9 pr-4 py-3.5 text-2xl font-mono font-bold text-stone-900 bg-stone-50 border-2 border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#06281E] focus:border-[#06281E] focus:bg-white tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {BUDGET_PRESETS.map((amt) => {
                  const active = budget === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleBudgetPreset(amt)}
                      className={`px-3 py-2.5 rounded-xl text-sm sm:text-[15px] font-mono font-bold border-2 transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E] shadow-sm'
                          : 'bg-white text-stone-800 border-stone-200 hover:border-[#06281E]/50 hover:bg-stone-50'
                      }`}
                    >
                      ₹{amt.toLocaleString('en-IN')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Family Members */}
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <span className="w-6 h-6 rounded-full bg-[#06281E] text-[#F5E1B5] text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Family Members</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFamilyMembers((prev) => Math.max(1, prev - 1))}
                  aria-label="Decrease family members"
                  className="w-12 h-14 rounded-xl border-2 border-stone-300 bg-white hover:bg-stone-100 flex items-center justify-center text-stone-900 cursor-pointer shrink-0 active:scale-95"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <div className="flex-1 h-14 rounded-xl border-2 border-stone-300 bg-stone-50 flex items-center justify-center font-mono text-xl font-bold text-stone-900 tabular-nums gap-1.5">
                  <Users className="w-5 h-5 text-[#06281E] shrink-0" />
                  <span>{familyMembers}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFamilyMembers((prev) => Math.min(25, prev + 1))}
                  aria-label="Increase family members"
                  className="w-12 h-14 rounded-xl border-2 border-stone-300 bg-white hover:bg-stone-100 flex items-center justify-center text-stone-900 cursor-pointer shrink-0 active:scale-95"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {FAMILY_PRESETS.map((count) => {
                  const active = familyMembers === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setFamilyMembers(count)}
                      className={`py-2.5 rounded-xl text-sm font-mono font-bold border-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E] shadow-sm'
                          : 'bg-white text-stone-800 border-stone-200 hover:border-[#06281E]/50 hover:bg-stone-50'
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration */}
            <div className="lg:col-span-3 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <span className="w-6 h-6 rounded-full bg-[#06281E] text-[#F5E1B5] text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>For How Long?</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {(['monthly', 'biweekly', 'weekly'] as BudgetDuration[]).map((d) => {
                  const active = duration === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDuration(d)}
                      className={`px-4 py-3 rounded-xl text-sm font-bold border-2 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E] shadow-sm'
                          : 'bg-white text-stone-800 border-stone-200 hover:border-[#06281E]/50 hover:bg-stone-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <CalendarDays className={`w-4 h-4 shrink-0 ${active ? 'text-[#EBC986]' : 'text-stone-500'}`} />
                        <span>{DURATION_LABEL[d]}</span>
                      </span>
                      {active && <Check className="w-4 h-4 text-[#EBC986] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Style Preference */}
          <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-700" />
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
                    className={`px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E] shadow-xs'
                        : 'bg-white text-stone-800 border-stone-200 hover:border-[#06281E]/50 hover:bg-stone-50'
                    }`}
                  >
                    {active && <Check className="w-4 h-4 text-[#EBC986]" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Budget Progress Summary + Next-Step Spotlight CTA */}
        <div className="bg-[#EBF3EE] rounded-2xl border-2 border-[#06281E]/20 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-[#06281E]">
                Your List Total · {activeItems.length} items ({totalPacks} packs)
              </div>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className={`text-3xl sm:text-4xl font-mono font-bold tabular-nums ${liveOverBy > 0 ? 'text-rose-700' : 'text-[#06281E]'}`}>
                  ₹{liveTotal.toLocaleString('en-IN')}
                </span>
                <span className="text-sm sm:text-base text-stone-600 font-mono font-semibold tabular-nums">
                  / ₹{budget.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {liveOverBy > 0 ? (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-sm font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Over by ₹{liveOverBy.toLocaleString('en-IN')}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-[#06281E] text-sm font-bold font-mono tabular-nums">
                  <Check className="w-4 h-4 shrink-0 text-emerald-700" />
                  <span>₹{liveRemaining.toLocaleString('en-IN')} left</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleAddAll}
                disabled={activeItems.length === 0}
                className="px-5 py-3.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-50 text-[#F5E1B5] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-[0.98] whitespace-nowrap"
              >
                <ShoppingCart className="w-4 h-4 text-[#EBC986]" />
                <span>Add All to Cart</span>
                <ArrowRight className="w-4 h-4 text-[#EBC986]" />
              </button>
            </div>
          </div>

          <progress
            value={progressPct}
            max={100}
            aria-label="Budget used"
            className={`w-full h-3 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-white ${
              liveOverBy > 0
                ? 'accent-rose-600 [&::-webkit-progress-value]:bg-rose-600 [&::-moz-progress-bar]:bg-rose-600'
                : 'accent-[#06281E] [&::-webkit-progress-value]:bg-[#06281E] [&::-moz-progress-bar]:bg-[#06281E]'
            }`}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-stone-700">
            <span>{generatedPlan.note}</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#06281E] shrink-0">
              <Truck className="w-4 h-4" />
              <span>
                {liveTotal >= SHOP_INFO.minOnlineOrder
                  ? `Free same-day delivery ≤5 km`
                  : `Add ₹${(SHOP_INFO.minOnlineOrder - liveTotal).toLocaleString('en-IN')} for ₹${SHOP_INFO.minOnlineOrder.toLocaleString('en-IN')} min online order`}
              </span>
            </span>
          </div>

          {customItems && (
            <div className="pt-2 border-t border-emerald-900/10 flex items-center justify-between gap-2 text-sm">
              <span className="text-amber-900 font-semibold">
                You adjusted this list.
              </span>
              <button
                type="button"
                onClick={() => setCustomItems(null)}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#06281E] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset List</span>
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
                  <div className="px-4 py-3.5 bg-[#EBF3EE] border-b border-emerald-900/10 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E] leading-tight">
                        {group.label}
                      </h2>
                      <p className="text-xs sm:text-sm text-stone-600">{group.subtitle}</p>
                    </div>
                    <span className="font-mono text-sm sm:text-base font-bold text-[#06281E] tabular-nums">
                      ₹{groupTotal.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="divide-y divide-stone-100">
                    {group.items.map((item) => (
                      <div
                        key={item.product.id}
                        className="p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenProduct(item.product.id)}
                          className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl border border-stone-200 bg-white overflow-hidden shrink-0 cursor-pointer"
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
                            <h3 className="text-sm sm:text-base font-bold text-stone-900 group-hover:text-[#06281E] leading-snug truncate">
                              {item.product.shortName || item.product.name}
                            </h3>
                          </button>
                          {item.product.regionalName && (
                            <p className="text-xs text-emerald-900/80 truncate">
                              {item.product.regionalName}
                            </p>
                          )}
                          <div className="text-xs sm:text-sm text-stone-600 mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span className="font-medium">{item.product.packageSize}</span>
                            <span>·</span>
                            <span className="font-mono font-bold text-stone-800 tabular-nums">
                              ₹{item.product.price.toLocaleString('en-IN')} each
                            </span>
                            <span className="hidden sm:inline text-stone-500">· {item.reason}</span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 sm:gap-4 shrink-0">
                          <div className="h-9 sm:h-10 rounded-full bg-[#06281E] text-white flex items-center px-1 gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.product.id, item.quantity - 1)}
                              aria-label={`Decrease quantity of ${item.product.name}`}
                              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-4 h-4 text-[#EBC986]" />
                            </button>
                            <span className="text-sm font-mono font-bold w-6 text-center tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.product.id, item.quantity + 1)}
                              aria-label={`Increase quantity of ${item.product.name}`}
                              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-4 h-4 text-[#EBC986]" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm sm:text-base font-bold text-stone-900 min-w-[68px] text-right tabular-nums">
                              ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateItemQty(item.product.id, 0)}
                              aria-label={`Remove ${item.product.name}`}
                              className="p-2 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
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
        <div className="bg-white rounded-2xl border-2 border-[#06281E]/15 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyList}
              disabled={activeItems.length === 0}
              className="flex-1 sm:flex-none px-4 py-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-50 text-sm font-bold text-stone-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" />
                  <span>Copied</span>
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
              className="flex-1 sm:flex-none px-4 py-3 rounded-xl border border-[#DFC7A0] bg-[#FBF2E4] hover:bg-[#f2e2c8] disabled:opacity-50 text-sm font-bold text-[#06281E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#9A6533]" />
              <span>Send to Quote</span>
            </button>

            <button
              type="button"
              onClick={onShopDaily}
              className="w-full sm:w-auto px-3 py-2.5 text-sm font-semibold text-stone-600 hover:text-[#06281E] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>Browse More Items</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddAll}
            disabled={activeItems.length === 0}
            className="px-6 py-4 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-50 text-[#F5E1B5] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-[0.98]"
          >
            <ShoppingCart className="w-5 h-5 text-[#EBC986]" />
            <span>
              Add All {activeItems.length} Items · ₹{liveTotal.toLocaleString('en-IN')}
            </span>
          </button>
        </div>

        <p className="text-xs text-stone-500 text-center">
          Estimated for typical family use from live Aziz&amp;co. prices — adjust any item before adding to cart.
        </p>
      </div>
    </section>
  );
});
