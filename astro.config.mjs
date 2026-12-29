import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { shop } from './src/config/shop.ts';

export default defineConfig({
  site: shop.url,
  trailingSlash: 'never',
  build: { format: 'file', assets: 'a' },
  integrations: [sitemap({ filter: (p) => !/(porosia|faleminderit)$/.test(p) })],
  // Skriptet dalin si skedarë, që CSP të mos ketë nevojë për 'unsafe-inline'.
  vite: { build: { assetsInlineLimit: 0 } },
});
