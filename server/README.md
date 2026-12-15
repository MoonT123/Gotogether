# GoTogether API (Express + SQLite)

REST API for the GoTogether app: places, categories, reviews, favorites, date ideas, user accounts and admin tools.

## Quick start

```bash
cd server
cp .env.example .env      # then edit JWT_SECRET (and optionally ADMIN_EMAIL / ADMIN_PASSWORD)
npm install
npm run dev               # http://localhost:5000 (runs with NODE_ENV=development)
npm test                  # 41 integration tests, in-memory database
```

* **Development vs production:** the server is safe by default. Only `NODE_ENV=development` (set by `npm run dev` and
  in `.env.example`) or `NODE_ENV=test` allow the conveniences (fallback `JWT_SECRET`, reset tokens in the API response
  and log). **Any other value, or no `NODE_ENV` at all, is production**: the server then refuses to start without a
  strong `JWT_SECRET` (32+ characters, not a placeholder). When deploying, set `NODE_ENV=production`.
* **Node.js 22.13 or newer** is required: the database uses Node's built-in `node:sqlite`, so there is nothing
  extra to install (Node prints an `ExperimentalWarning` about it; that is expected).
* The SQLite file is created at `server/database/gotogether.sqlite` on first start and filled with the 12 sample
  places, 6 categories and 4 date ideas from the prototype.
* `npm run seed` re-runs the (idempotent) seeding, `npm run db:reset` deletes the database and recreates it.

## Conventions

* Base URL `/api`. JSON in, JSON out. Success: `{ "success": true, "data": …, "meta"?: … }`.
* Errors: `{ "success": false, "message": "…", "errors"?: [{ "field", "message" }] }` with a proper status code
  (400 validation, 401 not logged in, 403 forbidden, 404, 409 conflict, 429 too many requests).
* Authentication: send `Authorization: Bearer <token>`; tokens come from register/login and last `JWT_EXPIRES_DAYS` days.
  Changing or resetting a password invalidates every older token.
* Prices are whole **VND** (the prototype shows thousands, e.g. `45k` = `45000`).
* Place `rating` / `reviewCount` combine the prototype's original numbers with reviews posted through this API.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | – | Liveness check |
| **Auth** | | | |
| POST | `/auth/register` | – | `{ name, email, password, confirmPassword?, dateOfBirth?, gender? }` → `{ token, user }` |
| POST | `/auth/login` | – | `{ email, password }` → `{ token, user }` |
| POST | `/auth/google` | – | `{ idToken }` Google sign-in (needs `GOOGLE_CLIENT_ID`, otherwise 501). If the verified email already has a password account, Google is linked to it **and its password and old sessions are removed** (see Security notes) |
| POST | `/auth/forgot-password` | – | `{ email }`. Always answers the same. No mailer yet: with `NODE_ENV=development/test` the token is printed in the server log and returned as `devResetToken`; in production it is neither logged nor returned (so password reset needs a mailer before it is usable there) |
| POST | `/auth/reset-password` | – | `{ token, newPassword }` → `{ token, user }` |
| POST | `/auth/logout` | user | Stateless; the client just discards its token |
| GET | `/auth/me` | user | Same as `/users/me` |
| **Profile** | | | |
| GET | `/users/me` | user | Profile incl. `favoritesCount` and `avatar` (data URL) |
| PATCH | `/users/me` | user | Any of `name, email, avatar (data URL or null), dateOfBirth, gender`. Changing `email` also needs `currentPassword` (403 otherwise; accounts without a password must set one first) |
| PUT | `/users/me/password` | user | `{ currentPassword, newPassword }` → fresh `{ token, user }` |
| GET | `/users/:id/avatar` | – | The photo of a user who has posted a review, as an image. 404 for everyone else (no photo, no reviews or no such user all look the same) |
| **Places** | | | |
| GET | `/places` | optional | Query: `q, city, category (a,b or repeated), price (low\|mid\|high), minRating, sort (popular\|rating\|price_asc\|price_desc\|newest), page, limit` |
| GET | `/places/featured` | optional | Top-rated places (`limit`, default 4) |
| GET | `/places/:id` | optional | One place. `isFavorite` is filled in when logged in |
| GET | `/categories` | – | Categories with `placeCount` |
| GET | `/cities` | – | Cities with `placeCount` |
| POST | `/places` | admin | Create (`category` is the category name) |
| PATCH | `/places/:id` | admin | Partial update |
| DELETE | `/places/:id` | admin | Delete (204) |
| **Reviews** | | | |
| GET | `/places/:id/reviews` | – | Newest first, paginated; `meta` also has the live `rating` and `reviewCount` |
| POST | `/places/:id/reviews` | user | `{ rating 1-5, comment ≤500 }`. One review per user per place (409 otherwise) |
| PUT | `/reviews/:id` | owner | Edit your review |
| DELETE | `/reviews/:id` | owner / admin | Delete a review |
| **Favorites** | | | |
| GET | `/favorites` | user | Saved places, most recent first (`limit` optional) |
| PUT | `/favorites/:placeId` | user | Save a place (idempotent) |
| DELETE | `/favorites/:placeId` | user | Remove a place (idempotent) |
| **Date ideas** | | | |
| GET | `/date-ideas` | – | Plans with their timed stops |
| GET | `/date-ideas/:id` | – | One plan |
| POST | `/date-ideas/:id/save` | user | "Save this plan": adds all its places to your favorites |

