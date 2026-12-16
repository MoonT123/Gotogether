# GoTogether — Full Project (React, Express, SQLite and ML)

This is the consolidated GoTogether project. It includes the React/Vite user application, Admin dashboard, Express API, SQLite database layer, recommendation API integration, and automated tests.

## Requirements

- Node.js **22.13+** (the server uses the built-in `node:sqlite` module)
- npm
- Python 3.10+ only if you want to run the optional ML service

## First-time setup

1. Open a terminal in the project root.
2. Install dependencies:

   ```bash
   npm install
   npm run install:all
   ```
3. Create the server environment file:

   ```bash
   cp server/.env.example server/.env
   ```
   On Windows PowerShell use `Copy-Item server/.env.example server/.env`.
4. Edit `server/.env`: set a long random `JWT_SECRET`, and set `ADMIN_EMAIL` and `ADMIN_PASSWORD` if you need the initial Admin account. For Google sign-in, configure the same OAuth client ID in `GOOGLE_CLIENT_ID` and `client/.env` as `VITE_GOOGLE_CLIENT_ID`.
5. Start both applications:

   ```bash
   npm run dev
   ```

Open the frontend at http://localhost:5173 and the API health check at http://localhost:5000/api/health.

## Authentication notes

- Email/password registration and login use the Express API and SQLite database.
- Passwords are hashed by the server; the browser stores the issued bearer token, not the password.
- Google sign-in requires a configured Google Identity Services OAuth Client ID.
- Password reset tokens are exposed only in development/test. Production email delivery still needs a mail provider and configuration.
- Logout revokes the current user's token version on the server.
- Existing password accounts are not automatically linked to Google identities solely because their email addresses match.

## Map and motorbike directions

The place page shows a Vietmap map and, on request, the motorbike route from the user's position. The implementation (map SDK, GPS, backend route API, rate limit and tests) is already included in this project. For the full Vietnamese setup and troubleshooting steps, see [`HUONG_DAN_CAI_VIETMAP.md`](HUONG_DAN_CAI_VIETMAP.md).

It needs two **different** keys from the [Vietmap console](https://maps.vietmap.vn/console/):

| Key | File | Variable | Used for |
|---|---|---|---|
| Services | `server/.env` | `VIETMAP_SERVICES_KEY` | routes; backend only, keep it secret |
| Tilemap | `client/.env.local` | `VITE_VIETMAP_TILEMAP_KEY` | drawing the map; visible in the browser, so restrict it to your domains in the console |

- Without keys the app still runs: the page shows an illustration, and directions answer "unavailable".
- Browsers share the user's position only on `https` or `localhost`, so open http://localhost:5173.
- The user's position is used for that one request. It is not stored, and it is hidden in the server log.

## Admin

Open `http://localhost:5173/#admin`. The server must have an Admin account configured. Admin routes are protected by server-side role checks; hiding the Admin UI is not the security boundary.

## Tests and build

```bash
npm test                    # server
npm test --prefix client    # map and directions helpers
npm run build
```

The API test suite uses an in-memory SQLite database. The ML service has separate Python setup and tests documented in [`ml/README.md`](ml/README.md).

## Project layout

- `client/` — React + Vite frontend, user pages, Admin UI and API client.
- `server/` — Express API, authentication, authorization, repositories, SQLite migrations and tests.
- `ml/` — optional recommendation service and catalogue/recommender tooling.
- `compose.yaml` — local service orchestration, if using Docker.

## Security

Never commit or share `.env` files. Use `.env.example` as a template and generate a unique production `JWT_SECRET`. Review `server/README.md` for endpoint details, configuration, security behavior and current limitations.

## Demo review data

The first server start (or `npm run seed` from the repository root) adds eight clearly labelled demo reviews to each of the 12 fictional prototype places. Demo authors use reserved `.invalid` email addresses and have no password, so they cannot sign in. Existing reviews are never overwritten, catalogue places are not given synthetic reviews, and demo reviews are excluded from the “Loved on GoTogether” ranking. The catalogue `reviews.csv` is intentionally not imported because it contains real third-party reviewer identifiers.
