# BX MOBILE ZONE — Database Schema (Cloud Firestore)

All timestamps use Firestore `serverTimestamp()`. Document IDs for categories, subcategories, coupons, and products use sanitized slugs where practical.

## Collections
| Collection | Purpose | Access |
| --- | --- | --- |
| `admins/{uid}` | Authoritative Super Admin allow-list | Read: self/admin · Write: Console only |
| `roles/{uid}` | Role documents (`{ role: 'super_admin' }`) | Read: self/admin · Write: Console only |
| `users/{uid}` | Customer profiles (`role` immutable by user, always `'customer'` on signup) | Read/Update: self or admin |
| `users/{uid}/addresses/{id}` | Saved shipping/service addresses | Owner or admin |
| `users/{uid}/devices/{id}` | Saved customer devices | Owner or admin |
| `users/{uid}/wishlist/{id}` | Saved wishlist items | Owner or admin |
| `siteSettings/public` | Branding, hero banners, shipping fee, tax %, verified FX rates, SEO | Read: public · Write: admin |
| `categories/{id}` | Storefront category tree | Read: public (active) / admin · Write: admin |
| `subcategories/{id}` | Child subcategories linked via `categoryId` | Read: public (published) / admin · Write: admin |
| `products/{id}` | Physical/digital/rental/credit/license/firmware products | Read: public (published) / admin · Write: admin (stock decrement allowed during validated order tx) |
| `inventory/{productId}` | Stock level & low-stock threshold mirror | Read: admin · Write: admin / order tx |
| `services/{id}` | Direct BX MOBILE ZONE services with optional packages | Read: public (published) / admin · Write: admin |
| `coupons/{CODE}` | Promo codes (`percent` / `fixed`, `minOrderBdt`, `maxUses`, `usedCount`) | Read: auth/admin · Write: admin (`usedCount` increment in order tx) |
| `orders/{id}` | Order header (`orderNumber`, `subtotalBdt`, `discountBdt`, `shippingBdt`, `taxBdt`, `priceBdt`, `status`, `paymentStatus`, `paymentMode: 'sandbox'`) | Read: owner or admin · Create: owner · Update: admin |
| `orders/{id}/history/{id}` | Status timeline entries | Read: owner/admin · Create: owner/admin |
| `orders/{id}/messages/{id}` | Order message thread between customer and Store Admin | Read/Create: owner/admin |
| `orderItems/{id}` | Immutable line-item price & title snapshot | Read: owner/admin · Create: owner |
| `payments/{id}` | Sandbox payment ledger records | Read: owner/admin · Create: owner · Update: admin |
| `refunds/{id}` | Customer refund requests and admin decisions | Read: owner/admin · Create: owner · Update: admin |
| `reviews/{id}` | Product/service reviews (`status`: `published`/`hidden`) | Read: public/admin · Create: owner · Moderate/Delete: admin |
| `supportTickets/{id}` | Customer support/dispute/refund/contact tickets | Read: owner/admin · Create: owner · Update: admin |
| `notifications/{id}` | In-app notifications per `userId` | Read/Mark-read: owner · Create: owner/admin |
| `auditLogs/{id}` | Immutable audit log of admin mutations | Read/Create: admin · Update/Delete: denied |
