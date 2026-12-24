# Nurseon

Nurseon is a nursing review app built with React, TypeScript, Vite, Tailwind CSS, FastAPI, Supabase Auth, and Supabase Postgres. Gemini API access powers AI study features.

## Run locally

Prerequisites: Node.js 20.19+ or 22.12+, Python 3.10+, and Docker Desktop.

### 1. Start local Supabase

In PowerShell:

```powershell
cd Nurseon-Backend
npx supabase start
npx supabase status
```

The first start downloads the local Supabase services. Copy the API URL, `anon key`, and `service_role key` from the status output into the two `.env` files below. The migration under `Nurseon-Backend/supabase/migrations` creates the application data table. Supabase Studio runs at <http://127.0.0.1:54323>.

To stop the local services, run `npx supabase stop` from `Nurseon-Backend`.

### 2. Configure environment files

Copy `Nurseon/.env.example` to `Nurseon/.env` and `Nurseon-Backend/.env.example` to `Nurseon-Backend/.env`.

- Frontend `.env`: set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or the legacy anon key) from the same Supabase project. Keep `VITE_API_URL=http://localhost:5000`.
- Backend `.env`: set `SUPABASE_URL` to that same project URL and `SUPABASE_SECRET_KEY` to its server-only secret/service-role key. Never put this key in the frontend `.env`. Add a Gemini API key to enable AI features.
- In Supabase Authentication URL Configuration, use `http://localhost:5173` as the Site URL and allow `http://localhost:5173/**` as a redirect URL. For Google sign-in, enable Google under Authentication Providers and configure the Google OAuth callback shown by Supabase. Email confirmation can stay enabled; registration displays a confirmation prompt if Supabase does not return a session. The email confirmation link should redirect to `http://localhost:5173`.

### 3. Install and start the backend

```powershell
cd Nurseon-Backend
py -m venv .venv
.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
py -m uvicorn Nurseon:app --reload --host 0.0.0.0 --port 5000
```

The API docs are at <http://localhost:5000/docs>.

### 4. Install and start the frontend

In another terminal:

```powershell
cd Nurseon
Copy-Item .env.example .env
npm install
npm run dev
```

Open <http://localhost:5173>.

## Laboratory reference and dosage practice

- **Care plans → Laboratory values** (`/nursing-care-plan/laboratory-values`) includes CBC, electrolytes, renal and liver function, glucose, and ABG learning. Select a test and its source/age-specific interval, compare a fictional result, or practice a patient case. The listed intervals are selected teaching examples, not a complete clinical reference. Source links, specimen context, and population labels are stored in `src/features/laboratory/labData.ts`; the Iowa pediatric appendix includes historical material. Review the performing laboratory's current guidance before updating content.
- **Dosage calculator** (`/nursing-dosage-calculator`) provides local calculations and 18 practice exercises covering tablets, liquids, weight-based doses, IV pumps, gravity flow, and conversions. Dose basis and rounding are explicit. It is an educational environment, not a clinical medication calculator.
- Both features use curated content and deterministic calculations in the browser. They add no AI requests, API endpoints, Supabase tables, or stored patient data. Practice answers reset when leaving the exercise.

Validate with `npm run typecheck`, `npm run build`, and `npm run lint`. The existing ESLint configuration covers JavaScript; TypeScript is checked by `tsc`. Run the learning-tool regression tests using Node.js 24+: `node --test tests/learning-tools.test.mjs`.

## Supabase data model

Authentication is handled by Supabase Auth. Existing feature records use `public.nurseon_documents`, a Postgres JSONB document table with a collection name and record ID. This lets the API preserve current feature data while removing Firebase. The service role key is server-only; do not add it to the frontend environment.

## Deployment

The frontend can be deployed to Vercel and the FastAPI service to a Python host such as Render later. Set the frontend `VITE_*` variables and backend `SUPABASE_*`, `GEMINI_API_KEY`, and `FRONTEND_URL` variables in those services. The Supabase project can be created independently; no Render or Vercel deployment is required for local development.
