# CaterPro production setup — server

This repository contains the Express API. Do not mark production live until the deployment URL, MongoDB, BetterAuth and selected payment sandbox have been tested. All secrets go directly into provider secret managers; never send them in chat or commit `.env`.

## 1. MongoDB Atlas
1. Create an Atlas project and production cluster; choose a region near the API host.
2. Create a dedicated database user with only the required database read/write permissions. Do not use an Atlas account password as the database credential.
3. Configure Atlas Network Access for the API host's outbound IPs. Avoid `0.0.0.0/0` for production unless no fixed-egress option exists and you explicitly accept the exposure.
4. In the API host's secret settings, set `MONGODB_URI` to the private Atlas connection URI and `DB_NAME=caterpro`.
5. The API startup connects through Mongoose and a separate native MongoDB client used by BetterAuth, pings the database, and refuses production startup if they fail. Mongoose models build their indexes at startup.
6. Run the seed command only after setting private `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in the host's one-off job/secret settings. A manager account is optional; an Admin can authorize one later. Use a unique strong password. Seed logs do not print it. Public registration creates Customers only. The seed intentionally creates no fake package prices, availability or testimonials; the authorized partner must publish real catalogue data.

## 2. Express API host (Render blueprint supplied)
`render.yaml` is a deployment template, not a completed deployment. Review the plan/price and region before creating the service. In the host console:
- Set `NODE_ENV=production`.
- Add secrets listed in `render.yaml`.
- Set `SERVER_URL` and `BETTER_AUTH_URL` to the API's exact HTTPS origin; set `CLIENT_URL` to the exact Vercel origin (comma-separated origins only if intentionally needed).
- Health paths: `/api/health/live` for process liveness; `/api/health` for DB/Auth readiness.
- The server binds to `0.0.0.0` and reads the host-provided `PORT`.
- If your platform uses a different proxy topology, review `trust proxy` before launch.

## 3. BetterAuth and Google OAuth
- Generate `BETTER_AUTH_SECRET` using a secure random generator (at least 32 characters); keep it only in the API host's encrypted secret manager.
- `BETTER_AUTH_URL` is the API HTTPS origin (not the Vercel client URL). `CLIENT_URL` is the trusted browser origin.
- In Google Cloud Console, create a Web OAuth client. Add the exact client origin as an authorized JavaScript origin and `https://<API-origin>/api/auth/callback/google` as the authorized redirect URI. Store client ID/secret on the API host only.
- These projects may use new developer-console verification/consent requirements; complete Google consent configuration before testing. Google login is not verified until a real redirect round trip succeeds.
- The client must have `NEXT_PUBLIC_AUTH_URL` set to the same API origin. Test registration, login, logout, role rejection, refresh and an invalid/expired bearer token.

## 4. SSLCommerz sandbox (preferred Bangladesh checkout)
Set these privately on the API host:
- `SSLCOMMERZ_STORE_ID`
- `SSLCOMMERZ_STORE_PASSWORD`
- `SSLCOMMERZ_IS_LIVE=false`

The API initiates checkout and registers these HTTPS callbacks based on `SERVER_URL`:
- success: `/api/payments/sslcommerz/success`
- fail: `/api/payments/sslcommerz/fail`
- cancel: `/api/payments/sslcommerz/cancel`
- IPN: `/api/payments/sslcommerz/ipn`

The success handler and IPN call the SSLCommerz validation API from the server and compare the validated transaction ID, BDT currency and amount to the stored transaction before setting Paid. A browser redirect is not treated as proof of payment. The customer must own the booking; booking must be Completed; total must match server-calculated booking data. Duplicate validation is idempotent. Do not switch `SSLCOMMERZ_IS_LIVE` to `true` until all sandbox tests pass and the owner explicitly approves live payments.

Sandbox cases to test: success, fail/cancel, invalid `val_id`, wrong `tran_id`, amount mismatch, wrong currency, duplicate IPN, duplicate browser return, and trying to pay before Completed. A failed/cancelled checkout must never mark a booking Paid.

## 5. Gemini
Set `GEMINI_API_KEY` only in the API host's secret manager. `GEMINI_MODEL` defaults to `gemini-3.8-flash`; confirm the model identifier and availability for the account before launch. The assistant uses active MongoDB packages as its catalogue. Without a key, the assistant clearly labels its catalogue-only fallback; it is not a verified Gemini integration.

## 6. Client environment (Vercel)
Set public values only:
- `NEXT_PUBLIC_API_URL=https://<API-origin>/api`
- `NEXT_PUBLIC_AUTH_URL=https://<API-origin>`
- `NEXT_PUBLIC_SITE_URL=https://<Vercel-origin>`

Never place MongoDB, BetterAuth, Google client secret, Gemini, SMTP or payment credentials in client variables.

## 7. Release gate
- Run `npm ci`, `npm test`, `npm audit` and syntax/build checks.
- Confirm the production `/api/health` says database and authentication are ready.
- Confirm API data comes from MongoDB, not fallback/mock records.
- Complete email/password and Google auth flows if Google is enabled.
- Run the SSLCommerz sandbox cases above against the deployed HTTPS callback URLs.
- Check CORS headers from the real Vercel origin, private-route refresh, role boundaries and application logs.
- Record actual deployed URLs only after testing them. The deployment is currently pending owner credentials, secure GitHub push and hosting setup.
