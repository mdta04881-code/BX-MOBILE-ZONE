# BX MOBILE ZONE — Architecture

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Backend-as-a-Service:** Firebase Auth (Google Sign-In & Email/Password), Cloud Firestore, Firebase Storage
- **Routing:** Custom History API router (`src/lib/router.ts`) supporting clean paths without hash fragments

## Directory Structure
- `src/types/marketplace.ts` — Strict two-role TypeScript domain models
- `src/lib/firebase.ts` — Firebase app, Auth, Firestore, Storage, and `uploadCatalogImage()`
- `src/lib/firestoreApi.ts` — Typed Firestore data layer, transactional order creation, admin snapshot
- `src/lib/currency.ts` — Honest BDT base formatter + optional admin-configured conversion
- `src/lib/router.ts` — URL <-> `AppRoute` mapping for public storefront, `/account/*`, and `/bx-control-center/*`
- `src/lib/i18n.ts` — EN/BN translation dictionary
- `src/lib/catalogTree.ts` — Default 13-category storefront taxonomy
- `src/context/AppContext.tsx` — Auth/role sync, catalog cache, theme, language, currency, navigation, toasts
- `src/context/CartContext.tsx` — Persistent `localStorage` shopping cart (`bx_cart_v1`)
- `src/pages/*` — Pure customer pages (zero admin code or links)
- `src/pages/admin/*` — Standalone Super Admin Control Center (`BxControlCenter`, `AdminCatalogSections`, `AdminOperationsSections`, `adminUi`)
- `data/catalog_seed_taxonomy.json` — Verified reference taxonomy seed with provenance metadata
- `firestore.rules` — Authoritative server-side security rules deployed live

## Role Resolution Flow
1. Firebase Auth signs in the user (Google or Email/Password).
2. `ensureUserProfile()` creates `users/{uid}` strictly with `role: 'customer'`.
3. `resolveIsSuperAdmin()` checks `admins/{uid}` or `roles/{uid}` (`role in ['super_admin', 'admin']`) **only when `emailVerified === true`**.
4. `/bx-control-center/*` renders outside `<Header />` and `<Footer />` in `src/App.tsx`, enforcing an independent login gate and denying non-admin accounts with zero auto-promotion.
