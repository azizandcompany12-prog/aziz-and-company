import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const GTM_RE = /^GTM-[A-Z0-9]{4,20}$/i;

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const gtmId = (env.VITE_GTM_ID || env.GTMID || process.env.VITE_GTM_ID || process.env.GTMID || '').trim();
  const validGtmId = GTM_RE.test(gtmId) ? gtmId : '';

  return {
    envPrefix: ['VITE_', 'GTMID', 'MEASUREMENT_ID'],
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inject-gtm-html',
        transformIndexHtml(html) {
          if (!validGtmId) return html;
          const headSnippet = `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${validGtmId}');</script>`;
          const bodySnippet = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${validGtmId}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;
          return html
            .replace('</head>', `    ${headSnippet}\n  </head>`)
            .replace(
              /(<body[^>]*>)/i,
              `$1\n    ${bodySnippet}`
            );
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('@supabase/')) return 'supabase-vendor';
            if (id.includes('lucide-react')) return 'icons-vendor';
            if (id.includes('react-dom') || id.includes('/react/')) return 'react-vendor';
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
