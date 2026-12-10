# E-Health — Connecting Nation's Health

> **"One Patient. One Record. Trusted Everywhere."**

E-Health is a consent-first digital medical records and healthcare coordination platform built for Bangladesh. It unifies prescriptions, diagnostic lab reports, hospital admissions, daily vitals, and appointment scheduling under a single **Universal Patient Health ID (`P-XXXXXXXX`)**, while enforcing strict PostgreSQL Row-Level Security (RLS) across isolated role portals.

---

## Key Capabilities

### Four Role-Isolated Portals
| Portal | Capabilities |
| :--- | :--- |
| **Patient Health Vault** | Read-only chronological medical timeline, daily vitals tracking (Blood Pressure, Heart Rate, Blood Glucose, Body Weight), specialist discovery, in-clinic & telemedicine appointment booking, explicit provider consent controls, and a bilingual AI Health Explanation Assistant. |
| **Doctor Consultation Desk** | Fast Health ID lookup, consent-gated access to longitudinal patient charts, structured digital e-prescriptions, issued prescription archive, and lab report review. |
| **Diagnostics & Pathology Lab** | Walk-in or registered patient index lookup, PDF/image diagnostic report upload via private signed storage URLs, daily/monthly turnaround metrics, and pending consent tracking. |
| **Hospital Operations** | Central patient index search, inpatient admission/outpatient/emergency encounter logging, active inpatient tracking, discharge workflows, and hospital prescriptions. |

### Platform Highlights
- **Consent-First Security Governance**: Healthcare providers can only access a patient's full history after explicit relationship approval (`patient_provider_relationships`) enforced at the PostgreSQL RLS layer.
- **Encrypted Medical Document Storage**: Lab reports and clinical attachments live in a private Supabase Storage bucket and are viewed strictly through short-lived signed URLs.
- **Bilingual (`EN` | `বাংলা`) Support**: Instant interface switching across public pages, patient workflows, provider dashboards, and AI explanations, paired with `Plus Jakarta Sans`, `DM Sans`, and `Noto Sans Bengali` typography.
- **Material You Theme System**: Vibrant jewel-botanical Light, Dark, and System themes with Radix UI primitives (`Tabs`, `Accordion`, `Dialog`).
- **Google OAuth & Email Auth**: Supports patient registration (`role = 'patient'` enforced server-side), email/password login, password recovery, and Google Sign-In via `/auth/callback`.
- **AI Health Explanation Assistant**: Educational, non-diagnostic medical term, prescription, and lab-finding breakdowns powered by the `gemini-ai` Supabase Edge Function (`gemini-3.8-flash` with fallbacks and an offline clinical glossary).
- **Direct Contact Inquiry & Email Alerts**: Validated inquiries saved to `public.contact_inquiries` and forwarded automatically to your inbox via the `contact-inquiry` Edge Function and Resend API.

---

## Technology Stack

- **Frontend**: React 19, Vite 8, React Router v7
- **UI & Styling**: Radix UI Primitives, `class-variance-authority`, `clsx`, Lucide React, CSS Custom Properties (Material You Design Tokens)
- **Backend & Database**: Supabase Auth, PostgreSQL with Row-Level Security (RLS), Supabase Storage (Private Bucket)
- **Serverless Edge Functions (Deno)**:
  - `gemini-ai` — Google Gemini API (`generateContent`) proxy with explicit user JWT verification (`supabase.auth.getUser`)
  - `contact-inquiry` — Database-verified Resend transactional email dispatcher
- **Testing & Tooling**: Vitest, ESLint 10, Vercel SPA routing (`vercel.json`)

---

## Project Structure

```text
ehealth/
├── public/
│   └── favicon.svg                 # Adaptive brand mark favicon
├── src/
│   ├── __tests__/                  # Vitest unit tests
│   ├── components/
│   │   ├── ai/                     # Structured AI response card renderer
│   │   ├── appointments/           # Booking & telemedicine modals
│   │   ├── common/                 # BrandLogo, PDF viewer, search modal
│   │   ├── dashboard/              # Health tracking widgets & quick lookup
│   │   ├── layout/                 # Public & portal navbars, sidebar, footer
│   │   ├── records/                # Medical timeline & detail drawer
│   │   └── ui/                     # Reusable primitives & Radix/Shadcn UI
│   ├── contexts/                   # AuthContext, ThemeContext, ToastContext, LanguageContext
│   ├── hooks/                      # Custom hooks (patient search, records, focus trap)
│   ├── lib/                        # Supabase client, validators, permissions, AI markdown parser
│   ├── locales/                    # English (en.js) & Bangla (bn.js) dictionaries
│   ├── pages/
│   │   ├── auth/                   # Login, Register, OAuth callback, Password reset
│   │   ├── public/                 # Landing Bento, Find Doctors, About Us, Contact
│   │   ├── patient/                # Patient Dashboard, History, Appointments, AI Assistant, etc.
│   │   ├── doctor/                 # Doctor Dashboard, Patients, New Prescription, Reports
│   │   ├── diagnostics/            # Diagnostics Dashboard, Patients, New Report, Reports
│   │   └── hospital/               # Hospital Dashboard, Patients, Visits, Prescriptions
│   └── services/                   # Supabase data & Edge Function service layer
├── supabase/
│   ├── config.toml                 # Local CLI & Edge Function JWT settings
│   ├── seed.sql                    # Optional sample clinical seed data
│   ├── functions/
│   │   ├── gemini-ai/index.ts      # AI Health Assistant Edge Function
│   │   └── contact-inquiry/index.ts# Resend email notification Edge Function
│   └── migrations/                 # Sequential PostgreSQL schema & RLS migrations (001–011)
├── .env.example                    # Frontend environment template
├── vercel.json                     # Vercel SPA rewrite rules
└── vite.config.js                  # Vite build & Vitest configuration
```

