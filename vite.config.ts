import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = '/spotkoll/'

export default defineConfig({
  base,
  plugins: [
    vue(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.svg', 'icons/*.png'],
      manifest: {
        id: base,
        name: 'Solsmart – Din energi, smartare',
        short_name: 'Solsmart',
        description: 'Elpriser, solenergi och batterilagring för ditt hem.',
        lang: 'sv',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f5f7f5',
        theme_color: '#176044',
        icons: [
          { src: 'icons/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: `${base}index.html`,
        navigateFallbackAllowlist: [/^\/spotkoll\/(?:index\.html)?$/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
