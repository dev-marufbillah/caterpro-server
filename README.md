# CaterPro — Catering Service Management Platform (Server)

Premium catering platform connecting customers with professional catering businesses. Pay-after-service booking, verified payments, AI assistant, role-based dashboards.

## Live URL
- Client: Pending deployment (requires Vercel project deployment)
- Server: Pending deployment (requires production host and MongoDB credentials)

## Key Features
- BetterAuth (MongoDB adapter + JWT plugin), RBAC: Admin / Manager / Customer
- Package CRUD with embedded menu items, advanced search/filter/sort/pagination via backend queries
- Booking workflow: Pending → Confirmed → Preparation → In Progress → Completed → Paid (backend-calculated totals)
- SSLCommerz is the preferred Bangladesh checkout; Stripe card checkout is also available. Both use server-side verification and duplicate-payment prevention.
- MongoDB aggregation analytics for all dashboards
- Gemini AI Catering Assistant grounded on live DB packages
- PDF quotation, email notifications, wishlist, testimonials

## Tech Stack & NPM Packages
Express, Mongoose, MongoDB, BetterAuth JWT plugin, Zod, Stripe, SSLCommerz, Nodemailer, PDFKit, Axios, Helmet, express-rate-limit, Morgan, Dotenv

## Environment Variables
Copy `.env.example` to `.env` and fill: `MONGODB_URI`, `BETTER_AUTH_SECRET`, `CLIENT_URL`, `GOOGLE_CLIENT_ID/SECRET`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_LIVE=false` for sandbox testing; optionally `STRIPE_SECRET_KEY`, plus `SERVER_URL`, `GEMINI_API_KEY`

## Local Development
```bash
npm install
cp .env.example .env   # fill values
npm run seed           # creates private Admin + platform category taxonomy; manager optional
npm run dev            # http://localhost:5000
```

## Seed Accounts
Set private `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env` before `npm run seed`. A manager is optional and can be authorized by Admin later. The seed command never prints or stores passwords in source control. Use strong unique passwords and share access details through a secure channel. Public registrations are always Customers.

## API reference
See [`API.md`](./API.md) for endpoint paths, role access, payment callbacks and workflow notes.

## Deployment
The selected staging target is an Oracle Cloud Always Free-eligible VM only. See `ORACLE_ALWAYS_FREE.md` for the free-only guardrails, Atlas `/32` allowlist, HTTPS, host-side secret file, and health verification. No Oracle VM or live API origin has been provisioned or verified yet. Do not upgrade to Pay As You Go or create paid resources; stop if the console requires payment details or a paid resource. The existing `render.yaml` remains an unrelated Render Blueprint with `plan: starter`; do not deploy it for this $0 plan. Keep `SSLCOMMERZ_IS_LIVE=false` until sandbox callbacks and verification pass and the owner explicitly approves live mode. Ensure CORS and BetterAuth trusted origins use the exact deployed client URL. Never commit `.env`. Production features remain unverified until provider secrets, Atlas connectivity, auth, and callbacks are configured and tested.

## Repository
https://github.com/dev-marufbillah/caterpro-server.git
