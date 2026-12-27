# BX MOBILE ZONE — Project Master Plan

## Business Identity
- **Brand:** BX MOBILE ZONE
- **Model:** Single-owner global digital & mobile marketplace (direct fulfillment).
- **Roles:** Exactly two roles — `customer` and `super_admin`. Zero provider, vendor, seller, payout, or multi-vendor workflows.
- **Languages:** English (`en`) and Bangla (`bn`).
- **Base Currency:** BDT (`৳`), with optional display conversion strictly driven by admin-configured verified rates (never invented).
- **Payments:** Sandbox Mode only (`bKash`, `Nagad`, `Rocket`, `Card`, `Stripe`, `Pay on Completion`). No live payment gateways are connected.

## Architectural Separation
1. **Customer Storefront & Account** (`/`, `/shop`, `/categories`, `/products`, `/services`, `/deals`, `/search`, `/cart`, `/checkout`, `/orders/confirmation/:num`, `/booking/:id`, `/track-order`, `/about`, `/contact`, `/faq`, `/privacy-policy`, `/terms`, `/refund-policy`, `/shipping-policy`, `/login`, `/register`, `/forgot-password`, `/account/*`).
   - Zero Super Admin links, registration, role selectors, or internal management tools.
2. **Independent Super Admin Portal** (`/bx-control-center/*`).
   - Separate login screen (Email/Password + Google Sign-In; no public registration).
   - Separate sidebar, layout, and Firestore-backed management modules (17 operational sections).

## Policy & Reference Taxonomy
- Only lawful, authorized digital/mobile products, accessories, firmware, licenses, tool rentals/credits, and direct services.
- Excludes stolen-device unlocking, IMEI alteration, FRP/MDM/iCloud bypass, fake engagement, and unauthorized account access.
- Reference structure from `sunnypointpresent.com` and `gsmalo.org` was synthesized from publicly indexed search results only (direct crawling was unavailable). Stored honestly with provenance in `data/catalog_seed_taxonomy.json`.
