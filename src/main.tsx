import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initAnalytics} from './lib/analytics';
import {registerPushServiceWorker} from './lib/ownerAlerts';

initAnalytics();

if (typeof window !== 'undefined') {
  const scheduleSw = () => {
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
    if (ric) ric(() => void registerPushServiceWorker(), { timeout: 3000 });
    else window.setTimeout(() => void registerPushServiceWorker(), 1500);
  };
  if (document.readyState === 'complete') scheduleSw();
  else window.addEventListener('load', scheduleSw, { once: true });

  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };
}

createRoot(document.getElementById('root')!).render(<App />);
