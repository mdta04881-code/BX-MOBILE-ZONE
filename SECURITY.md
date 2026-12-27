# BX MOBILE ZONE — Security Documentation

## Core Controls
1. **Strict Two-Role RBAC (`customer` / `super_admin`):**
   - No `provider`, `vendor`, or `seller` roles exist anywhere in code or rules.
   - `firestore.rules` enforces `isAdmin()` by checking `request.auth.token.email_verified == true` AND existence of `admins/{uid}` or `roles/{uid}` with `role in ['super_admin', 'admin']`.
2. **Zero Auto-Admin Promotion:**
   - Google Sign-In and email registration **always** create `users/{uid}` with `role: 'customer'`.
   - No email string matching grants admin privileges in either client code or Firestore rules.
   - Customers cannot modify their own `role` or `accountStatus` fields.
3. **Complete Customer / Admin UI Separation:**
   - Customer navigation, footer, account portal, and auth pages contain zero links, mentions, or routes to `/bx-control-center`.
   - `/bx-control-center` has no self-registration form and renders an explicit "Access Denied" screen for non-admin sessions.
4. **Authoritative Order Pricing & Atomic Stock Control:**
   - `createMarketplaceOrder()` ignores client-supplied cart totals and re-fetches live product/service prices and coupon rules from Firestore.
   - Stock decrement and coupon `usedCount` increment occur inside a Firestore `runTransaction()`.
5. **Safe Rendering & Input Clamping:**
   - React JSX auto-escaping prevents raw HTML/XSS injection.
   - All user inputs written to Firestore are trimmed and length-clamped; image URLs are validated to `https://` / `http://` / relative paths.
6. **Immutable Audit Trail:**
   - Sensitive admin actions write to `auditLogs`, where `update` and `delete` are denied by `firestore.rules`.
7. **Secrets & Payments Hygiene:**
   - Zero private API keys or gateway secrets exist in the client bundle. Payments remain strictly in Sandbox Mode until server-side gateway routes are integrated.