---

## Getting Started

### 1. Prerequisites
- **Node.js** 18+ and **npm**
- A **Supabase** project
- *(Optional)* **Google Cloud OAuth** client credentials for Google Sign-In
- *(Optional)* **Google Gemini API key** for Live AI explanations
- *(Optional)* **Resend API key** for Contact inquiry email notifications

### 2. Frontend Environment Setup
Copy `.env.example` to `.env` and fill in your Supabase client credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
```

> **Security Note:** Never place `GEMINI_API_KEY`, `RESEND_API_KEY`, or `SUPABASE_SERVICE_ROLE_KEY` in `.env` (`VITE_*` variables are exposed to the browser bundle). Server secrets belong strictly in **Supabase Edge Functions → Secrets**.

### 3. Database Migrations (`supabase/migrations`)
Run all migrations sequentially (`001` through `011`) in **Supabase Dashboard → SQL Editor** (or via Supabase CLI):

1. `001_initial_schema.sql` — Core clinical tables, enums, triggers, and helper functions
2. `002_rls_policies.sql` — Strict role-based Row-Level Security policies
3. `003_storage.sql` — Private medical document storage bucket & access policies
4. `004_provider_search_and_fixes.sql` — Provider directory search RPCs
5. `005_unregistered_patients.sql` — Walk-in patient creation & auth signup linkage
6. `006_rls_and_index_fixes.sql` — Indexes and unregistered patient RLS refinements
7. `007_consent_access_control.sql` — Consent request/approve/revoke workflow
8. `008_clinical_action_relationships.sql` — Clinical relationship checks & storage MIME rules
9. `009_security_and_clinical_integrity.sql` — Role hardening, walk-in claiming, discharge RPC, audit triggers, `contact_inquiries`
10. `010_appointments_and_vitals.sql` — `appointments` and `patient_vitals` tables with RLS
11. `011_contact_inquiries_grants.sql` — `notified_at` / `notification_error` columns and public/service-role grants on `contact_inquiries`
12. *(Optional)* `supabase/seed.sql` — Sample clinical data for local testing

### 4. Supabase Auth (Google OAuth)
1. In **Google Cloud Console → Google Auth Platform → Clients**, create a Web Application OAuth client with authorized redirect URI:  
   `https://<your-project-ref>.supabase.co/auth/v1/callback`
2. In **Supabase Dashboard → Authentication → Sign In / Providers → Google**, paste the **Client ID** and **Client Secret**.
3. Under **Authentication → URL Configuration**, set your **Site URL** and add `<origin>/auth/callback` (e.g. `http://localhost:5173/auth/callback` and your production Vercel URL).

### 5. Supabase Edge Functions & Secrets
Set the following secrets under **Supabase Dashboard → Edge Functions → Secrets**:

| Secret | Required For | Notes |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | `gemini-ai` | Google AI Studio API key |
| `RESEND_API_KEY` | `contact-inquiry` | Resend API key (`re_...`) |
| `CONTACT_NOTIFY_EMAIL` | `contact-inquiry` | Recipient inbox (must match your Resend account email unless using a verified domain) |
| `RESEND_FROM_EMAIL` | `contact-inquiry` *(optional)* | Custom verified sender (defaults to `E-Health Inquiries <onboarding@resend.dev>`) |

Deploy both Edge Functions from `supabase/functions/`:
- **`gemini-ai`** (`supabase/functions/gemini-ai/index.ts`) — Set **Verify JWT with legacy secret** to **OFF** (the function verifies user sessions directly via `supabase.auth.getUser(token)`).
- **`contact-inquiry`** (`supabase/functions/contact-inquiry/index.ts`) — Set **Verify JWT with legacy secret** to **OFF** (the function verifies the inserted `contact_inquiries` row ID via `service_role` before emailing).

### 6. Local Development & Verification

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run ESLint check
npm run lint

# Run unit tests (Vitest)
npm test

# Build production bundle
npm run build
```

---

## Deployment (Vercel)
1. Push your repository to GitHub and import it in **Vercel**.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in **Vercel → Project Settings → Environment Variables**.
3. `vercel.json` is pre-configured with client-side SPA rewrites so direct routes (`/about`, `/doctors`, `/auth/callback`, `/patient`, etc.) resolve properly.
