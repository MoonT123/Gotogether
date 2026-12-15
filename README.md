# GoTogether — React + Express starter

This project packages the supplied `GoTogether.html` prototype inside a React application, plus a separate Express backend starter.

## Important: how the UI is preserved

- The original `GoTogether.html` is copied unchanged to `client/public/prototype/GoTogether.html`.
- The exact original scooter-street background assets are included in `client/public/assets/`.
- React currently displays the complete original prototype in `PrototypeFrame.jsx`. This is the safest way to keep the appearance and existing interactions **exactly the same** at the beginning.
- This is a migration-ready starter, not yet a full rewrite of every HTML screen into independent React components. Replace the iframe screen by screen as you develop.

## Requirements

- Node.js 20.19+ or 22.12+ recommended
- npm

## Run the project

Open a terminal in the `GoTogether-React-Project` root folder:

```bash
npm install
npm run install:all
npm run dev
```

Open:
- Frontend: http://localhost:5173
- Backend health check: http://localhost:5000/api/health
- API status screen: http://localhost:5173/api-status
- Places API: http://localhost:5000/api/places

If PowerShell blocks `npm`, use Command Prompt (cmd) or configure the PowerShell execution policy according to your school's/device's rules.

<<<<<<< HEAD
=======
## ML service and database

The recommendation (ML) service and the local MySQL database are documented in **[`ml/README.md`](ml/README.md)**: what is done, how to run it, ports and tests.

>>>>>>> 7f1c4ffe817425cdbbb00106327b4d01ec2ba0b2
## Project structure

```text
GoTogether-React-Project/
├── client/                         # FRONTEND — React + Vite
│   ├── public/
│   │   ├── assets/
│   │   │   ├── login-background.webp
│   │   │   └── scooter-street-reference.png
│   │   └── prototype/
│   │       └── GoTogether.html      # Original UI prototype, preserved
│   ├── src/
│   │   ├── components/              # Reusable UI components
│   │   │   └── PrototypeFrame.jsx
│   │   ├── pages/                   # Page-level components
│   │   │   ├── PrototypePage.jsx
│   │   │   └── ApiStatusPage.jsx
│   │   ├── hooks/                   # Reusable React hooks
│   │   │   └── usePlaces.js
│   │   ├── services/                # Calls to backend APIs
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   └── global.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── vite.config.js
├── server/                         # BACKEND — Node.js + Express
│   └── src/
│       ├── config/                  # Database configuration (to add)
│       ├── controllers/             # Request/response handling
│       ├── data/                    # Temporary sample data
│       ├── middleware/              # Error handling, auth, validation
│       ├── routes/                  # API endpoints
│       ├── services/                # Business logic
│       └── server.js
├── package.json
└── README.md
```

## Suggested next development stages

1. Keep this prototype as the visual reference and run the app.
2. Migrate the navigation/header and shared buttons into React components.
3. Migrate Home, Explore, Place Detail, Favorites and Date Ideas into separate React pages.
4. Connect React pages to Express APIs.
5. Add a database (MySQL is a good fit for users, places, categories, favorites and reviews).
6. Implement authentication securely on the backend; the original prototype's login is demo-only and does not provide real authentication.

## Suggested future components

```text
components/
├── common/
│   ├── Button.jsx
│   ├── Input.jsx
│   ├── Modal.jsx
│   └── Loading.jsx
├── layout/
│   ├── Navbar.jsx
│   ├── Footer.jsx
│   └── AdminSidebar.jsx
├── places/
│   ├── PlaceCard.jsx
│   ├── PlaceGrid.jsx
│   ├── PlaceFilters.jsx
│   └── RatingStars.jsx
└── auth/
    ├── AuthLayout.jsx
    └── ProtectedRoute.jsx
```

## Current limitations

- The included Express API is a starter with sample place data, not a complete production backend.
- The prototype itself uses browser-side demo behavior and sample data.
- No database, real user accounts, payment system, or production authentication is configured yet.
