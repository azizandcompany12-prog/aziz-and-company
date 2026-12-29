import React from 'react';
import { ArrowLeft, ShieldCheck, FileText, Phone, Mail, MapPin } from 'lucide-react';
import { SHOP_INFO } from '../lib/deliveryZone';

interface LegalPageProps {
  section: 'terms' | 'privacy';
  onSwitchSection: (section: 'terms' | 'privacy') => void;
  onBackHome: () => void;
}

const LAST_UPDATED = 'December 28, 2026';

export const LegalPage: React.FC<LegalPageProps> = React.memo(({
  section,
  onSwitchSection,
  onBackHome,
}) => {
  const isTerms = section === 'terms';

  return (
    <section className="py-10 sm:py-14 bg-[#FAF9F5] border-b border-stone-200 min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#06281E] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Store</span>
          </button>

          <div className="inline-flex rounded-xl bg-white border border-stone-200 p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => onSwitchSection('terms')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                isTerms
                  ? 'bg-[#06281E] text-[#F5E1B5]'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Terms &amp; Conditions</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchSection('privacy')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                !isTerms
                  ? 'bg-[#06281E] text-[#F5E1B5]'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Privacy Policy</span>
            </button>
          </div>
        </div>

        <article className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="bg-[#05231A] text-white px-6 sm:px-8 py-7 space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#EBC986] font-mono">
              {SHOP_INFO.name} · Est. 1977 · Hyderabad
            </p>
            <h1 className="font-serif text-2xl sm:text-4xl font-bold text-white leading-tight">
              {isTerms ? 'Terms & Conditions' : 'Privacy Policy'}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85">
              Last updated: {LAST_UPDATED} · Applies to www.azizco.store and in-app orders
            </p>
          </div>

          <div className="px-6 sm:px-8 py-7 sm:py-9 space-y-7 text-sm sm:text-[15px] text-stone-700 leading-relaxed">
            {isTerms ? (
              <>
                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    1. About {SHOP_INFO.name}
                  </h2>
                  <p>
                    Welcome to <strong>{SHOP_INFO.name}</strong> (GSTIN:{' '}
                    <span className="font-mono">{SHOP_INFO.gstin}</span>, FSSAI Reg:{' '}
                    <span className="font-mono">{SHOP_INFO.fssai}</span>), located at{' '}
                    {SHOP_INFO.registeredAddress}. By browsing this website, submitting an event
                    quote, or placing an order online, you agree to these Terms &amp; Conditions.
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    2. Products, Pricing &amp; Minimum Order
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      Product photos are for reference only; actual brand packaging, grain size, or
                      appearance may vary slightly by fresh stock batch.
                    </li>
                    <li>
                      Prices follow prevailing store and market rates and may change without prior
                      notice. Once an order is placed and confirmed, the total shown on your order
                      receipt applies.
                    </li>
                    <li>
                      The minimum online retail order value is{' '}
                      <strong>₹{SHOP_INFO.minOnlineOrder.toLocaleString('en-IN')}</strong>. For
                      smaller purchases, please visit our Alinagar store counter during opening
                      hours ({SHOP_INFO.hours}).
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    3. Delivery Zone &amp; Store Pickup
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Retail Shopping Orders:</strong> Free same-day delivery is available
                      within <strong>5 km</strong> of our store at {SHOP_INFO.address}. Beyond 5 km,
                      delivery is available all over Hyderabad with distance charges (₹10 per extra km,
                      min ₹30, max ₹300) calculated automatically from your map pin.
                    </li>
                    <li>
                      <strong>Functions &amp; Events Bulk Orders:</strong> Delivery is available{' '}
                      <strong>anywhere in Hyderabad</strong> subject to order confirmation, schedule
                      availability, and any agreed transport details.
                    </li>
                    <li>
                      <strong>Store Pickup:</strong> You may opt to pick up your confirmed order
                      directly from our Alinagar counter between 7:00 AM and 10:00 PM daily.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    4. Payments
                  </h2>
                  <p>
                    We accept two payment modes for online orders:{' '}
                    <strong>Cash on Delivery (COD)</strong> and <strong>Online Payment</strong>{' '}
                    (processed securely via Razorpay using UPI, cards, or net banking). Online
                    payments are confirmed only after payment verification succeeds.{' '}
                    {SHOP_INFO.name} never collects or stores your card number, CVV, or UPI PIN.
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    5. Cancellations, Returns &amp; Refunds
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>15-Minute Cancellation Window:</strong> You may cancel an order
                      directly from <em>My Orders</em> within <strong>15 minutes</strong> of placing
                      it, provided packing/dispatch has not already begun.
                    </li>
                    <li>
                      <strong>Damaged or Incorrect Items:</strong> Because groceries, dry fruits,
                      and bulk food items are perishable consumables, opened or used packs cannot be
                      returned. If an item arrives damaged, wrong, or short in quantity, please
                      contact us on the <strong>same day of delivery</strong> with your Order ID.
                    </li>
                    <li>
                      <strong>Refund Timeline:</strong> Approved refunds for verified online
                      payments are initiated back to your original payment method and typically
                      reflect within <strong>5–7 business days</strong>, depending on your bank or
                      UPI provider.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    6. Functions, Wedding &amp; Catering Quotes
                  </h2>
                  <p>
                    Custom quote requests submitted through our website are treated as inquiries
                    only. Final rates, exact pack sizes, delivery slot, and venue logistics are
                    confirmed by phone or WhatsApp before dispatch.
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    7. Smart Slip Scanner &amp; Voice Search
                  </h2>
                  <p>
                    Our photo list scanner and optional voice search are helper tools provided for
                    your convenience. Handwritten slips and speech recognition can occasionally
                    misread names or weights—please review and edit every item carefully before
                    adding to cart or sending a quote.
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    8. Customer Responsibilities &amp; Governing Law
                  </h2>
                  <p>
                    Please provide an accurate phone number, landmark, and delivery address so our
                    staff can reach you without delay. Misuse of the site, fraudulent orders, or
                    abusive conduct may result in order refusal. These Terms are governed by the
                    laws of India, and any disputes shall fall under the jurisdiction of the courts
                    in <strong>Hyderabad, Telangana</strong>.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    1. Overview
                  </h2>
                  <p>
                    <strong>{SHOP_INFO.name}</strong> values your privacy and handles personal data
                    responsibly in line with applicable Indian data protection guidelines. This
                    Privacy Policy explains what information we collect when you use{' '}
                    <strong>www.azizco.store</strong>, how we use it, and how to contact us for
                    updates or deletion requests.
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    2. Information We Collect
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Order &amp; Contact Details:</strong> Name, phone number, email
                      address (if provided or signed in), delivery address, area/landmark, pincode,
                      and optional delivery notes.
                    </li>
                    <li>
                      <strong>Orders &amp; Event Quotes:</strong> Items ordered, payment mode,
                      transaction reference ID (for online payments), order status, and wedding or
                      function quote details (event date, guest count, menu, and grocery list).
                    </li>
                    <li>
                      <strong>Optional Uploaded Slip Photos:</strong> If you use the Smart Slip
                      Scanner or attach a grocery list photo to a quote, that image is processed to
                      extract text or shared with our store team to prepare your rate estimate.
                    </li>
                    <li>
                      <strong>Preferences Stored on Your Device:</strong> Cart contents, saved
                      wishlist items, selected delivery area, and quick access to recent orders.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    3. How We Use Your Information
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>To pack, confirm, deliver, or prepare pickup for your grocery orders.</li>
                    <li>
                      To respond to Functions &amp; Events quote requests via phone or WhatsApp.
                    </li>
                    <li>
                      To notify our store team immediately when an order is placed, cancelled, or a
                      quote is submitted so your order is handled promptly.
                    </li>
                    <li>
                      To verify online payments, process eligible refunds, and maintain records
                      required for accounting and GST billing.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    4. Payments &amp; Security
                  </h2>
                  <p>
                    Online payments are processed through <strong>Razorpay</strong> over encrypted
                    HTTPS connections. We never receive or store your full card number, CVV,
                    banking password, or UPI PIN. We apply access controls and server-side
                    verification to help safeguard customer records; however, no online service can
                    guarantee absolute immunity from risk.
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    5. Third-Party Services We Rely On
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Supabase:</strong> Secure cloud database, user login, and storage for
                      orders, quotes, catalog, and uploaded store media.
                    </li>
                    <li>
                      <strong>Razorpay:</strong> Secure online payment processing and verification.
                    </li>
                    <li>
                      <strong>Slip Reading Services:</strong> When you tap to scan a photo slip, the
                      compressed image may be sent to our configured AI vision reader (or read
                      directly inside your browser via the built-in Offline Reader).
                    </li>
                    <li>
                      <strong>WhatsApp, Phone &amp; Instagram Links:</strong> External links open
                      only when you click them and are governed by those platforms&apos; own privacy
                      policies.
                    </li>
                    <li>
                      <strong>Optional Voice Search:</strong> Only activates if you tap a microphone
                      icon and uses your browser&apos;s built-in speech recognition. We do not
                      record or store microphone audio on our servers.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    6. Cookies &amp; Local Storage
                  </h2>
                  <p>
                    We use essential browser storage (localStorage and session tokens) to keep
                    your cart, saved items, selected delivery area, and signed-in session working
                    reliably. We do not sell or rent your personal information to marketers or data
                    brokers.
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    7. Data Retention &amp; Your Choices
                  </h2>
                  <p>
                    We retain order and invoice records as needed for customer support, warranty, and
                    tax/GST compliance. You may update your profile details anytime in{' '}
                    <em>Account</em>, clear device storage from your browser settings, or contact us
                    to request correction or deletion of your personal data (subject to legal
                    record-keeping obligations).
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-[#06281E]">
                    8. Children&apos;s Privacy &amp; Updates
                  </h2>
                  <p>
                    This storefront is intended for adults placing household or event grocery
                    orders. We may update this Privacy Policy from time to time; the latest version
                    and updated date will always be shown on this page.
                  </p>
                </div>
              </>
            )}

            <div className="pt-6 border-t border-stone-200 bg-[#EBF3EE] rounded-xl p-5 space-y-2.5">
              <h2 className="font-serif text-base sm:text-lg font-bold text-[#06281E]">
                Contact {SHOP_INFO.name}
              </h2>
              <p className="text-xs sm:text-sm text-stone-700">
                For order support, refund inquiries, or privacy/data requests, reach us directly:
              </p>
              <div className="space-y-1.5 text-xs sm:text-sm text-stone-800">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#06281E] shrink-0 mt-0.5" />
                  <span>{SHOP_INFO.registeredAddress}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#06281E] shrink-0" />
                  <a href="tel:+917416188179" className="font-mono font-bold hover:underline">
                    {SHOP_INFO.phones[0]}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#06281E] shrink-0" />
                  <a
                    href={`mailto:${SHOP_INFO.email}`}
                    className="font-semibold hover:underline break-all"
                  >
                    {SHOP_INFO.email}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
});
