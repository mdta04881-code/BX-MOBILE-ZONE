# BX MOBILE ZONE — Security Specification (Phase 0)

## 1. Data Invariants

1. **Strict Three-Category Scope**: Every service and order `categoryId` must be one of `mobile-repair`, `mobile-software`, or `social-media`. No other main category is allowed.
2. **Zero Self-Assigned Roles**: A user creating `/users/{uid}` can only set `role: 'customer'`. Users can never promote themselves to `provider` or `admin` by modifying profile documents. Admin privileges require `admins/{uid}` or the verified bootstrapped admin email (`email_verified == true`).
3. **PII Isolation**: Public `/providers/{providerId}` profiles never store private email, phone, or street addresses. Private `/users/{uid}`, `/users/{uid}/addresses`, `/users/{uid}/devices`, and `/providerApplications/{uid}` are restricted strictly to owner or Super Admin.
4. **Order Party Isolation**: Only the `customerId`, assigned `providerId`, or an authorized Super Admin can read, list, or append history/messages to `/orders/{orderId}`.
5. **Payment Mode Honesty**: Client-created orders must declare `paymentMode: 'sandbox'` and `paymentStatus: 'sandbox_pending'` (or `'sandbox_authorized'` when confirmed via test checkout only). No live gateway claim is stored by clients.
6. **Terminal State Locking**: Once an order reaches `closed`, `cancelled`, `rejected`, or `refunded`, non-admin clients cannot reopen or alter it.
7. **Temporal Integrity**: `createdAt` and `updatedAt` are validated against `request.time` server timestamps.
8. **ID & Payload Bounds**: Every single-document ID passes `isValidId()`, every string has explicit `.size()` bounds, and every array has a `.size()` cap.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Role Self-Escalation on Signup**: `CREATE /users/u1` with `{ role: "admin" }` → `PERMISSION_DENIED`.
2. **Role Self-Escalation on Update**: `UPDATE /users/u1` changing `role` from `"customer"` to `"provider"` → `PERMISSION_DENIED`.
3. **Shadow Field Injection (Ghost Field)**: `CREATE /services/s1` adding `isFeaturedAdmin: true` → `PERMISSION_DENIED`.
4. **Forbidden Category Injection**: `CREATE /services/s1` with `categoryId: "graphic-design"` → `PERMISSION_DENIED`.
5. **Email Spoofing Attack**: Request with `token.email == "mdta04881@gmail.com"` and `token.email_verified == false` calling admin route → `PERMISSION_DENIED`.
6. **PII Blanket Read**: Signed-in user `u2` executing `GET /users/u1` or `LIST /users` → `PERMISSION_DENIED`.
7. **Unauthorized Order Read**: Customer `u2` attempting `GET /orders/o1` belonging to `u1` → `PERMISSION_DENIED`.
8. **Order Status Shortcutting**: Customer attempting `UPDATE /orders/o1` changing `status` to `"completed"` → `PERMISSION_DENIED`.
9. **Terminal State Mutation**: Provider attempting `UPDATE /orders/o1` when `existing.status == "refunded"` → `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: `CREATE /services/<1500-char-invalid-id>` → `PERMISSION_DENIED`.
11. **Value Poisoning on Allowed Key**: `UPDATE /orders/o1` changing `status` to a boolean `true` or 1MB string → `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: `CREATE /orders/o1` with a forged historical `createdAt` instead of `request.time` → `PERMISSION_DENIED`.
