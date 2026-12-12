# Repository Guide

This repository is the Astro application for **legaldocs.bd**, a Bangladesh document translation service. The site presents Certified (`৳650`/page) and Standard (`৳250`/page) translation, languages, document categories, testimonials, and a quote workflow with document uploads and optional delivery services.

## Stack

- Astro 7 with `@astrojs/cloudflare` server output and Wrangler
- React 19 islands via `@astrojs/react`
- TypeScript 5.9, strict Astro TS configuration, and `@/*` path alias
- Tailwind CSS 4 via `@tailwindcss/vite`
- Google Fonts CSS links for DM Sans, Plus Jakarta Sans, and italic Playfair Display
- Motion and Lucide React for existing animation and icon behavior
- Resend REST API for quote submission emails

## Project layout

```text
.
├── src/
│   ├── assets/images/                # Imported landing-page photography and avatars
│   ├── components/
│   │   ├── *.astro                   # Static landing, globe, and not-found views
│   │   └── *.tsx                     # Interactive React islands and shared chrome
│   ├── layouts/BaseLayout.astro      # Shared document head, fonts, schema, and chrome
│   ├── hooks/                        # Shared React hooks
│   ├── lib/                          # SEO schemas, FAQ/language data, email templates
│   ├── pages/
│   │   ├── index.astro               # /
│   │   ├── quote/index.astro         # /quote
│   │   └── 404.astro                 # Astro fallback and /404 view
│   ├── styles/global.css             # Tailwind v4 and preserved site styles
│   └── types/                        # Local ambient package declarations
├── public/
│   ├── assets/                       # Public logos and static imagery
│   ├── icon.svg                      # Favicon
│   └── og-image.png                  # 1200×630 social image
├── astro.config.mjs
├── package.json
└── tsconfig.json
```

## Routes and integrations

- `/`: Static Astro landing content, interactive FAQ, and `FAQPage` JSON-LD.
- `/quote`: React quote form; `?type=standard` selects Standard translation by default.
- `/404` and unmatched URLs: Branded recovery content, canonical `/404`, and `noindex, follow`.
- Quote submission: `POST /api/quote` runs in the Cloudflare Worker and uses standard Web APIs.
- Cloudflare runtime secrets are accessed through `context.locals.runtime.env`.

## Environment variables

Keep values out of source control. `.env.example` lists variable names:

- `RESEND_API_KEY`: Cloudflare Worker secret for quote email delivery.
- `RECIPIENT_EMAIL`: Cloudflare Worker variable for the incoming quote inbox.
- `APP_URL`: Canonical site origin; defaults to `https://legaldocs.bd`.
- `GEMINI_API_KEY`: Reserved and currently unused.

## Styling, SEO, and accessibility requirements

- Preserve existing Tailwind classes, CSS rules, CSS variables, spacing, colors, breakpoints, and typography.
- Keep global CSS in `src/styles/global.css`; use the Tailwind 4 Vite plugin, not the Tailwind 3 Astro integration.
- Preserve the shared `LegalService` JSON-LD and home-page `FAQPage` JSON-LD. Escape serialized JSON-LD with `.replace(/</g, '\\u003c')`.
- Keep page titles, descriptions, canonical URLs, OpenGraph/Twitter metadata, and the static social image.
- Use semantic landmarks, descriptive navigation labels, explicit form labels, and one `<h1>` per page.
- Keep keyboard interaction, focus behavior, modal semantics, form validation, and responsive navigation intact.
- Static Astro components should not hydrate. Hydrate only interactive React components using the smallest suitable `client:*` directive.
- Use Astro `<Image />` for imported static assets where supported; public-directory and React-island images use standard `<img>` with preserved dimensions and classes.

## Commands

Node.js `>=22.23.4` is required.

```bash
npm install
npm run dev
npm run check
npm run lint
npm run build
npm run start
npm run clean
npx --yes tsx --test src/lib/seo.test.ts
```
