import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'legaldocsbd',
    compatibilityDate: '2026-12-12',
    compatibilityFlags: ['nodejs_als'],
    assets: {
      notFoundHandling: '404-page',
    },
  },
});
