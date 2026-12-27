# BX MOBILE ZONE — Changelog

## v2.0.0 — Single-Owner Direct Marketplace Refactor
### Breaking / Architectural Changes
- Removed multi-vendor model completely (deleted provider signup, provider listing directory, provider dashboard, provider assignments, commissions, earnings, and payouts).
- Enforced strict two-role model: `customer` and `super_admin`.
- Separated the Super Admin Portal into standalone `/bx-control-center/*` with its own login gate, sidebar, and layout (no customer Header or Footer).
- Removed all `/bx-control-center` links, role selectors, and admin hints from the customer storefront and account portal.

### Added
- `src/pages/admin/BxControlCenter.tsx`, `AdminCatalogSections.tsx`, `AdminOperationsSections.tsx`, `adminUi.ts` (17 operational admin sections + SVG dashboard chart + CSV/JSON export).
- `src/pages/CustomerAccountPage.tsx` full `/account/*` customer dashboard.
- `coupons`, `inventory`, `notifications`, `wishlist`, and `siteSettings/public` Firestore collections and rules.
- Atomic Firestore transaction in `createMarketplaceOrder()` for price re-verification, coupon validation, and stock decrement.
- Firebase Storage upload helper `uploadCatalogImage()` with HTTPS URL fallback.
- Honest BDT base currency formatting (no invented exchange rates).
- `data/catalog_seed_taxonomy.json` with documented source provenance and policy exclusions.
- All 9 root project documentation markdown files.

### Security
- Rewrote and deployed `firestore.rules` enforcing `email_verified == true` and `admins/{uid}` / `roles/{uid}` check for all admin actions.
- Zero auto-promotion on Google Sign-In or email matching.
