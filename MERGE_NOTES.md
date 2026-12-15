# GoTogether consolidated build notes

## Source selection
- Base: `Gotogether2-admin-full.zip`, because it contains the Admin UI, admin API routes, ML/recommendation integration, catalogue hooks/adapters and the broader backend test suite.
- Preserved from `Gotogether-main (1).zip`: the client Google OAuth environment template (`client/.env.example`). The first archive did not contain additional unique application/server source files needed by this base.

## Consolidation changes
- Replaced the demo-only user authentication hook with API-backed register/login, current-session restoration, profile updates and logout.
- Replaced the demo Login/Register actions with real API calls and validation aligned to the server's 8-character password minimum.
- Added a development password-reset token entry flow in the Login page. Production email delivery still requires a mail provider.
- Added Google Identity Services browser integration, enabled when `VITE_GOOGLE_CLIENT_ID` is configured.
- Prevented automatic Google linking to an existing password account based only on a matching email address.
- Made logout increment the user's server-side token version so old JWTs are rejected.
- Restricted the Admin shell to `#admin*` routes rather than switching every authenticated user into the Admin UI.
- Connected profile editing and password change to the backend APIs.
- Removed `.env` secrets, Git history, node_modules and generated Python caches from the deliverable. `.env.example` templates are retained.
- Updated README setup and security notes.

## Remaining configuration / limitations
- Create `server/.env` from `server/.env.example`; set a strong unique `JWT_SECRET` and Admin credentials.
- For Google login, set matching client IDs in `server/.env` (`GOOGLE_CLIENT_ID`) and `client/.env` (`VITE_GOOGLE_CLIENT_ID`).
- Production password-reset email delivery is not implemented; configure an email provider before enabling this feature in production.
- Email verification and a dedicated authenticated Google account-linking flow remain future work.
- Dependencies were not installed in this execution environment, so Vite production build and the Node integration test suite could not be executed here. Server JavaScript syntax checks passed; run the build and tests locally after installing dependencies.
