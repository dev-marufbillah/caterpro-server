# CaterPro — Catering Service Management Platform (Server)

Premium catering platform connecting customers with professional catering businesses. Pay-after-service booking, verified payments, AI assistant, role-based dashboards.

## Live URL
- Client: Pending deployment (requires Vercel project deployment)
- Server: Pending deployment (requires production host and MongoDB credentials)

## Key Features
- BetterAuth (MongoDB adapter + JWT plugin), RBAC: Admin / Manager / Customer
- Package CRUD with embedded menu items, advanced search/filter/sort/pagination via backend queries
- Booking workflow: Pending → Confirmed → Preparation → In Progress → Completed → Paid (backend-calculated totals)
- Stripe + SSLCommerz payments with server-side verification, duplicate prevention
- MongoDB aggregation analytics for all dashboards
- Gemini AI Catering Assistant grounded on live DB packages
- PDF quotation, email notifications, wishlist, testimonials

## Tech Stack & NPM Packages
Express, Mongoose, MongoDB, BetterAuth, JWT, Zod, Stripe, Nodemailer, PDFKit, Axios, Morgan, Dotenv

## Environment Variables
Copy `.env.example` to `.env` and fill: `MONGODB_URI`, `BETTER_AUTH_SECRET`, `CLIENT_URL`, `GOOGLE_CLIENT_ID/SECRET`, `STRIPE_SECRET_KEY`, `SSLCOMMERZ_*`, `GEMINI_API_KEY`, `JWT_SECRET`

## Local Development
```bash
npm install
cp .env.example .env   # fill values
npm run seed           # creates private admin/manager accounts + catalog seed data
npm run dev            # http://localhost:5000
```

## Seed Accounts
Set private `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_MANAGER_EMAIL` and `SEED_MANAGER_PASSWORD` in `.env` before `npm run seed`. The seed command never prints or stores passwords in source control. Use strong unique passwords and share access details through a secure channel. Public registrations are always Customers.

## Deployment
Deploy to Render/Railway/VPS. Set all env vars in production, set `CLIENT_URL` to live client URL, `BETTER_AUTH_URL` to live server URL. Ensure CORS allows client origin. Never commit `.env`.

## Repository
https://github.com/dev-marufbillah/caterpro-server.git
