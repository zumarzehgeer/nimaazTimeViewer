import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { cloudflareAnalytics } from './build/cloudflareAnalytics'
import { previewHeaders } from './build/securityHeaders'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Read like the app's own VITE_ variables: build environment first, then .env files.
    cloudflareAnalytics(loadEnv(mode, process.cwd(), 'VITE_').VITE_CF_ANALYTICS_TOKEN),
    VitePWA({
      injectRegister: false,
      registerType: 'autoUpdate',
      // Retiring an old host: replace its installed worker with one that removes itself.
      selfDestroying: Boolean(process.env.VITE_MOVED_TO),
      // manifest is provided via public/manifest.webmanifest
      manifest: false,
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      workbox: {
        // Manual account-only registration still needs the original auto-update behavior.
        skipWaiting: true,
        clientsClaim: true,
        // API requests must reach the network, never the cached app shell.
        navigateFallbackDenylist: [/^\/api\//],
        // Pre-cache everything Vite builds
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          // Google Fonts stylesheets — revalidate in background
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-stylesheets' },
          },
          // Google Fonts files — cache first, 1 year TTL
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 365 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  preview: { headers: previewHeaders() },
  server: {
    proxy: {
      '/api/hadith': {
        target: 'https://hadithapi.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/hadith/, '/public/api/hadiths/'),
      },
    },
  },
}))
