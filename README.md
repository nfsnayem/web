# legaldocs.bd

Certified and standard document translation services in Bangladesh, with an interactive quote flow, Notary Public attestation, MoFA e-Apostille assistance, and nationwide printed delivery.

## Stack

- Astro 7 with `@astrojs/cloudflare` server output
- React 19 islands for interactive forms, navigation, dialogs, and accordions
- TypeScript 5.9, Tailwind CSS 4 via `@tailwindcss/vite`
- Cloudflare Worker quote email delivery through Resend

## Routes and features

| Route | Implementation |
| --- | --- |
| `/` | Static Astro landing page, interactive FAQ, and FAQPage JSON-LD |
| `/quote` | React quote form; `?type=standard` opens the standard translation option |
| `/404` and unmatched paths | Branded recovery view with `noindex, follow` |
| `POST /api/quote` | Cloudflare Worker endpoint for validated quote requests and Resend delivery |

Quote requests accept up to 10 files, each up to 100 MB. The Worker attaches up to 20 MB total to Resend emails.

## Project structure

- `src/pages/` — Static Astro routes
- `src/layouts/BaseLayout.astro` — shared metadata, Google Fonts, JSON-LD, and React chrome
- `src/components/` — static Astro components and hydrated React islands
- `src/hooks/` — shared React hooks
- `src/lib/` — shared SEO/schema, email-template, FAQ, and language data
- `src/styles/global.css` — Tailwind CSS 4 and existing global styles
- `src/types/` — local ambient package declarations
- `src/assets/images/`, `public/assets/` — site imagery and logos

## Environment

Copy `.env.example` to `.env.local` for local development. Set these values in the runtime environment:

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Cloudflare Worker secret for quote email delivery |
| `RECIPIENT_EMAIL` | Incoming quote inbox; defaults to `hello@legaldocs.bd` |
| `APP_URL` | Canonical site origin; defaults to `https://legaldocs.bd` |
| `GEMINI_API_KEY` | Reserved placeholder; not used by current routes |

## Development and validation

Node.js `>=22.23.4` is required.

```bash
npm install
npm run dev       # Astro dev server
npm run check     # Astro and TypeScript diagnostics
npm run lint      # ESLint for TypeScript and Astro
npm run build     # Cloudflare Worker production build
npm run preview   # Build and run in the Cloudflare local runtime
npm run deploy    # Build and deploy to Cloudflare Workers
npm run cf-typegen # Generate Cloudflare build configuration
npm run clean     # Remove dist/
npx --yes tsx --test src/lib/seo.test.ts
```

The site loads local Lausanne and Tabler Icons WOFF2 assets from `public/fonts/`. The static OpenGraph/Twitter image is `public/og-image.png` (1200×630).
