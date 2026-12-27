# BX MOBILE ZONE — Deployment Guide

## 1. Prerequisites
- Existing Firebase Project: `gen-lang-client-0968399715`
- Firestore Database ID: `ai-studio-068ce37f-ec7f-4c1e-b2b6-2874f19d9b60`
- Node.js 20+ for local builds (`npm run build`)

## 2. Granting the First Super Admin (One-Time Manual Step)
Auto-admin promotion is disabled for security. After signing in once with your owner account (Google or Email/Password with a verified email):
1. Open **Firebase Console → Firestore Database → `ai-studio-068ce37f-ec7f-4c1e-b2b6-2874f19d9b60`**.
2. Create a collection named `admins` (or `roles`).
3. Add a document whose **Document ID** is your Firebase Auth **UID**.
4. Add field: `role` = `"super_admin"` (string).
5. Visit `/bx-control-center` and sign in — you now have full Super Admin access.

> Note: On the Starter Tier, `firebase-admin` service-account IAM keys for automated custom-claim scripts are not provisioned; Firestore-verified `admins/{uid}` / `roles/{uid}` rules provide authoritative server-side RBAC.

## 3. Initial Catalog Setup
1. Sign in at `/bx-control-center/categories`.
2. Click **Initialize 13-Category Tree** or **Import Seed Taxonomy** (`data/catalog_seed_taxonomy.json`).
3. Add your real products and services (with verified prices, stock, and HTTPS or uploaded Storage images).

## 4. Firebase Storage Rules (For Admin Image Uploads)
Ensure your Firebase Storage rules restrict writes to authenticated administrators (matching your Firestore allow-list) and allow public reads for product/service images. If Storage rules are not enabled yet, paste direct HTTPS image URLs in the admin forms.

## 5. Build & Deploy
- Verify lint and build: `npm run lint && npm run build`.
- Deploy `firestore.rules` whenever rules change.
- For live payments (bKash, Nagad, Rocket, Stripe) or transactional emails, add secure server-side API endpoints with secret environment variables — never place private keys in client code or `VITE_*` variables.
