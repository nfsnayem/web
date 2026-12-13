import { defineConfig } from '@cloudflare/config';

export default defineConfig({
  worker: {
    name: 'legaldocsbd',
    compatibilityDate: '2026-12-13',
    compatibilityFlags: ['nodejs_compat'],
    assets: {
      notFoundHandling: '404-page',
    },
  },
});
