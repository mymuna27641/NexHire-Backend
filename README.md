# NexHire

NexHire is a Vite + React frontend that combines authentication, applicant workflows, recruiter workflows, job portal screens, CV analysis, and IQ-test flows.

## Flow

```txt
/ or /register  --login/register--> authenticated
                                      |
                                      v
/dashboard                    Applicant dashboard
/jobs                         Browse jobs
/applications                 My applications
/cv-analysis                  CV analysis
/tests                        IQ test system

/recruiter                    Recruiter dashboard
/recruiter/jobs               Job postings
/recruiter/applicants         Applicant management
/recruiter/rankings           AI rankings
/recruiter/analytics          Analytics
```

- Protected routes redirect unauthenticated users back to the auth screen.
- Recruiter users are routed into `/recruiter/*`; applicant users use the applicant workspace.
- The access token is stored in `localStorage` and refreshed through the API client when possible.

## Tech Stack

- React 19 + React Router 7
- Vite
- `echarts-for-react` for charts
- `lucide-react` for dashboard icons
- Font Awesome CDN for auth screen icons

## Run

```bash
npm install
npm run dev
```

The dev server defaults to `http://localhost:5174`.

## API Integration

The app defaults to the deployed NexHire API:

```txt
https://nexhire-wohr.onrender.com/api/v1
```

To point at a local Django backend, create `.env`:

```txt
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

Key API files:

```txt
src/api/
  client.js             API base URL, auth refresh, apiRequest(), unwrapList(), qs()
  jobsApi.js            jobs, saved jobs, create/update/delete
  applicationsApi.js    job applications, applicant lists, status updates
  profileApi.js         applicant and recruiter profiles
  aiApi.js              IQ tests, CV analysis, ranking endpoints
  rankingsApi.js        recruiter ranking aliases
  normalize.js          backend-to-UI status/data mapping
  derive.js             recruiter dashboard and analytics calculations
```

`src/auth/authApi.js` handles `/auth/login/`, `/auth/register/`, `/auth/me/`, `/auth/refresh/`, and `/auth/logout/`.

## Structure

```txt
src/
  api/                 backend integration layer
  assets/              shared images and brand assets
  auth/                auth UI, auth API, session state, route guards
  components/          reusable UI grouped by product area
  context/             app providers and hooks
  data/                fallback data, UI helpers, local normalizers
  pages/               route-level screens grouped by product area
  styles/              product-area CSS bundles
  utils/               shared utility helpers
  App.jsx              public/protected route wiring
  main.jsx             BrowserRouter + AuthProvider entrypoint
```

Root-level files are tooling and deployment config: `index.html`, `package.json`, `vite.config.js`, `eslint.config.js`, lock files, and `.gitignore`.

## Notes

- Auth styling is scoped under `.auth-page` so global resets do not leak into dashboard layouts.
- Recruiter pages load live jobs/applications through `src/api` and derive dashboard analytics from that data.
- Job portal screens use API data first and keep local fallback/normalizer data for resilience.

## Deployment

Render Static Site settings:

- Branch: `combine`
- Build command: `npm ci && npm run build`
- Publish directory: `dist`
- Rewrite rule: `/* -> /index.html`

Render Backend settings:

- Root directory: `backend`
- Build command: `./render-build.sh`
- Start command: use your existing Django start command
- Environment variables: set `SECRET_KEY`, `DEBUG=False`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, and `GEMINI_API_KEY`

The backend build script installs Python dependencies and runs:

```bash
python manage.py migrate --noinput
```

This creates the Supabase/Postgres tables required by registration, jobs, applications, and AI flows.
