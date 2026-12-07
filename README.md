# DIOKS FashionSuite

Digital measurement book, customer record, project tracker, and WhatsApp reminder suite for tailors. Built with React 19, Vite, TypeScript, Tailwind CSS v4, TanStack Query, and React Router inside a phone-first 430px frame.

## Run locally

```bash
npm install
npm run dev        # Vite dev server on port 3000
npm run typecheck  # tsc --noEmit
npm test           # Vitest unit tests
npm run build      # Production SPA bundle into dist/
```

## Demo accounts (local seed data)

Password for all three accounts: `demo1234`

| Email | Scenario |
|---|---|
| `adaeze@dioks.app` | Active studio, 9-day trial, 6 customers, 8 projects, garment measurements, 2 customers in Recently deleted, referrals, and 6 WhatsApp templates |
| `expired@dioks.app` | Expired subscription — read-only mode active; renewing restores editing immediately |
| `new@dioks.app` | New account without a business profile — opens the onboarding flow |

## Structure

```
src/
  components/       # Layout shell (AppFrame, Screen) and design-system UI primitives
  data/             # Types, repository contract, garment catalogue, WhatsApp defaults, local mock repository
  features/         # Auth, business profile, categories, customers, due engine, measurements, onboarding, projects, settings, subscription, WhatsApp
  lib/              # Dates, timezone helpers, phone formatting, units, project status machine, storage, image picker
  pages/            # Route screens (public, auth, onboarding, app tabs, detail/edit/settings flows)
  theme/            # Design tokens (colours, typography, spacing, shadows, washes)
```
