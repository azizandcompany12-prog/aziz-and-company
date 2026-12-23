import React, { useState, useMemo } from 'react';
import { Calculator, Users, Utensils, Copy, Check, Send, Sparkles, FileText, ArrowDown } from 'lucide-react';
import { calculateBulkRequirements } from '../utils/calculator';

interface BulkEstimatorProps {
  onApplyEstimateToQuote: (generatedText: string, guestCount: number, menuType: string) => void;
  onScrollToQuote: () => void;
}

export const BulkEstimator: React.FC<BulkEstimatorProps> = React.memo(({
  onApplyEstimateToQuote,
  onScrollToQuote
}) => {
  const [guestCount, setGuestCount] = useState<number>(350);
  const [eventType, setEventType] = useState<'biryani-feast' | 'traditional-meal' | 'reception-buffet' | 'breakfast-snacks'>('biryani-feast');
  const [includeDessert, setIncludeDessert] = useState<boolean>(true);
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'calculator' | 'quick-preset'>('calculator');

  // Compute live estimate
  const estimation = useMemo(() => {
    return calculateBulkRequirements(guestCount, eventType, includeDessert);
  }, [guestCount, eventType, includeDessert]);

  // Generate plain text formatted list for copying or quote submission
  const generateFormattedText = () => {
    let text = `=== Aziz&co. WEDDING & BULK ESTIMATE ===\n`;
    text += `Occasion: ${estimation.eventType}\n`;
    text += `Guest Count: ${estimation.guestCount} Guests\n`;
    text += `Includes Sweets/Desserts: ${estimation.includeDessert ? 'YES' : 'NO'}\n`;
    text += `Approx Mandi Cost: ₹${estimation.estimatedTotal.toLocaleString('en-IN')}\n\n`;
    text += `RECOMMENDED RAW MATERIALS:\n`;
    estimation.items.forEach((item, idx) => {
      text += `${idx + 1}. ${item.name} - ${item.recommendedQty} ${item.unit} (${item.packingSpec}) [Approx: ₹${item.approxTotal.toLocaleString('en-IN')}]\n`;
    });
    text += `\n*Please confirm current daily Mandi dispatch rates upon order booking.*`;
    return text;
  };

  const handleCopyToClipboard = () => {
    const text = generateFormattedText();
    navigator.clipboard.writeText(text);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2000);
  };

  const handleTransferToQuote = () => {
    const text = generateFormattedText();
    onApplyEstimateToQuote(text, guestCount, estimation.eventType);
    onScrollToQuote();
  };

  const handlePrintEstimate = () => {
    window.print();
  };

  // Caterer presets
  const catererPresets = [
    {
      title: '500-Guest Royal Hyderabadi Dum Biryani Pack',
      guests: 500,
      type: 'biryani-feast' as const,
      dessert: true,
      desc: '3 Sacks 1121 Basmati, 15L Pure Ghee Tin, 2 Tins Sunflower Oil, 25g Kashmiri Saffron, 10kg Cashews'
    },
    {
      title: '300-Guest North Indian Wedding Banquet',
      guests: 300,
      type: 'reception-buffet' as const,
      dessert: true,
      desc: 'Naan Maida, Sharbati Atta, 25kg Basmati, Paneer frying oil, whole masala crate, 50kg M30 sugar'
    },
    {
      title: '250-Guest Traditional South Indian Kalyanam',
      guests: 250,
      type: 'traditional-meal' as const,
      dessert: true,
      desc: 'Old Sona Masoori, Latur Fatka Toor Dal, Pure Cow Ghee, Filtered Groundnut Oil, Kolhapuri Jaggery'
    }
  ];

  return (
    <section id="bulk-estimator" className="cv-auto py-16 sm:py-24 bg-white border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Title */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-stone-200">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-2">
              <Calculator className="w-4 h-4 text-amber-600" />
              <span>Smart Catering Calculation Engine</span>
              <span aria-hidden="true">·</span>
              <span>Based on Proven Ustad Ratios</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-stone-900 tracking-tight">
              Interactive Bulk Requirement Estimator
            </h2>
            <p className="text-sm sm:text-base text-stone-600 mt-1 max-w-2xl">
              Calculate exact 25kg sacks of Basmati rice, commercial ghee tins, spice potlis, and dry fruit crates needed for your guest headcount.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center p-1 bg-stone-100 rounded-lg shrink-0">
            <button
              onClick={() => setActiveTab('calculator')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'calculator'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Custom Calculator
            </button>
            <button
              onClick={() => setActiveTab('quick-preset')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'quick-preset'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Popular Caterer Packs
            </button>
          </div>
        </div>

        {activeTab === 'quick-preset' ? (
          /* Caterer Presets View */
          <div className="py-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {catererPresets.map((preset, i) => (
              <div 
                key={i}
                className="p-6 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white hover:border-emerald-700 hover:shadow-md transition-colors flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block mb-2 font-mono">
                    {preset.guests} Guests Headcount
                  </span>
                  <h3 className="text-lg font-bold text-stone-900 font-serif">
                    {preset.title}
                  </h3>
                  <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                    {preset.desc}
                  </p>
                </div>

                <div className="pt-6 border-t border-stone-200/80 mt-6 flex flex-col gap-2">
                  <button
                    onClick={() => {
                      setGuestCount(preset.guests);
                      setEventType(preset.type);
                      setIncludeDessert(preset.dessert);
                      setActiveTab('calculator');
                    }}
                    className="w-full py-2.5 px-3 rounded-lg bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>Load &amp; Inspect in Estimator</span>
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Custom Calculator Grid */
          <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Controls Column (4 cols) */}
            <div className="lg:col-span-4 bg-stone-50 p-6 rounded-2xl border border-stone-200 space-y-6">
              
              {/* Guest Count Slider & Numeric Input */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="guest-slider" className="text-sm font-bold text-stone-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-800" />
                    <span>Estimated Guest Count</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="guest-number-input"
                      type="number"
                      min={25}
                      max={3000}
                      step={25}
                      value={guestCount}
                      onChange={(e) => setGuestCount(Math.max(25, parseInt(e.target.value) || 25))}
                      className="w-20 px-2 py-1 text-right text-sm font-bold font-mono text-emerald-950 bg-white border border-stone-300 rounded-md focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                    />
                    <span className="text-xs text-stone-500 font-medium">pax</span>
                  </div>
                </div>

                <input
                  id="guest-slider"
                  type="range"
                  min={50}
                  max={1500}
                  step={25}
                  value={guestCount}
                  onChange={(e) => setGuestCount(parseInt(e.target.value))}
                  className="w-full accent-emerald-800 cursor-pointer h-2 bg-stone-200 rounded-lg"
                />

                <div className="flex justify-between text-[11px] font-mono text-stone-500">
                  <span>50 Guests</span>
                  <span>500 Guests</span>
                  <span>1,500+ Guests</span>
                </div>
              </div>

              {/* Event Menu Type */}
              <div className="space-y-3">
                <label className="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-amber-700" />
                  <span>Catering Feast Style</span>
                </label>

                <div className="space-y-2">
                  {[
                    { id: 'biryani-feast', label: 'Royal Dum Biryani Feast', sub: 'High basmati rice, saffron & desi ghee' },
                    { id: 'traditional-meal', label: 'Traditional Multi-Course Meal', sub: 'Atta rotis, toor dal, vegetable subzis, pulao' },
                    { id: 'reception-buffet', label: 'Grand Reception Buffet', sub: 'Naan flours, gravies, live counters & rice' },
                    { id: 'breakfast-snacks', label: 'Haldi / Morning Tiffin', sub: 'Poha, sooji, chai tea leaves & morning oil' },
                  ].map((menu) => (
                    <button
                      key={menu.id}
                      type="button"
                      onClick={() => setEventType(menu.id as any)}
                      className={`w-full text-left p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                        eventType === menu.id
                          ? 'bg-emerald-900 text-white border-emerald-950 shadow-xs'
                          : 'bg-white text-stone-800 border-stone-200 hover:border-emerald-700 hover:bg-stone-100/60'
                      }`}
                    >
                      <span className="font-bold block text-sm">{menu.label}</span>
                      <span className={`text-[11px] block mt-0.5 ${eventType === menu.id ? 'text-emerald-200' : 'text-stone-500'}`}>
                        {menu.sub}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dessert / Sweets Checkbox */}
              <div className="pt-2 border-t border-stone-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDessert}
                    onChange={(e) => setIncludeDessert(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-800 focus:ring-emerald-700 accent-emerald-800"
                  />
                  <span className="text-xs font-semibold text-stone-800">
                    Include Traditional Sweets / Halwa / Gulab Jamun (+ Desi Ghee &amp; Sugar)
                  </span>
                </label>
              </div>

            </div>

            {/* Right Output Table Column (8 cols) */}
            <div className="lg:col-span-8 bg-stone-900 text-stone-100 p-6 sm:p-7 rounded-2xl border border-stone-800 shadow-xl space-y-6">
              
              {/* Output Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-800">
                <div>
                  <span className="text-xs font-mono text-amber-400 font-semibold tracking-wider uppercase block">
                    Calculated Estimate for {estimation.guestCount} Guests
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-white mt-0.5">
                    {estimation.eventType}
                  </h3>
                </div>

                <div className="text-left sm:text-right bg-stone-950/70 px-4 py-2.5 rounded-xl border border-stone-800">
                  <div className="text-[11px] text-stone-400 font-medium">Estimated Raw Material Total</div>
                  <div className="text-2xl font-bold text-amber-400 font-mono tabular-nums">
                    ₹{estimation.estimatedTotal.toLocaleString('en-IN')}*
                  </div>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="overflow-x-auto -mx-2 sm:mx-0">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-800 text-stone-400 uppercase tracking-wider font-mono text-[11px]">
                      <th className="py-2.5 px-3">Raw Material</th>
                      <th className="py-2.5 px-3">Calculated Qty</th>
                      <th className="py-2.5 px-3">Commercial Packaging</th>
                      <th className="py-2.5 px-3 text-right">Approx Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800/60 font-sans">
                    {estimation.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-stone-800/30 transition-colors">
                        <td className="py-3 px-3">
                          <span className="font-semibold text-white block">{item.name}</span>
                          <span className="text-[11px] text-stone-400">{item.category}</span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-amber-300 tabular-nums">
                          {item.recommendedQty} {item.unit}
                        </td>
                        <td className="py-3 px-3 text-stone-300 font-mono text-[11px]">
                          {item.packingSpec}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-stone-100 tabular-nums">
                          ₹{item.approxTotal.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Informative Footnote */}
              <p className="text-[11px] text-stone-400 border-t border-stone-800 pt-3 leading-relaxed">
                *Estimates are calculated using standard 120g–150g raw meat/rice ratios and authentic Dum Biryani standards. 
                Online orders require a ₹2,500 minimum. Free delivery applies strictly within 5 km of 19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad—no delivery beyond 5 km even paid (store pickup available).
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={handleTransferToQuote}
                  className="flex-1 py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <FileText className="w-4 h-4" />
                  <span>Transfer List to Quote Form</span>
                  <ArrowDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleCopyToClipboard}
                  className="py-3 px-4 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer border border-stone-700"
                >
                  {copiedNotification ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Copied Breakdown!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-stone-400" />
                      <span>Copy Raw List</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePrintEstimate}
                  className="py-3 px-4 rounded-lg bg-stone-800 hover:bg-stone-700 text-emerald-300 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer border border-stone-700"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>Print / Save Estimate</span>
                </button>
              </div>

            </div>

          </div>
        )}

      </div>
    </section>
  );
});
