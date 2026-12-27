# BX MOBILE ZONE — Data Layer & API Documentation

This application connects directly to Cloud Firestore, Firebase Auth, and Firebase Storage via `src/lib/firebase.ts` and `src/lib/firestoreApi.ts`.

## Auth & Profile (`src/lib/firebase.ts`, `src/lib/firestoreApi.ts`)
- `signInWithGooglePopup()` / `signInWithEmail(email, password)` / `registerWithEmail(email, password, displayName)` / `sendResetEmail(email)` / `signOutUser()`
- `uploadCatalogImage(file, folder)` — Uploads an image to Firebase Storage and returns its download URL.
- `resolveIsSuperAdmin(uid, emailVerified)` — Checks `admins/{uid}` or `roles/{uid}` (strictly requires `emailVerified === true`).
- `ensureUserProfile(uid, email, displayName, language, currency)` — Creates/loads `users/{uid}` (always defaults new profiles to `'customer'`).
- `updateUserPreferences(uid, patch)` — Updates name, phone, country, language, or currency.

## Catalog & Taxonomy
- `fetchCategories()`, `fetchSubcategories()`, `fetchPublishedProducts(categoryId?)`, `fetchProductByIdOrSlug(idOrSlug)`, `fetchPublishedServices(categoryId?)`, `fetchServiceByIdOrSlug(idOrSlug)`
- `initializeCategoryTree(actorId, actorEmail?)` — Seeds the 13-category tree & subcategories into Firestore.
- `adminUpsertCategory`, `adminDeleteCategory`, `adminUpsertSubcategory`, `adminDeleteSubcategory`
- `adminUpsertProduct`, `adminDeleteProduct`, `adminAdjustInventory`
- `adminUpsertService`, `adminDeleteService`
- `validateCouponCode(code, subtotalBdt)`, `adminUpsertCoupon`, `adminDeleteCoupon`

## Customer Account & Orders
- `createMarketplaceOrder(input)` — Re-verifies prices & coupons from Firestore and atomically decrements stock in `runTransaction()`. Writes immutable `orderItems`, sandbox `payments`, `orders/{id}/history`, and `notifications`.
- `fetchCustomerOrders(uid)`, `fetchOrderByIdForUser(id)`, `fetchOrderByNumberForUser(num, uid, isAdmin)`, `fetchOrderItems(orderId, customerId?)`, `fetchOrderHistory(orderId)`, `fetchOrderMessages(orderId)`, `sendOrderMessage(...)`
- `fetchUserWishlist(uid)`, `addToWishlist(uid, item)`, `removeFromWishlist(uid, docId)`
- `fetchUserAddresses(uid)`, `addUserAddress(uid, addr)`, `deleteUserAddress(uid, id)`
- `fetchUserDevices(uid)`, `addUserDevice(uid, dev)`, `deleteUserDevice(uid, id)`
- `fetchUserNotifications(uid)`, `markNotificationRead(uid, id)`
- `createRefundRequest(input)`, `submitOrderReview(input)`, `createSupportTicket(input)`

## Super Admin Operations
- `fetchAdminSnapshot()` — Loads users, catalog, orders, payments, refunds, reviews, tickets, coupons, inventory, audit logs, and site settings.
- `updateOrderStatusWithHistory(...)` — Updates status, private/public notes, history timeline, customer notification, and audit log.
- `adminUpdatePaymentStatus(...)`, `adminDecideRefund(...)`, `adminModerateReview(...)`, `adminDeleteReview(...)`, `adminUpdateTicketStatus(...)`, `adminToggleUserStatus(...)`, `adminBroadcastNotification(...)`, `saveSiteSettings(...)`.
