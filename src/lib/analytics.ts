/**
 * Optional Google Analytics 4 (GA4) & Google Tag Manager (GTM) loader.
 * Configured strictly through public Vite env vars (no hardcoded tracking IDs):
 *   - VITE_GA4_MEASUREMENT_ID (e.g. G-XXXXXXXXXX)
 *   - VITE_GTM_ID             (e.g. GTM-XXXXXXX)
 *
 * When neither variable is set, this module is a zero-cost no-op.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA4_RE = /^G-[A-Z0-9]{4,20}$/i;
const GTM_RE = /^GTM-[A-Z0-9]{4,20}$/i;

let initialized = false;

export function initAnalytics(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  initialized = true;

  const env = import.meta.env as Record<string, string | undefined>;
  const ga4Id = (env.VITE_GA4_MEASUREMENT_ID || env.MEASUREMENT_ID || '').trim();
  const gtmId = (env.VITE_GTM_ID || env.GTMID || '').trim();

  // Google Tag Manager (skip if already injected in index.html at build time)
  const gtmAlreadyLoaded = Boolean(
    document.querySelector('script[src*="googletagmanager.com/gtm.js"]')
  );
  if (GTM_RE.test(gtmId) && !gtmAlreadyLoaded) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

    const gtmScript = document.createElement('script');
    gtmScript.async = true;
    gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(gtmScript);
  }

  // Google Analytics 4 (gtag.js)
  if (GA4_RE.test(ga4Id)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', ga4Id, { send_page_view: true });

    const gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
    document.head.appendChild(gaScript);
  }
}
