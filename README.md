# Lendora Frontend

Web client for **Lendora**, a neighborhood resource-sharing platform for discovering nearby items, managing borrow requests, leaving community reviews, and moderating community activity.

> This repository contains the React + Vite frontend (`SPA`). It connects to the standalone [Lendora Backend](https://github.com/your-org/lendora-backend) REST API (update this link to your backend repository URL).

---

## Key Features

- **Resource Discovery & Mapping** — Browse, filter, and inspect community-shared items with Leaflet / OpenStreetMap location views (`leaflet`, `react-leaflet`).
- **Authentication & Account Flows** — Signup, login, JWT token refresh/logout, email verification (`verify-email`, `resend-verification`), and password reset (`forgot-password`, `reset-password`).
- **Borrowing & Notifications** — Create, approve, reject, return, and track borrow requests, alongside in-app notification views.
- **Role-Based Portals** — Dedicated Borrower, Lender, and Admin dashboards (`/borrower-portal`, `/lender-portal`, `/admin-portal`, `/admin/resources`, `/manage-categories`).
- **Community, Profiles & Reporting** — Public and editable member profiles, favorites, reviews, community activity feed (`/community`), and safety reporting workflows (`/submit-report`, `/my-reports`).
- **AI-Assisted Listing & Search** — Frontend integration with backend AI image analysis, description generation, semantic search, recommendations, and borrowing assistant endpoints.
- **Accessibility & Responsive Design** — Semantic landmarks, keyboard-navigable menus and modals, visible focus indicators, descriptive form labels, and mobile drawer navigation.

---

## Screenshots

| Home | Browse Resources |
| --- | --- |
| ![Lendora Home Page](docs/screenshots/home.png) | ![Browse Resources](docs/screenshots/resources.png) |

| Community Activity | Log In | Sign Up |
| --- | --- | --- |
| ![Community Dashboard](docs/screenshots/community.png) | ![Log In](docs/screenshots/login.png) | ![Sign Up](docs/screenshots/signup.png) |

---

## Tech Stack

| Category | Packages |
| --- | --- |
| Framework | React 19 (`react`, `react-dom`) |
| Routing | React Router 7 (`react-router-dom`) |
| Build Tool | Vite 8 (`vite`, `@vitejs/plugin-react`) |
| HTTP Client | Axios (`axios`) |
| Maps | Leaflet & React-Leaflet (`leaflet`, `react-leaflet`) |
| Icons | Lucide React (`lucide-react`) |
| Linting | Oxlint (`oxlint`) |

---

## Folder Structure

```text
frontend/
├── docs/
│   └── screenshots/        # Application screenshots referenced in README
├── public/
│   ├── favicon.svg         # App icon
│   └── videos/             # Static public video assets
├── src/
│   ├── AI/                 # AI listing/search/assistant UI components
│   ├── auth/               # Route guards and auth context/helpers
│   ├── Borrowing/          # Borrow request workflows & details
│   ├── Community/          # Community activity feed
│   ├── Home/               # Landing page
│   ├── Login/              # Login, signup, verification, and password reset pages
│   ├── Notifications/      # Notification center views
│   ├── Portal/             # Borrower, lender, and admin dashboards
│   ├── Profile/            # My profile, edit profile, and public member profiles
│   ├── Reports/            # Report submission & tracking pages
│   ├── Resources/          # Resource browser, details, editor, favorites, categories
│   ├── Reviews/            # Resource and member review components
│   ├── UI/                 # Shared layout, feedback states, modals, and error boundary
│   ├── App.jsx             # Route table and lazy-loaded page definitions
│   ├── index.css           # Global design tokens and base styles
│   └── main.jsx            # React entry point
├── .gitignore
├── .oxlintrc.json          # Oxlint configuration
├── index.html              # HTML entry document
├── package.json
└── vite.config.js          # Vite & production VITE_API_URL validation
```

---

## Prerequisites

- **Node.js** 20+ and **npm** 10+ (recommended)
- A running **Lendora Backend** instance (see [Backend & Database Setup](#backend--database-setup))

---

## Installation

1. Clone the repository and enter the project folder:

   ```bash
   git clone <frontend-repo-url>
   cd frontend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local environment file `.env` in the `frontend/` directory (do **not** commit `.env`; it is excluded in `.gitignore`):

   ```env
   VITE_API_URL=http://localhost:8000
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   Vite opens the app at `http://localhost:5173`.

---

## API Configuration

All API requests read the backend origin from `VITE_API_URL`:

| Environment | `VITE_API_URL` Example | Notes |
| --- | --- | --- |
| Local development | `http://localhost:8000` | Points to local Django development server |
| Production build | `https://api.lendora.example` | Enforced at build time by `vite.config.js` |

`vite.config.js` validates `VITE_API_URL` during `npm run build` and fails the build if:
- `VITE_API_URL` is missing,
- it does not use `https://`,
- it embeds credentials, a non-root path, query string, or hash, or
- it points to `localhost`, `127.0.0.1`, or `[::1]`.

Ensure the backend `CORS_ALLOWED_ORIGINS` includes the frontend origin (`http://localhost:5173` locally, or your HTTPS frontend origin in production).

---

## Backend & Database Setup

The frontend does not connect directly to a database. All persistence (users, resources, borrow requests, reviews, notifications, reports) runs through the Django REST API and PostgreSQL database configured in the backend repository:

1. Start PostgreSQL and configure the backend database (`db_lendora` by default) and migrations (`python manage.py migrate`) in the backend repository.
2. Start the Django API server (default `http://localhost:8000`).
3. Set `VITE_API_URL=http://localhost:8000` in `frontend/.env` before starting `npm run dev`.

---

## Testing & Verification

Run linting and production bundle verification locally:

```bash
# Run Oxlint across the codebase
npm run lint

# Verify production bundle with a valid public HTTPS API origin
# Bash / macOS / Linux:
VITE_API_URL=https://api.lendora.example npm run build

# PowerShell (Windows):
$env:VITE_API_URL="https://api.lendora.example"; npm run build
```

You can also preview the built `dist/` bundle locally:

```bash
npm run preview
```

---

## Production Deployment

Lendora's frontend compiles to static assets in `dist/` and can be hosted on any static/SPA host (e.g., **Cloudflare Pages**, **Netlify**, **Vercel**, or Nginx):

1. Configure build settings on your hosting provider:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
   - **Environment variable:** `VITE_API_URL=https://your-backend-api-domain`
2. Configure **SPA history fallback** so unknown non-file routes serve `/index.html` with HTTP 200 (required for direct navigation to routes such as `/resources`, `/community`, `/login`, `/reset-password`, and `/profiles/:id`).
3. Ensure your backend allows the deployed frontend HTTPS origin in `CORS_ALLOWED_ORIGINS` and `FRONTEND_URL`.
4. After deployment, verify `/` renders, direct route refreshes succeed, media images load, and authentication/API requests target your HTTPS API domain.
