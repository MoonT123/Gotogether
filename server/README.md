# GoTogether API (Express + SQLite)

REST API for the GoTogether app: places, categories, reviews, favorites, date ideas, user accounts and admin tools.

## Quick start

```bash
cd server
cp .env.example .env      # then edit JWT_SECRET (and optionally ADMIN_EMAIL / ADMIN_PASSWORD)
npm install
npm run dev               # http://localhost:5000
npm test                  # 27 integration tests, in-memory database
```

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
| POST | `/auth/google` | – | `{ idToken }` Google sign-in (needs `GOOGLE_CLIENT_ID`, otherwise 501) |
| POST | `/auth/forgot-password` | – | `{ email }`. Always answers the same. No mailer yet: the token is printed in the server log, and returned as `devResetToken` outside production |
| POST | `/auth/reset-password` | – | `{ token, newPassword }` → `{ token, user }` |
| POST | `/auth/logout` | user | Stateless; the client just discards its token |
| GET | `/auth/me` | user | Same as `/users/me` |
| **Profile** | | | |
| GET | `/users/me` | user | Profile incl. `favoritesCount` and `avatar` (data URL) |
| PATCH | `/users/me` | user | Any of `name, email, avatar (data URL or null), dateOfBirth, gender` |
| PUT | `/users/me/password` | user | `{ currentPassword, newPassword }` → fresh `{ token, user }` |
| GET | `/users/:id/avatar` | – | The user's photo as an image (404 if none) |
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
`ADMIN_EMAIL` + `ADMIN_PASSWORD` (creates/promotes an admin on startup), `GOOGLE_CLIENT_ID`, `TRUST_PROXY`.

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

* Passwords are hashed with scrypt; login does the same work for unknown emails to avoid timing leaks, and reset
  tokens are stored only as SHA-256 hashes, expire after `RESET_TOKEN_MINUTES`, and work once.
* All SQL uses prepared statements; all input is validated; the profile photo must be a real PNG/JPEG/WebP data URL (≤ ~300 KB).
* In-memory rate limiting protects login/register/reset (`RATE_LIMIT_AUTH_MAX` per 15 min per IP) and the API as a
  whole. If you run several server instances, move this to a shared store (e.g. Redis).
* Moving to MySQL/PostgreSQL later only touches `config/db.js`, `db/schema.js` and `repositories/`.
