# SatyaPatra Academia — Project Info

A concise, AI-friendly overview of what this project is, how it’s structured, and how to update it safely.

## What this is
A React + Vite single-page application (SPA) that provides a modern UI for verifying academic certificates with AI-driven features. It includes role-based dashboards (Studen
ts, Employers, Institutions, Admins) and a glassmorphism design system.

## Tech stack
- React 18 (Hooks)
- React Router DOM
- Vite (dev server, build)
- ESLint (React, Hooks, Refresh)

## Scripts
- `npm run dev` — start development server
- `npm run server` — start Express backend on port 8080
- `npm run server:dev` — start backend with auto-reload
- `npm run build` — build production assets
- `npm run preview` — preview built app locally
- `npm run lint` — run ESLint on the project

## Requirements
- Node.js 16+ (LTS recommended)
- npm (or yarn/pnpm if configured locally)

## Run locally
1) Install dependencies: `npm install`
2) Create `.env` in the project root with:
   - `DIGILOCKER_CLIENT_ID`
   - `DIGILOCKER_CLIENT_SECRET`
   - `DIGILOCKER_REDIRECT_URI` (e.g., `http://localhost:8080/auth/callback`)
   - `DIGILOCKER_BASE_URL` (default `https://digilocker.meripehchaan.gov.in`)
   - `SESSION_SECRET`
   - `ALLOWED_ORIGINS` (comma-separated, e.g., `http://localhost:5173`)
   - `DIGILOCKER_TOKEN_API_VERSION` (optional: `1` or `2`)
3) Start backend: `npm run server`
4) Start frontend: `npm run dev`
5) Open the shown Vite URL

## Build & preview
- Build: `npm run build`
- Preview the build: `npm run preview`

## Project layout (high-level)
- `index.html` — SPA HTML entry
- `src/` — application source
  - `main.jsx` — app bootstrap (mount React)
  - `App.jsx` — root component and routing shell
  - `components/` — reusable UI parts (e.g., `Navbar.jsx`, `Footer.jsx`, `ThemeToggle.jsx`)
  - `pages/` — routed screens (Landing, Login, Signup, Verification, Report, Institution Portal, Admin Dashboard, Profile Settings)
  - `styles/` — global and design-system CSS (e.g., `global.css`)
- `public/` — static assets served as-is
- `server/` — Express backend for DigiLocker integration
  - `index.js` — server bootstrap, middleware, route mounting
  - `config.js` — environment-based configuration
  - `routes/` — `auth.js`, `user.js`, `files.js`, `meta.js`
  - `utils/http.js` — axios helpers for DigiLocker
- `vite.config.js` — build/dev configuration
- `eslint.config.js` — lint rules
- `package.json` — metadata and scripts

## Design system (quick reference)
- Glassmorphism: semi-transparent cards, blur backdrops
- Colors: primary blues/indigos, plus success/warn/error
- Typography: Inter from Google Fonts
- Global variables in CSS (see `styles/global.css`)

## How to update this project

### Add a new page (route)
1) Create a file in `src/pages/`, e.g., `NewFeaturePage.jsx`.
2) Export a React component.
3) Register a route in the router (usually in `App.jsx`):
   ```jsx
   import NewFeaturePage from './pages/NewFeaturePage.jsx';
   // inside your <Routes> block
   <Route path="/new-feature" element={<NewFeaturePage />} />
   ```
4) Link to it via `Link` from `react-router-dom` or `navigate()` in code.

### Add or edit a component
1) Create or update a file in `src/components/` (e.g., `Card.jsx`).
2) Keep components presentational; pass data via props.
3) Import and use the component in pages or other components.

### Update styles / theme
- Global styles and CSS variables live in `src/styles/global.css`.
- Prefer CSS variables for colors, spacing, and effects.
- Scope page-specific styles to the page or component when practical.

### Update navigation
- Edit `Navbar.jsx` in `src/components/` to add new links.
- Ensure each nav link corresponds to a defined route in `App.jsx`.

### Add a protected/role-based view
- Implement role checks at the route level (wrapper component) or inside pages.
- Use React Router’s element wrappers or conditional rendering to restrict access.

### Add verification-related UI
- Place reusable UI in `src/components/` (forms, upload, status cards).
- Page flows belong in `src/pages/` (e.g., `VerificationPage.jsx`, `VerificationReportPage.jsx`).

### State, data, and APIs
- Prefer calling the local backend (`/auth`, `/user`, `/files`, `/meta`) from the frontend instead of calling DigiLocker directly.
- This template focuses on UI; wire your API calls inside pages or dedicated hooks (e.g., `useVerification` in `src/hooks/`).
- Keep API util functions together (e.g., `src/api/verification.js`).
- Handle loading, error, and empty states explicitly in the UI.

## Backend API (summary)
- `GET /auth/start` — redirect to DigiLocker authorize
- `GET /auth/callback` — token exchange, stores tokens in session
- `POST /auth/refresh` — refresh access token
- `POST /auth/revoke` — revoke token
- `POST /auth/logout` — clear session; returns DigiLocker logout URL
- `GET /user/me` — account detail
- `GET /files/id/:id` — download file by id
- `GET /files/issued` — list issued files (v2)
- `GET /files/by-uri?uri=` — download file by URI
- `GET /files/xml/by-uri?uri=` — get XML by URI
- `GET /files/xml/eaadhaar` — eAadhaar XML (v3)
- `POST /files/upload` — upload file
- `POST /files/pull` — pull document
- `POST /meta/issuers` — issuers
- `POST /meta/doctype` — doctype
- `POST /meta/parameters` — parameters
- `POST /meta/verify` — account verify (v2)
- `POST /meta/pushuri` — push URI
- `POST /meta/stats` — statistics counts

### Linting and quality
- Run `npm run lint` before committing.
- Fix reported issues or disable rules minimally with clear intent.

### Performance tips
- Use React.lazy and code-split for large pages.
- Memoize heavy components (`React.memo`, `useMemo`, `useCallback`) when props are stable.
- Keep bundle size small; favor on-demand imports.

### Accessibility
- Use semantic HTML elements.
- Provide labels for form controls and alt text for images.
- Ensure sufficient color contrast with the chosen theme.

### Common file patterns
- Components: `PascalCase.jsx`
- Pages: `PascalCase.jsx`
- CSS files: `kebab-case.css`

## Troubleshooting
- Dev server won’t start: ensure Node 16+, reinstall deps, clear lockfile if needed.
- Blank page: check router paths, console errors, and that `main.jsx` mounts the app.
- Styles not applied: verify imports to `global.css` and class names.

## License & contributions
- License: MIT (see `README.md`).
- Contributions: create a feature branch and open a PR (see `README.md`).

---
This `info.md` is optimized for both humans and AI agents to quickly understand the project and make safe, incremental updates.
