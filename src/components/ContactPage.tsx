import React from 'react';
import { MapPin, Phone, Clock, Mail, ShieldCheck, Truck, CreditCard, MessageSquareQuote, MessageCircle, ShoppingBag, ExternalLink } from 'lucide-react';
import { SHOP_INFO } from '../lib/deliveryZone';

interface ContactPageProps {
  onShopDaily: () => void;
  onRequestQuote: () => void;
}

export const ContactPage: React.FC<ContactPageProps> = React.memo(({ onShopDaily, onRequestQuote }) => {
  return (
    <section className="py-10 sm:py-16 bg-[#FAF9F5] border-b border-stone-200 min-h-[65vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 font-mono">
            Est. 1977 · Hyderabad
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#06281E]">
            Visit or Contact Aziz&amp;co.
          </h1>
          <p className="text-sm sm:text-base text-stone-600">
            Daily kirana, dry fruits, spices, and function essentials direct from our Alinagar store.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EBF3EE] text-[#06281E] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-stone-900 text-sm">Store &amp; Pickup Address</h2>
                <p className="text-sm text-stone-700 mt-1">{SHOP_INFO.address}</p>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">{SHOP_INFO.registeredAddress}</p>
                <a
                  href={SHOP_INFO.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-3 px-3.5 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-4 border-t border-stone-100">
              <div className="w-10 h-10 rounded-xl bg-[#EBF3EE] text-[#06281E] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-stone-900 text-sm">Opening Hours</h2>
                <p className="text-sm text-stone-700 mt-1">{SHOP_INFO.hours}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FBF2E4] text-amber-800 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h2 className="font-bold text-stone-900 text-sm">Phone, WhatsApp &amp; Social</h2>
                <a href="tel:+917416188179" className="block text-base font-mono font-bold text-[#06281E] hover:underline">
                  +91 74161 88179
                </a>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={SHOP_INFO.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>WhatsApp</span>
                  </a>
                  {SHOP_INFO.instagramUrl && (
                    <a
                      href={SHOP_INFO.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold transition-colors"
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <circle cx="12" cy="12" r="4" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>
                      <span>Instagram</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-4 border-t border-stone-100">
              <div className="w-10 h-10 rounded-xl bg-[#FBF2E4] text-amber-800 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-stone-900 text-sm">Email &amp; Trade Desk</h2>
                <a href={`mailto:${SHOP_INFO.email}`} className="text-sm text-[#06281E] font-medium hover:underline break-all mt-1 block">
                  {SHOP_INFO.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs flex flex-col sm:flex-row items-center gap-6">
          <img
            src={SHOP_INFO.fssaiImage}
            alt={`FSSAI Registration Number ${SHOP_INFO.fssai}`}
            className="w-36 h-36 object-contain rounded-xl border border-stone-200 bg-[#FFFDF7] p-2 shrink-0"
          />
          <div className="space-y-2.5 text-center sm:text-left flex-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Licensed Store</span>
            </div>
            <h2 className="font-serif text-xl font-bold text-stone-900">{SHOP_INFO.name}</h2>
            <div className="text-xs sm:text-sm text-stone-700 space-y-1 font-mono tabular-nums">
              <div>FSSAI Reg. No.: <strong>{SHOP_INFO.fssai}</strong></div>
              <div>GSTIN: <strong>{SHOP_INFO.gstin}</strong></div>
            </div>
            <div className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1 text-xs text-stone-600 pt-1">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-[#06281E]" /> Free ≤5 km (Min ₹2,000) · All Hyderabad (charges after 5 km)
              </span>
              <span className="inline-flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5 text-[#06281E]" /> COD &amp; Online Payment
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onShopDaily}
            className="px-6 py-3 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-[#EBC986]" />
            <span>Shop Everyday Essentials</span>
          </button>
          <button
            type="button"
            onClick={onRequestQuote}
            className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <MessageSquareQuote className="w-4 h-4" />
            <span>Request Function Quote</span>
          </button>
        </div>
      </div>
    </section>
  );
});
