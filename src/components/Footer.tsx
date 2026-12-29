import React from 'react';
import { MapPin, Phone, Clock, MessageCircle, ShieldCheck, Mail, ArrowUp, ExternalLink } from 'lucide-react';
import { SHOP_INFO } from '../lib/deliveryZone';

interface FooterProps {
  onOpenOrders?: () => void;
  onShopDaily?: () => void;
  onOpenOwner?: () => void;
  onOpenTerms?: () => void;
  onOpenPrivacy?: () => void;
}

export const Footer: React.FC<FooterProps> = React.memo(({ onOpenOrders, onShopDaily, onOpenOwner, onOpenTerms, onOpenPrivacy }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <footer id="store-contact" className="cv-auto bg-stone-950 text-stone-300 pt-16 pb-36 lg:pb-24 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-stone-800">
          
          {/* Brand & Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="font-serif text-2xl font-bold tracking-tight text-white">
                Aziz&amp;co.
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/40 uppercase tracking-widest font-mono">
                Est. 1977
              </span>
            </div>

            <p className="text-sm text-stone-300 leading-relaxed">
              Local kirana, dry fruits, and function supply store serving families and event kitchens around Alinagar, Jahanuma Road, Hyderabad. Daily staples, 1121 Basmati, cooking oils, dry fruits, and spices under one roof.
            </p>

            <div className="pt-2 flex flex-col gap-2">
              {onOpenOrders && (
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-sm font-bold transition-colors shadow-sm cursor-pointer"
                >
                  <span>Track In-App Orders &amp; Receipts</span>
                </button>
              )}
            </div>
          </div>

          {/* Store Location & Hours */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Physical Store &amp; Mandi Godown
            </h3>

            <div className="space-y-3 text-sm text-stone-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                <div>
                  <strong className="text-white block">Retail Counter &amp; Store:</strong>
                  <span>19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad</span>
                  <span className="block text-emerald-400 text-xs font-semibold mt-0.5">Free ≤5 km · All Hyderabad delivery (charges after 5 km)</span>
                  <a
                    href={SHOP_INFO.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-2 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 border border-emerald-700/60 text-amber-300 text-xs font-bold transition-colors"
                  >
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                <div>
                  <strong className="text-white block">Operating Hours:</strong>
                  <span>Monday – Sunday: 7:00 AM – 10:00 PM</span>
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Catering Hotline & Contacts */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Helpline &amp; Wedding Desk
            </h3>

            <div className="space-y-3 text-sm text-stone-300">
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
                <div className="space-y-1.5">
                  <strong className="text-white block">Daily Order &amp; Event Line:</strong>
                  <a href="tel:+917416188179" className="block hover:text-amber-400 transition-colors font-mono font-semibold">
                    +91 74161 88179
                  </a>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={SHOP_INFO.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                    {SHOP_INFO.instagramUrl && (
                      <a
                        href={SHOP_INFO.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold transition-colors"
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

              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-stone-200 block">Online Orders &amp; Delivery:</strong>
                  <span className="text-stone-300">Minimum online order is ₹2,000. Free delivery within 5 km of Alinagar, Jahanuma Road. Beyond 5 km, delivery is available all over Hyderabad with distance charges (₹10/extra km, min ₹30). Store pickup is always free.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-stone-200 block">Email &amp; Trade Inquiries:</strong>
                  <a href="mailto:azizandcompany12@gmail.com" className="hover:text-amber-400 transition-colors break-all">
                    azizandcompany12@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Order & Delivery Policy */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
              Order &amp; Delivery Terms
            </h3>

            <div className="space-y-2.5 text-xs text-stone-400">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Minimum online order ₹2,000 (visit store for smaller orders)</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Free ≤5 km · All-Hyderabad delivery after 5 km</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Pay via Cash on Delivery (COD) or Online Payment</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>GSTIN: <span className="font-mono text-stone-200">{SHOP_INFO.gstin}</span> ({SHOP_INFO.tradeName})</span>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2.5 bg-stone-900/90 border border-stone-800 rounded-lg p-2.5">
              <img
                src={SHOP_INFO.fssaiImage}
                alt={`FSSAI Registration ${SHOP_INFO.fssai}`}
                loading="lazy"
                decoding="async"
                width={48}
                height={48}
                className="w-12 h-12 rounded bg-[#FFFDF7] object-contain shrink-0"
              />
              <div className="text-xs leading-snug">
                <div className="font-bold text-stone-100">FSSAI Registered</div>
                <div className="font-mono text-amber-300 tabular-nums">{SHOP_INFO.fssai}</div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Back to top */}
        <div className="pt-8 space-y-3 text-xs text-stone-400">
          <p className="text-xs text-stone-400">
            {SHOP_INFO.imageDisclaimer}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
              <span>&copy; {new Date().getFullYear()} Aziz&amp;co. All rights reserved.</span>
              <span>·</span>
              <span className="font-mono">GSTIN: {SHOP_INFO.gstin}</span>
              <span>·</span>
              <span className="font-mono">FSSAI: {SHOP_INFO.fssai}</span>
            </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-2">
            {onOpenTerms && (
              <button
                type="button"
                onClick={onOpenTerms}
                className="text-stone-400 hover:text-amber-300 transition-colors cursor-pointer underline-offset-4 hover:underline"
              >
                Terms &amp; Conditions
              </button>
            )}
            {onOpenPrivacy && (
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-stone-400 hover:text-amber-300 transition-colors cursor-pointer underline-offset-4 hover:underline"
              >
                Privacy Policy
              </button>
            )}
            {onOpenOwner && (
              <button
                type="button"
                onClick={onOpenOwner}
                className="text-stone-400 hover:text-amber-300 transition-colors cursor-pointer underline-offset-4 hover:underline"
              >
                Owner Login
              </button>
            )}
            <button
              onClick={scrollToTop}
              className="flex items-center gap-1.5 text-stone-400 hover:text-white transition-colors cursor-pointer"
            >
              <span>Back to top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
          </div>
        </div>

      </div>
    </footer>
  );
});
