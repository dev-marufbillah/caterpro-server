# CaterPro API reference

Base URL locally: `http://localhost:5000/api`. Production: `https://<SERVER_URL>/api`.

Auth endpoints are BetterAuth and are mounted at `/api/auth/*`. Sessions use secure cookies; the JWT plugin endpoint is `/api/auth/token`. The browser sends credentials and may send the BetterAuth-issued JWT as `Authorization: Bearer …`. No API accepts a client-supplied role as authority.

Responses generally use `{ success, data, message, ... }`. Production error bodies are intentionally generic.

## Health

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health/live` | Public | Process liveness; does not require MongoDB |
| GET | `/health` | Public | Readiness; reports DB and BetterAuth and returns 503 until both are ready |

## Public catalogue

| Method | Path | Purpose |
|---|---|---|
| GET | `/packages` | Active packages; query supports `search`, `category`, `minPrice`, `maxPrice`, `sort` (`price-asc`, `price-desc`, `name`, `newest`), `page`, `limit` (max 50), `featured=true` |
| GET | `/packages/:id` | One active package, including embedded menu items and catering partner |
| GET | `/categories` | Active categories |
| GET | `/testimonials` | Approved testimonial records plus eligible customer reviews |
| POST | `/ai/chat` | Assistant; JSON `{ messages: [{role:"user"|"assistant",content:"..."}] }`; max 20 messages, max 2,000 chars each; rate limited |

## BetterAuth

BetterAuth handles registration, email login, social login, session reads, logout and JWT endpoints at `/api/auth/*`. New signups receive the `customer` role. Use Google OAuth only after setting the Google client keys and exact callback in the Google Cloud Console.

## Customer APIs

All routes require a valid Customer session unless stated.

| Method | Path | Purpose |
|---|---|---|
| POST | `/bookings` | Submit event request; body requires package ID, event type, date, location and guest count. Backend snapshots package/menu data and calculates `pricePerPerson × guestCount`; client totals are stripped/ignored. |
| GET | `/bookings/my` | Own bookings |
| GET | `/bookings/:id` | Booking detail; backend checks customer/manager ownership or admin |
| PATCH | `/bookings/:id/cancel` | Cancel only own Pending request |
| POST | `/bookings/:id/review` | Review own Completed booking |
| POST | `/payments/initiate/:bookingId` | Start full payment only for an own Completed booking that is unpaid; `{ method: "SSLCommerz" | "Stripe" }` |
| POST | `/payments/verify` | Verify Stripe session / SSLCommerz return with server/provider checks; frontend response alone cannot set Paid |
| GET | `/payments/my` | Own transaction history |
| POST/GET/DELETE | `/wishlist` | Add, list and remove own package favorites |
| GET | `/bookings/:id/pdf` | Download authorized booking summary PDF |
| GET | `/dashboard/customer` | Aggregated customer totals/recent activity |

## Catering Manager APIs

All routes require a Catering Manager session; resource ownership is checked.

| Method | Path | Purpose |
|---|---|---|
| POST | `/packages` | Create package with embedded menu items |
| GET | `/manager/packages` | Own packages |
| PUT/DELETE | `/packages/:id` | Update/delete own package; deletion archives packages with historical bookings |
| GET | `/bookings/manager` | Own booking requests; optional status filter |
| PATCH | `/bookings/:id/status` | Accept/reject Pending request or advance Confirmed → Preparation → In Progress → Completed; `Paid` is not accepted |
| GET | `/bookings/events` | Own confirmed/in-progress/completed events |
| GET | `/payments/manager` | Transactions on own bookings |
| GET | `/dashboard/manager` | MongoDB aggregation analytics, revenue, status distribution and awaiting-payment list |
| PUT | `/profile` | Update allowed own personal/business profile fields |

## Admin APIs

All routes require an Admin session.

| Method | Path | Purpose |
|---|---|---|
| GET | `/dashboard/admin` | Platform-wide aggregation statistics |
| GET/POST/PUT/DELETE | `/admin/categories` and `/categories/:id` | Category management |
| GET | `/admin/packages` | Search/filter platform packages |
| GET | `/admin/bookings` | All bookings; filters include customer text, manager, date, booking and payment status |
| GET | `/admin/transactions` | Transactions and status filter |
| GET | `/admin/users` | Users; filters by role and escaped name/email search |
| GET | `/admin/users/:id` | User with related manager packages/bookings |
| PATCH | `/admin/users/:id` | Admin role and account activation control |
| POST | `/admin/managers` | Admin-authorized manager account provisioning |
| PUT | `/packages/:id` | Admin package correction/visibility control |

## SSLCommerz server callbacks

These callbacks are public by provider design and are not authenticated by browser cookies. They do not trust callback data as payment proof. Success and IPN require a successful SSLCommerz validation API response and compare merchant transaction ID, expected stored amount and BDT currency. The IPN is idempotent. Failure/cancel callbacks can only mark an unpaid attempt Failed; they never set a booking Paid.

- `POST /payments/sslcommerz/success` — validate and redirect to the client payment result.
- `POST /payments/sslcommerz/fail` — record failed attempt and redirect.
- `POST /payments/sslcommerz/cancel` — record cancelled attempt as failed/unpaid and redirect.
- `POST /payments/sslcommerz/ipn` — server-to-server validation and idempotent persistence.

Production callbacks are constructed from `SERVER_URL`; set it to the API HTTPS origin. Keep sandbox mode until end-to-end sandbox tests pass.
