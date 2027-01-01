import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import createOrderHandler from './api/razorpay/create-order.ts';
import verifyPaymentHandler from './api/razorpay/verify.ts';
import scanListHandler from './api/scan-list.ts';
import cleanListHandler from './api/clean-list.ts';
import notifyOwnerHandler from './api/notify-owner.ts';
import pushSubscribeHandler from './api/push-subscribe.ts';
import aiCallOrderHandler from './api/ai-call-order.ts';
import catalogHandler from './api/catalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  const isProd = process.env.NODE_ENV === 'production';
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://checkout.razorpay.com https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com https://cdn.jsdelivr.net; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' data: blob: https://*.supabase.co wss://*.supabase.co https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.googletagmanager.com https://cdn.jsdelivr.net https://tessdata.projectnaptha.com; frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://www.googletagmanager.com https://www.instagram.com; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self' https://api.razorpay.com; upgrade-insecure-requests"
      );
    }
    res.setHeader(
      'Permissions-Policy',
      'geolocation=(), microphone=(self), camera=(self), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com")'
    );
    next();
  });

  app.post('/api/scan-list', express.json({ limit: '4mb' }), (req, res) => {
    void scanListHandler(req, res);
  });

  app.use(express.json({ limit: '32kb' }));
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  app.post('/api/razorpay/create-order', (req, res) => {
    void createOrderHandler(req, res);
  });

  app.post('/api/razorpay/verify', (req, res) => {
    void verifyPaymentHandler(req, res);
  });

  app.post('/api/notify-owner', (req, res) => {
    void notifyOwnerHandler(req, res);
  });

  app.post('/api/clean-list', (req, res) => {
    void cleanListHandler(req, res);
  });

  app.all('/api/push-subscribe', (req, res) => {
    void pushSubscribeHandler(req, res);
  });

  app.all('/api/ai-call-order', (req, res) => {
    void aiCallOrderHandler(req, res);
  });

  app.get('/api/catalog', (req, res) => {
    void catalogHandler(req, res);
  });

  const port = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
