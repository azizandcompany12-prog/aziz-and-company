import React, { useState } from 'react';
import { X, MapPin, Check, AlertTriangle } from 'lucide-react';
import { VERIFIED_FIVE_KM_ZONES, isPincodeWithinFiveKm, SHOP_INFO } from '../lib/deliveryZone';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLocation: string;
  onSelectLocation: (loc: string) => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  isOpen,
  onClose,
  currentLocation,
  onSelectLocation
}) => {
  const [customCity, setCustomCity] = useState('');
  const [customPincode, setCustomPincode] = useState('');

  if (!isOpen) return null;

  const pinReady = customPincode.length === 6;
  const pinInZone = pinReady ? isPincodeWithinFiveKm(customPincode) : null;

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPincode.trim()) return;
    const label = customCity.trim()
      ? `${customCity.trim()} – ${customPincode.trim()}`
      : `Pincode – ${customPincode.trim()}`;
    onSelectLocation(label);
    setCustomCity('');
    setCustomPincode('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/60 p-0 sm:p-4">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border border-stone-200 overflow-hidden max-h-[85vh] flex flex-col">
        <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#06281E]" />
            <h3 className="font-serif text-lg font-bold text-stone-900">
              Check Delivery Area
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer"
            aria-label="Close location selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="p-3.5 rounded-2xl bg-[#EBF3EE] border-2 border-emerald-900/15 text-sm text-emerald-950 leading-relaxed">
            <strong className="block">Retail: Free Delivery ≤5 km Only · Min Order ₹{SHOP_INFO.minOnlineOrder.toLocaleString('en-IN')}</strong>
            <span className="text-xs text-stone-700 block mt-0.5">
              Regular retail orders deliver within 5 km of <strong>{SHOP_INFO.address}</strong>. <strong>Functions &amp; Events (bulk orders):</strong> delivery is available anywhere in Hyderabad.
            </span>
          </div>

          <form onSubmit={handleCustomSubmit} className="space-y-3">
            <div className="grid grid-cols-5 gap-2">
              <input
                type="text"
                placeholder="Area / Landmark"
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                className="col-span-3 px-3.5 py-3 text-sm bg-stone-50 border-2 border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#06281E]"
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit PIN"
                value={customPincode}
                onChange={(e) => setCustomPincode(e.target.value.replace(/\D/g, ''))}
                className="col-span-2 px-3.5 py-3 text-sm font-mono font-bold tabular-nums bg-stone-50 border-2 border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#06281E]"
              />
            </div>

            {pinReady && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2 leading-snug ${
                  pinInZone
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}
              >
                {pinInZone ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>{customPincode} is inside our free 5 km zone.</strong> Orders of ₹2,000+ qualify for free delivery.
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>{customPincode} looks outside 5 km.</strong> No delivery beyond 5 km (even paid)—you can still place a ₹2,000+ order for <strong>Store Pickup</strong>.
                    </span>
                  </>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={!pinReady}
              className="w-full py-3.5 rounded-xl bg-[#06281E] hover:bg-[#093d2d] disabled:opacity-50 text-[#F5E1B5] text-sm font-bold transition-colors cursor-pointer shadow-sm"
            >
              {pinReady && !pinInZone ? 'Save Area (Store Pickup Only)' : 'Set Delivery Pincode'}
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-stone-100">
            <p className="text-xs font-bold text-stone-600">
              Nearby Free Delivery Areas (≤5 km)
            </p>
            {VERIFIED_FIVE_KM_ZONES.map((loc) => {
              const label = `${loc.area} – ${loc.pincode}`;
              const isSelected = currentLocation === label;
              return (
                <button
                  key={`${loc.area}-${loc.pincode}`}
                  type="button"
                  onClick={() => {
                    onSelectLocation(label);
                    onClose();
                  }}
                  className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-colors flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-[#06281E] border-[#06281E] text-[#F5E1B5]'
                      : 'bg-white border-stone-200 hover:border-[#06281E]/50 text-stone-800'
                  }`}
                >
                  <div>
                    <span className="text-sm font-bold block">{label}</span>
                    <span className={`text-xs ${isSelected ? 'text-emerald-100/85' : 'text-stone-500'}`}>{loc.note}</span>
                  </div>
                  {isSelected && <Check className="w-5 h-5 text-[#EBC986] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
