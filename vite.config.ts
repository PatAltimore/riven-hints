import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Relative paths so the site works under https://<user>.github.io/<repo>/.
  base: './',
  plugins: [
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Riven hint companion',
        short_name: 'Riven Hints',
        description: 'Spoiler-safe hints, progress tracker and clue notebook for Riven (1997).',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0b1718',
        theme_color: '#0b1718',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
