import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initAnalytics} from './lib/analytics';

initAnalytics();

if (typeof document !== 'undefined') {
  const fontHref =
    'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = fontHref;
  document.head.appendChild(link);
}

createRoot(document.getElementById('root')!).render(<App />);
