import { defineConfig } from '@cloudflare/config';

export default defineConfig({
  worker: {
    name: 'web',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    assets: {
      notFoundHandling: '404-page',
    },
  },
});