## Configuration (`.env`)

See [`.env.example`](.env.example). Important ones: `JWT_SECRET` (**required** when `NODE_ENV=production`; the server
refuses to start without it), `CLIENT_URL` (comma-separated list of allowed origins), `DATABASE_PATH`,
`ADMIN_EMAIL` + `ADMIN_PASSWORD` (creates an admin on startup when no account has that email; an existing account is never promoted and a warning is logged instead), `GOOGLE_CLIENT_ID`, `TRUST_PROXY`.

### Google sign-in setup

1. In Google Cloud Console, create an OAuth 2.0 client with application type **Web application** and add the frontend origin (for local development, `http://localhost:5173`) to **Authorized JavaScript origins**.
2. Set that same client ID as `GOOGLE_CLIENT_ID` in `server/.env` and `VITE_GOOGLE_CLIENT_ID` in `client/.env.local`. The client ID is public; do not put a client secret in the frontend.
3. Restart both the API and Vite dev server. The API verifies Google's ID token before creating or signing in to an account.

The client ID must match on both sides. Without it, the login page displays a configuration message and the API rejects Google sign-in as unconfigured.

## Code layout

```text
src/
├── app.js / server.js     # Express app factory / process entry (migrations, seeding, graceful shutdown)
├── config/                # env.js (settings), db.js (SQLite + transactions)
├── db/                    # schema.js (migrations), seed.js + seedData.js, cli.js
├── routes/ → controllers/ → services/ → repositories/
├── validators/            # zod schemas for every request
├── middleware/            # auth, validate, rate limit, security headers, 404, error handler
└── utils/                 # password hashing (scrypt), JWT (HS256), errors, helpers
test/                      # node:test integration suites (npm test)
```

## Security notes

* Passwords must have at least 8 characters (`PASSWORD_MIN_LENGTH`).
* Emails are **not verified** at registration (there is no mailer yet). Because of that, signing in with Google to an
  email that already has a password account takes the account over for the Google identity: the password is removed
  and every older token is revoked, so whoever registered the address first cannot keep access. The owner sets a new
  password with "forgot password" or `PUT /users/me/password`. A Google identity that is already linked is never
  replaced by another one. For the same reason `register` still answers 409 for a taken email, unlike
  `forgot-password`, which always answers the same: hiding it would need email verification.
* Passwords are hashed with scrypt; login does the same work for unknown emails to avoid timing leaks, and reset
  tokens are stored only as SHA-256 hashes, expire after `RESET_TOKEN_MINUTES`, and work once (claimed with a conditional
  `UPDATE`, so concurrent requests with the same token cannot both succeed).
* The strict limit (`RATE_LIMIT_AUTH_MAX`) applies to login, register, Google, forgot/reset password and to changing the
  email, not to `/auth/me` or `/auth/logout`.
* Security headers come from `helmet` (CSP `default-src 'none'`, HSTS, `X-Frame-Options: DENY`, ...). An unhandled
  promise rejection or uncaught exception is logged and the process exits (code 1) after finishing in-flight requests.
* All SQL uses prepared statements; all input is validated; the profile photo must be a real PNG/JPEG/WebP data URL (≤ ~300 KB).
* In-memory rate limiting protects login/register/reset (`RATE_LIMIT_AUTH_MAX` per 15 min per IP) and the API as a
  whole. If you run several server instances, move this to a shared store (e.g. Redis).
* Moving to MySQL/PostgreSQL later only touches `config/db.js`, `db/schema.js` and `repositories/`.
