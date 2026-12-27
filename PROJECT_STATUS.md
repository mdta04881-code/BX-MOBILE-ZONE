# BX MOBILE ZONE — Project Status

## Current Milestone: Single-Owner Marketplace Refactor Complete
- **Firebase Project:** `gen-lang-client-0968399715`
- **Firestore Database ID:** `ai-studio-068ce37f-ec7f-4c1e-b2b6-2874f19d9b60`
- **Security Rules:** Rewritten for strict two-role RBAC (`customer` / `super_admin`), linted with ESLint, and deployed live.

## Completed
- Removed all obsolete multi-vendor / provider / vendor / seller / payout files and routes.
- Enforced strict isolation between Customer Storefront and standalone `/bx-control-center` Super Admin Portal.
- Implemented Firestore-backed catalog (categories, subcategories, products, services, inventory, coupons), checkout with live price/coupon re-verification and atomic stock decrement, order tracking, messaging, refunds, reviews, wishlist, addresses, devices, notifications, and support tickets.
- Added honest BDT default pricing (no invented exchange rates).
- Created independent Super Admin Control Center (`/bx-control-center`) with dashboard KPIs, SVG order trend chart, catalog CRUD (image upload via Firebase Storage + URL fallback), order drawer, customer controls, sandbox payment ledger, refund decisions, review moderation, support replies, analytics, content editor, notification broadcasts, settings, and immutable audit logs.
- Created importable seed taxonomy in `data/catalog_seed_taxonomy.json`.

## Known Limitations / Manual Setup Required
1. **First Super Admin Grant:** Because automatic admin promotion on Google Sign-In is forbidden and Starter Tier does not provision `firebase-admin` IAM keys, the owner must manually create `admins/{uid}` (or `roles/{uid}` with `{ role: "super_admin" }`) once in the Firebase Console.
2. **Sandbox Payments Only:** Checkout and payment ledger operate in Sandbox Mode. Live bKash/Nagad/Stripe billing requires server-side secrets and webhook verification outside the client bundle.
3. **Firebase Storage Rules:** Product/service image upload uses `uploadCatalogImage()`. Ensure Firebase Storage rules permit authenticated admin writes, or use HTTPS image URLs.
4. **Live Exchange Rates:** Multi-currency conversion is disabled unless the Super Admin enters verified rates from BDT in Settings.
5. **Email Alerts:** Password reset emails work via Firebase Auth; transactional order/status emails require a server-side email provider (currently in-app notifications are used).
