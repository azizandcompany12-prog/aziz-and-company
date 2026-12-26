import React from 'react';
import { MapPin, Phone, Clock, MessageCircle, ShieldCheck, Mail, ArrowUp, ExternalLink } from 'lucide-react';
import { SHOP_INFO } from '../lib/deliveryZone';

interface FooterProps {
  onOpenOrders?: () => void;
  onShopDaily?: () => void;
  onOpenOwner?: () => void;
}

export const Footer: React.FC<FooterProps> = React.memo(({ onOpenOrders, onShopDaily, onOpenOwner }) => {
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

            <p className="text-xs text-stone-400 leading-relaxed">
              Local kirana, dry fruits, and function supply store serving families and event kitchens around Alinagar, Jahanuma Road, Hyderabad. Daily staples, 1121 Basmati, cooking oils, dry fruits, and spices under one roof.
            </p>

            <div className="pt-2 flex flex-col gap-2">
              {onOpenOrders && (
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-sm cursor-pointer"
                >
                  <span>Track In-App Orders &amp; Receipts</span>
                </button>
              )}
            </div>
          </div>

          {/* Store Location & Hours */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
              Physical Store &amp; Mandi Godown
            </h3>

            <div className="space-y-3 text-xs text-stone-400">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-stone-200 block">Retail Counter &amp; Store:</strong>
                  <span>19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad</span>
                  <span className="block text-emerald-400 text-[11px] mt-0.5">Free delivery within 5 km · Delivered within 6 hours</span>
                  <a
                    href={SHOP_INFO.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-emerald-900/70 hover:bg-emerald-800 border border-emerald-700/60 text-amber-300 text-[11px] font-bold transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-stone-200 block">Operating Hours:</strong>
                  <span>Monday – Sunday: 7:00 AM – 10:00 PM</span>
                  <span className="block text-emerald-400 text-[11px] mt-0.5">Open 365 Days including Festival Days</span>
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Catering Hotline & Contacts */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
              Helpline &amp; Wedding Desk
            </h3>

            <div className="space-y-3 text-xs text-stone-400">
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <strong className="text-stone-200 block">Daily Order &amp; Event Lines:</strong>
                  <a href="tel:+917416188179" className="block hover:text-amber-400 transition-colors font-mono">
                    +91 74161 88179
                  </a>
                  <a href="tel:+919704379729" className="block hover:text-amber-400 transition-colors font-mono">
                    +91 97043 79729
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-stone-200 block">Online Orders &amp; Delivery:</strong>
                  <span className="text-stone-300">Minimum online order is ₹2,000. Free delivery within 5 km of Alinagar, Jahanuma Road (delivered within 6 hours)—no delivery beyond 5 km even paid. Store pickup available.</span>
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
                <span>Free delivery strictly within 5 km, delivered within 6 hours</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Pay on delivery via Cash, UPI QR, or Store Account</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>GSTIN: <span className="font-mono text-stone-200">{SHOP_INFO.gstin}</span> ({SHOP_INFO.tradeName})</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>0% GST on Atta &amp; Pulses · 5% GST on other items</span>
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
              <div className="text-[11px] leading-snug">
                <div className="font-bold text-stone-100">FSSAI Registered</div>
                <div className="font-mono text-amber-300 tabular-nums">{SHOP_INFO.fssai}</div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Back to top */}
        <div className="pt-8 space-y-3 text-xs text-stone-400">
          <p className="text-[11px] text-stone-400">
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

          <div className="flex items-center gap-4">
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
