# E-Health (`ehealthbd`) — Full Codebase Audit & Next-Agent Upgrade Guide

> **Purpose:** This document is the complete technical audit and step-by-step execution playbook for upgrading the **E-Health** platform across **Database/RLS, Supabase Edge Functions, Data Services, Frontend Architecture, Clinical Workflows, UI/UX & Accessibility, Bilingual (Bangla/English) Readiness, Performance, and Automated Testing**.

---

## 0. Mandatory Guardrails & Workspace Orientation

### 0.1 Workspace Layout
- **Application Root:** `d:\ehealthbd\ehealth` (run all `npm`, `npx`, `vite`, and `supabase` CLI commands inside `d:\ehealthbd\ehealth`, **not** `d:\ehealthbd`).
- **Stray Root File:** `d:\ehealthbd\package-lock.json` (`88 B` empty stub) is outside `ehealth/` and should be deleted.
- **Environment Hygiene:** `d:\ehealthbd\ehealth\.env` is properly gitignored (`.gitignore:14-16`) and contains only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Never expose `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` in any `VITE_*` variable.

### 0.2 Binding Product & Design Rules (Read Before Touching UI)
Read `PRODUCT.md` and `DESIGN.md` before modifying any component:
1. **Creative North Star — "The Trusted Record":** Institutional, high-density, hairline-first (`1px solid var(--border-default)` + `--shadow-sm`), zero consumer-wellness tropes (no pastel gradients, no mascots/emojis, no gamification).
2. **Provenance Palette Rule (`DESIGN.md:242`):**
   - **Record Blue (`--color-blue`)** = Prescriptions
   - **Assay Purple (`--color-purple`)** = Diagnostic Reports
   - **Verified Teal (`--color-teal` / `--accent`)** = Hospital Visits, Primary Actions, Active Authorization
3. **Square-Tile & Pill-Means-Status Rules (`DESIGN.md:327-329`):** Icons sit inside rounded squares (`--radius-md`/`--radius-sm`). Circles/`--radius-full` are strictly for user avatars and read-only status pills.
4. **Honesty Rule (`PRODUCT.md:69-71, 79`):** Never fabricate real hospital partnerships, patient counts, certifications, or simulated backend submissions disguised as real. Replace trademarked real company names (`"Popular Diagnostics"` / `"Popular Diagnostic Centre"`) with clearly fictional demo names.
5. **Preserved Custom Footer Override (DO NOT REVERT):**
   - `src/components/layout/PublicFooter.jsx` and `src/components/layout/PublicLayout.css` (`lines 156-221`) have been intentionally simplified per the repository owner's explicit requirement to render **only**:
     `Made with [Heart icon] by [GitHub avatar] imranonweb` → linking to `https://github.com/imranonweb/`.
   - **Do not** re-add multi-column footer links, copyright bars, or multi-contributor lists to `PublicFooter.jsx`. Keep multi-member team attribution on `/about` (`src/pages/public/AboutUs.jsx`).

---

## 1. Current Architecture & Documentation Drift

```mermaid
flowchart TB
  subgraph Client["React 19 + Vite 8 SPA (src/)"]
    Public["Public Pages: /, /about, /contact"]
    Auth["Auth Pages: /login, /register, /forgot-password, /reset-password, /auth/callback"]
    Patient["Patient Portal (/patient/*) — Read-Only + Consent Governance + AI Explainer"]
    Doctor["Doctor Portal (/doctor/*) — Lookup, Consent Request, Timeline, e-Prescribing"]
    Diag["Diagnostics Portal (/diagnostics/*) — Lookup, Lab Report & Scan Upload"]
    Hosp["Hospital Portal (/hospital/*) — Visits/Admissions, Discharge & Prescriptions"]
    Services["Service Layer (src/services/*.js) + Hooks (src/hooks/*.js) + AuthContext"]
  end

  subgraph Backend["Supabase Backend (supabase/)"]
    SupaAuth["Supabase Auth (auth.users + handle_new_auth_user trigger)"]
    PG["PostgreSQL: 12 public tables + 6 ENUMs + 15 SQL functions/RPCs + RLS"]
    Storage["Private Storage Bucket: medical-records (PDF/JPEG/PNG/WEBP, 10MB)"]
    Edge["Edge Function: gemini-ai/index.ts (Undeployed / Inert)"]
  end

  Public & Auth & Patient & Doctor & Diag & Hosp --> Services
  Services -->|PostgREST + RPC| PG
  Services -->|JWT Auth| SupaAuth
  Services -->|Signed URLs| Storage
  Patient -->|functions.invoke| Edge
```

### Documentation vs. Codebase Drift
| Claim in Docs | Actual State in Repo | Impact |
| :--- | :--- | :--- |
| `README.md:39-43` & `PRODUCT.md:67` list **3** migrations (`001`–`003`) | There are **8** migrations (`001_initial_schema.sql` → `008_clinical_action_relationships.sql`) | Running only `001`–`003` breaks signup (`handle_new_auth_user` lives in `005`) and all provider search/consent RPCs (`004`–`008`). |
| `PRODUCT.md:50, 67` claims **13** RLS-protected tables | **12** tables exist in `public` (`001` numbered `-- 1. ENUM TYPES` as section 1, making `audit_logs` section 13) | Update docs (or add missing tables in Phase 3) so architecture defenses are accurate. |
| `docs/FINAL_UI_UX_COMPLETION.md` claims all UI/UX audit items are done | Several items remain broken or incomplete (e.g., raw `<button>` spinners, `<44px` touch targets, broken logo in light mode, unstyled `PatientSearch`) | Verify every component directly in code rather than trusting prior completion docs. |
| Missing `supabase/config.toml` | No `config.toml` exists under `supabase/` | `supabase start`, `supabase db reset`, type generation, and Edge Function `verify_jwt` config cannot run locally until initialized. |

---

## 2. Master Audit Findings Ledger

### 2.1 `P0` — Runtime Crashes, Broken Core Flows & Clinical Safety Bugs

| ID | Location | Defect & Evidence | Consequence |
| :--- | :--- | :--- | :--- |
| **P0-1** | `src/components/forms/PrescriptionForm.jsx:16, 129`<br>`src/components/forms/HospitalVisitForm.jsx:12, 93` | Both components write `const [searchParams] = useSearchParams();` (omitting `setSearchParams`), then call `setSearchParams({}, { replace: true })` inside `onClear`. | Clicking **"Change"** on a selected patient throws `ReferenceError: setSearchParams is not defined` and white-screens the entire app (no ErrorBoundary exists). |
| **P0-2** | `src/App.jsx:74, 78`<br>`src/components/layout/ProtectedRoute.jsx:47-49`<br>`src/pages/auth/ResetPassword.jsx:8-47` | `/reset-password` is nested inside `<PublicOnlyRoute>`. Clicking a Supabase password recovery link establishes a recovery session (`user` + `role`), causing `PublicOnlyRoute` to immediately redirect to `/{role}` **before** the user can enter a new password. | Password reset is completely unusable end-to-end. |
| **P0-3** | `supabase/migrations/001_initial_schema.sql:60`<br>`supabase/migrations/005_unregistered_patients.sql:29-30, 319`<br>`src/components/forms/CreatePatientForm.jsx:292` | `005` dropped `NOT NULL` on `profiles.auth_user_id` for walk-in patients, **but left `profiles.email TEXT NOT NULL`**. `CreatePatientForm` marks Email optional and sends `p_email: null`. | Registering any walk-in patient without an email crashes with PostgreSQL `23502` (`null value in column "email"`). |
| **P0-4** | `src/services/searchService.js:182-184`<br>`src/services/doctorService.js:168-170, 221-223`<br>`src/pages/hospital/PatientDetail.jsx:251`<br>`src/pages/doctor/PatientDetail.jsx:171, 260` | `patient_profiles.profile_id` is `UNIQUE` (`001:124`), so PostgREST returns `patient_profiles` as a **single object**, not an array. Services read `patient_profiles?.[0]?.allergies`, which is always `undefined`. | **Clinical hazard:** Prescribing doctors always see **"Known Allergies: None reported"** and missing blood group/emergency contact/Health ID even when severe drug allergies (e.g. Penicillin) exist in the DB. |
| **P0-5** | `src/services/searchService.js:147-223`<br>`src/pages/doctor/PatientDetail.jsx:57`<br>`src/pages/hospital/PatientDetail.jsx:63`<br>`src/components/forms/DiagnosticReportForm.jsx:101` | `searchService.getPatientById(id)` queries `profiles` and `patient_profiles` directly (blocked by RLS unless an `'active'` relationship already exists) instead of calling a `SECURITY DEFINER` minimal-identity RPC. | Navigating to a patient detail page from search results or right after creating a walk-in patient (`DoctorPatients.jsx:473`, `HospitalPatients.jsx:285`) returns `null` and shows **"Patient Not Found"**, making the detail-page consent request screen unreachable. |
| **P0-6** | `supabase/seed.sql:7-21, 81-108, 148-155`<br>`src/pages/auth/Login.jsx:77, 219-227` | 1) Creating demo users in Auth Dashboard fires `005`'s `handle_new_auth_user()`, setting `role = 'patient'`; `seed.sql:106` `ON CONFLICT` never updates `role`, leaving all 9 demo accounts stuck as `patient`.<br>2) `seed.sql:148` `ON CONFLICT` on `patient_profiles` loses `P-9824F1A2` and leaves `is_registered = FALSE`.<br>3) `Login.jsx:77` quick-fills password `'1234'` while `seed.sql` uses `'Demo@12345'`. | Demo/evaluation environments seeded with `seed.sql` have broken provider logins and mismatched quick-fill credentials. |

---

### 2.2 `P0` — Critical Security, RLS & AI Safety Vulnerabilities

| ID | Location | Vulnerability & Evidence | Exploit / Risk |
| :--- | :--- | :--- | :--- |
| **SEC-1** | `supabase/migrations/005_unregistered_patients.sql:91-94, 208-221, 379-382`<br>`src/pages/auth/Register.jsx:9-34`<br>`supabase/migrations/001_initial_schema.sql:90`<br>`supabase/migrations/002_rls_policies.sql:32-42` | 1) `handle_new_auth_user()` trusts `NEW.raw_user_meta_data->>'role'` (`doctor`, `hospital`, `diagnostics`, `admin`).<br>2) `Register.jsx:29-34` exposes provider roles publicly right beneath a comment (`lines 9-27`) forbidding it.<br>3) `005:379` stripped `AND role = 'patient'` from `profiles_insert_own`.<br>4) `organizations.is_verified` defaults to `TRUE`.<br>5) `enforce_profile_role_integrity()` (`002:32-42`) checks `current_user` inside a `SECURITY DEFINER` function (where `current_user` is always `postgres`, making it a complete no-op). | Any anonymous attacker can self-register as a verified `doctor`, `hospital`, `diagnostics`, or `admin`. |
| **SEC-2** | `supabase/migrations/005_unregistered_patients.sql:114-158` | `handle_new_auth_user()` links new signups to unregistered patients via `pp.patient_identifier ILIKE v_health_id` (no `%`/`_` escaping) or unverified `phone`/`email` match before email confirmation, overwriting `full_name` and `email`. | Signing up with `health_id = "%"` hijacks the oldest walk-in patient's identity and full medical history. |
| **SEC-3** | `supabase/migrations/008_clinical_action_relationships.sql:30, 68-70, 98-111`<br>`supabase/migrations/005_unregistered_patients.sql:479, 538`<br>`supabase/migrations/007_consent_access_control.sql:80, 114-137` | 1) Both `ensure_clinical_relationship` (`008`) and `create_provider_relationship` (`005`, never dropped) are granted to `authenticated` and unilaterally set `status = 'active'` (or upgrade `'pending'` → `'active'`) without patient approval.<br>2) None of the relationship RPCs verify `p_org_id` belongs to the caller.<br>3) After `'revoked'`, `request_provider_access` (`007:114-137`) hits `INSERT ... ON CONFLICT DO NOTHING` and silently leaves status `'revoked'` while returning `'pending'`.<br>4) When `'revoked'`, `008:108` returns `'revoked_preserved'` while table/storage `INSERT` RLS requires `'active'`, failing with `42501`. | Complete bypass of the patient-consent model advertised across the product, plus broken re-request flow once revoked. |
| **SEC-4** | `supabase/migrations/002_rls_policies.sql:146-148, 170-173, 304-312, 342-351, 400-402, 421-424, 437-439, 458-461, 489-492, 510-527, 541-543`<br>`supabase/migrations/004_provider_search_and_fixes.sql:220-254`<br>`supabase/migrations/005_unregistered_patients.sql:404-459` | 1) `profiles_select_provider_identities` leaks doctors' personal `phone`, `date_of_birth`, `blood_group`, `address` to `anon`.<br>2) `search_patients_for_provider('P-')` / `lookup_patient_by_identifier('%')` allow wildcard enumeration and leak patient `phone` & `email` pre-consent.<br>3) Author/org `SELECT` & `UPDATE` policies allow **revoked** providers to read and mutate past clinical records in-place.<br>4) `patient_profiles_update_own` allows patients to change `patient_identifier` and `is_registered`.<br>5) `audit_logs` is 100% unpopulated, allows client forgery (`audit_logs_insert_own`), and `ON DELETE CASCADE`s when profiles/orgs are deleted. | Broad PHI/PII leakage, record mutability violating `"Immutable Record"` guarantees, and non-functional audit logging. |
| **SEC-5** | `supabase/functions/gemini-ai/index.ts:6, 8-11, 19-27, 40-83`<br>`src/services/aiService.js:34-43, 75-94` | 1) `gemini-ai/index.ts` imports `createClient` (`line 6`) **and never calls it** — any non-empty `Authorization` header passes!<br>2) Wildcard `*` CORS, no input length limit, prompt injection via raw string interpolation, retired `gemini-1.5-flash` model (`line 58`), `?key=` in URL, unchecked `!geminiRes.ok` returning HTTP 200 on upstream error.<br>3) `aiService.js:77` uses `key.includes(k)` against `'od'` and `'bd'`, matching **`"blood"`**, **`"sodium"`**, **`"thyroid"`**, **`"abdominal"`** as *"once daily"* / *"twice daily"*, and `lines 89-93` return a fabricated reassuring clinical summary for any input when offline. | Quota theft, prompt injection, and medically dangerous misinformation shown to patients as `"AI Plain-Language Explanation"`. |
| **SEC-6** | `src/lib/validators.js:6-18, 69-75`<br>`src/services/storageService.js:17-23, 47, 78`<br>`src/components/common/PdfViewerModal.jsx:206` | 1) Client validators allow `image/svg+xml` (`.svg` — Stored XSS risk if bucket rules ever loosen) and `.gif`/`.bmp` (rejected by Storage bucket).<br>2) `if (!isTypeAllowed && !isExtAllowed)` uses `&&` instead of `||`, letting mismatched MIME/extension pass.<br>3) `Math.random()` filenames (`line 47`) and 1-hour (`3600s`) signed URLs (`line 78`). | Weak client validation, Storage upload mismatches, and long-lived signed PHI URLs after revocation. |

---

### 2.3 `P1` — Portal Functionality Gaps & Data-Mapping Bugs

#### Cross-Portal Issues
1. **Fake UUID-Derived Health IDs (`formatPatientId(patient_id)`):**
   - `DoctorDashboard.jsx:252`, `DoctorPrescriptions.jsx:95`, `DoctorReports.jsx:124`, `DiagnosticsDashboard.jsx:202`, `DiagnosticsReports.jsx:134`, `HospitalDashboard.jsx:206`, `HospitalVisits.jsx:133`, and `HospitalPrescriptions.jsx:119` pass `patient_id` (raw `profiles.id` UUID) to `formatPatientId()`, rendering fake IDs like `P-550E8400` instead of `patient_profiles.patient_identifier` (`P-9824F1A2`). Searching those displayed IDs returns 0 results.
2. **Dead Global Navbar Search (`src/components/layout/Navbar.jsx:47-54`):**
   - The search `<input>` shown at the top of every portal page has no `value`, `onChange`, `onKeyDown`, or results handler.
3. **Zero Pagination Controls & Truncated Client Search:**
   - `useMedicalRecords.js` supports `page`/`perPage`/`total`, yet no page renders Next/Previous controls (`MedicalHistory.jsx:10,14` leaves `total` unused). `PatientPrescriptions.jsx`, `PatientDiagnosticReports.jsx`, and `PatientHospitalRecords.jsx` filter only the first 20 rows in memory, and `MedicalHistory.jsx:63` fires an un-debounced network query on every keystroke with no stale-response cancellation.
4. **PostgREST `.or()` Filter Injection (`src/services/patientService.js:84, 137, 164`):**
   - Unescaped commas/parentheses in search input break `.or(\`title.ilike.%${search}%,...\`)` with HTTP 400.
5. **Orphan Storage Uploads & Unused Tables:**
   - Files are uploaded before DB row insertion with no rollback cleanup on DB failure; `storageService.createDocumentRecord` is never called (`documents` and `prescription_ai_extractions` tables are completely unused).

#### Patient Portal (`src/pages/patient/*`)
- **Invisible Pending Access Requests:** Neither `PatientDashboard.jsx`, `Sidebar.jsx`, nor `Navbar.jsx` shows a pending consent request count/banner; patients only discover requests if they visit `/patient/providers`.
- **No Confirmation Modal on Access Revocation (`PatientProviders.jsx:284-295`):** Single click immediately revokes access.
- **No Self-Service Walk-In Claim UI:** Registered patients who previously received a walk-in Health ID at a hospital/lab have no UI or verified RPC to claim/merge those records.
- **PDF Download Opens Tab Instead of Downloading (`PdfViewerModal.jsx:190`):** Prefers cross-origin `signedUrl` (where browsers ignore `download` attribute) over same-origin `blobUrl`; fullscreen state desyncs on `Esc` (`line 179`); mobile hides image zoom/rotate controls (`PdfViewerModal.css:335`).
- **Unhandled Clipboard Promise (`PatientDashboard.jsx:65-71`)** and non-transactional dual profile update (`PatientProfile.jsx:43-59`).

#### Doctor Portal (`src/pages/doctor/*`)
- **Corrupted "Context / Facility" & Summary on `DoctorDashboard.jsx:205, 271`:** Reads nonexistent `rec.metadata` (falling back to the logged-in doctor's own specialization on every lab/hospital row!) and nonexistent `rec.description` (column is `rec.summary`).
- **Broken EmptyState CTA (`DoctorPatients.jsx:261`):** Passes `onAction` instead of `action` prop (`EmptyState.jsx:1`), so `"Register New Patient"` button never renders.
- **Unbounded Dashboard Count (`doctorService.js:35`):** Fetches every authorized patient, prescription, and medical record across all history just to read `.length`.
- **Silent Save Errors (`DoctorProfile.jsx:42-59`):** Ignores `{ error }` from Supabase `.update()`.

#### Diagnostics Portal (`src/pages/diagnostics/*`, `src/components/forms/DiagnosticReportForm.jsx`)
- **Blank `"Uploaded This Month"` StatCard (`DiagnosticsDashboard.jsx:18, 88-90`):** `diagnosticsService.getDashboardStats()` omits `thisMonth`, overwriting state with `undefined`.
- **Fake `"✓ ACCESS GRANTED"` Badge (`DiagnosticReportForm.jsx:215`):** `status={accessStatus === 'none' ? 'active' : accessStatus}` displays green `ACCESS GRANTED` for unauthorized patients.
- **Missing Structured Lab Parameters (`DiagnosticReportForm.jsx:349-361`):** Only a plain `<textarea>` exists despite `PRODUCT.md:48` and `Landing.jsx:242` specifying structured test parameters with reference ranges.
- **Duplicate Routes (`App.jsx:130-131`):** Both `/diagnostics/reports/new` and `/diagnostics/upload-report` mount `<DiagnosticsNewReport />` with split navigation across pages.
- **Silent Save Errors (`DiagnosticsProfile.jsx:49-63`).**

#### Hospital Portal (`src/pages/hospital/*`, `src/components/forms/HospitalVisitForm.jsx`)
- **No Discharge / Update Workflow for Active Admissions:** No UI or `hospitalService` method exists to discharge an admitted patient (`discharge_date IS NULL`) or record a discharge summary.
- **No Date Order Check:** `HospitalVisitForm.jsx:135-153` and `hospital_visits` table allow `discharge_date < admission_date`.
- **No Admission-Linked Discharge Prescriptions (`PRODUCT.md:17, 48`):** `prescriptions` has no `visit_id` FK and hospital visit rows lack an `"Issue Discharge Prescription"` action.
- **`HospitalNewPrescription.jsx:10-24, 44-48` Race & Missing Metadata:** Renders `PrescriptionForm` while `orgId` is still `null`, never passes `hospital_name` (saving blank `organization_name`), and provides no attending doctor selector (`doctor_id` always `null`).
- **UI Bugs:** `"Dr. Dr. Sarah Rahman"` / `"Dr. Hospital Practitioner"` (`HospitalPrescriptions.jsx:138`), dead `v.doctor_name` check (`HospitalDashboard.jsx:225`), literal SQL-escaped `patient''s` (`HospitalPatientDetail.jsx:145, 181`), dropped `stats.thisMonth` card (`HospitalDashboard.jsx:79-92`), null-dereference crashes in `hospitalService.js:11,66,121,154,187`, and silent save errors (`HospitalProfile.jsx:49-63`).

#### Public & Auth Pages (`src/pages/public/*`, `src/pages/auth/*`)
- **Simulated Contact Form (`Contact.jsx:13-21`) & Broken Mobile Layout (`Contact.jsx:37`):** `setTimeout` mock toast with no database persistence, fabricated `inquiries@ehealth.org.bd` email (`PRODUCT.md:71`), and non-responsive 2-column inline grid crushing mobile viewports.
- **Missing Team Photo 404 (`AboutUs.jsx:11`):** `/Al-Imran-Emon.png` is missing from `public/`.
- **Register Gender State Desync (`Register.jsx:48, 426-438`):** Initial `gender: ''` paired with `<select>` whose first option is `<option value="male">` submits `''` whenever the user leaves `"Male"` selected.
- **Unused `validators.js`:** None of the functions in `src/lib/validators.js` are called anywhere; future DOBs are accepted.
- **`AuthCallback.jsx:57, 79`:** Undefined `var(--bg-base)` token, double logos with `AuthLayout`, and missing `#access_token` / `?error_description` handling.
- **Admin Redirect Loop (`permissions.js:104-114, 135` vs `App.jsx`) & Missing 404 Page (`App.jsx:155`).**

---

### 2.4 `P1` / `P2` — UI/UX, Design System, Accessibility, Performance & Code Quality

1. **Broken Brand Logo in Light Mode (`public/Ehealthlogo.png`):**
   - `608 KB` raster PNG has pure white (`#FFFFFF`) `"EH"` letters that vanish completely on light-mode `#FFFFFF` headers/sidebars/auth cards, plus tiny baked-in `"Connecting a Nation's Health"` text instead of a clean SVG mark + accessible DOM lockup `"Connecting Nation's Health"` (`PRODUCT.md:59`). `AppLoadingScreen.jsx:12,20` renders `"eHealthBD"` instead of `"E-Health"`, and `index.html:5` uses the 608 KB PNG instead of `public/favicon.svg`.
2. **Global CSS Cascade Collisions & Broken Styles:**
   - Eager imports load `src/pages/patient/Dashboard.css:68-99` and `src/pages/doctor/DoctorDashboard.css:2-35` globally, overriding `.stat-card` across all portals.
   - `PatientSearch.jsx:64-91` (`.patient-search*`) has **zero CSS rules** anywhere.
   - `QuickActionCard.jsx:8` sets `backgroundColor: `${color}1A``, producing invalid CSS `"var(--color-blue)1A"` so all quick-action icon tiles lose their tint.
   - `MedicationRows.jsx:76` forces a 4-column grid on 375px mobile screens; forms with `maxWidth: 840` hug the left sidebar instead of centering.
3. **Accessibility & WCAG Contrast Defects:**
   - `Drawer.jsx:31-62` keeps `<aside role="dialog" aria-modal="true">` mounted in the DOM when closed (`isOpen === false`) without `inert`/`visibility: hidden`, polluting the tab order and accessibility tree on 15 pages.
   - Pressing `Escape` inside `PdfViewerModal` when opened from `RecordDetailDrawer` closes **both** overlays simultaneously (`Drawer.jsx:16` + `PdfViewerModal.jsx:156`).
   - Zero focus traps in any modal/drawer; `AccessRequestModal` and `CreatePatientForm` lack `role="dialog"`, `aria-modal="true"`, and `Escape` handlers; most `<label>` elements lack `htmlFor`/`id`; password toggle buttons have `tabIndex={-1}` and no `aria-label`.
   - Touch targets `< 44×44px` on icon buttons, close buttons, copy button, PDF toolbar, and mobile nav toggles.
   - Contrast failures: `.btn-primary` `#FFFFFF` text on `#0D9488` is **3.74:1** (light) and **2.47:1** on `#14B8A6` (dark — needs dark ink `#042F2E` or `#0F172A` on bright teal in dark mode, and `#0F766E` fill in light mode for ≥ 4.5:1); base `--accent` used on wash fills instead of `--accent-text`.
4. **Bundle Size, Dead Assets & Code Hygiene:**
   - **Monolithic `810.34 KB` JS bundle (`199.94 KB` gzipped):** Zero `React.lazy()` route splitting; unused `recharts` dependency in `package.json`.
   - **Heavy assets:** `public/Sinthia.png` (`905 KB` for 88×88px avatar), `public/Ehealthlogo.png` (`608 KB`), plus `Poster_of_EHealth.png` (`3.10 MB`) and `Project_Report(EHealth).pdf` (`1.46 MB`) inside `ehealth/`.
   - **252 ESLint problems (245 errors, 7 warnings):** `eslint.config.js` lacks `.claude/**` ignore (89 errors) + 163 issues in `src/` (2 `no-undef`, 1 `no-dupe-keys` at `AboutUs.jsx:130`, 2 `react-hooks/immutability`, 20 `set-state-in-effect`, 6 `preserve-manual-memoization`, 7 `exhaustive-deps`, 3 `only-export-components`, 122 `no-unused-vars`).
   - **92–95% duplicated code** across `DiagnosticsPatients` / `HospitalPatients` and `DiagnosticsProfile` / `HospitalProfile`; dead files (`App.css`, `Auth.css`, `DocumentViewer.css`, `common/index.js`, `FAB.jsx`, unused UI primitives).
   - **Zero TypeScript, zero Error Boundaries, zero unit/E2E tests, and zero i18n (`en`/`bn`) string extraction.**

---

## 3. Phased Upgrade Execution Plan for the Next Agent

Execute the phases below **in order**. Each phase leaves the repository buildable and verifiable before moving to the next.

```mermaid
flowchart LR
  P1["Phase 1: Backend, RLS & Consent Hardening"] --> P2["Phase 2: Service Layer & Runtime Crash Fixes"]
  P2 --> P3["Phase 3: Complete Missing Clinical Workflows"]
  P3 --> P4["Phase 4: Edge Function & Safe AI Assistant"]
  P4 --> P5["Phase 5: Brand, Design System & Accessibility"]
  P5 --> P6["Phase 6: Bilingual i18n (EN/BN) & Performance"]
  P6 --> P7["Phase 7: TypeScript/Types, Tests & CI"]
```

---

### Phase 1 — Backend Schema, RLS, Consent & Seed Remediation (`P0`)

1. **Initialize Supabase CLI config (`d:\ehealthbd\ehealth\supabase\config.toml`):**
   - Configure project ports, auth redirect URLs (`/auth/callback`, `/reset-password`), and `[functions.gemini-ai] verify_jwt = true`.
2. **Create `supabase/migrations/009_security_and_clinical_integrity.sql`:**
   - **Schema fixes:**
     - `ALTER TABLE public.profiles ALTER COLUMN email DROP NOT NULL;` (fixes walk-in crash **P0-3**).
     - `ALTER TABLE public.organizations ALTER COLUMN is_verified SET DEFAULT false;`
     - Change `hospital_visits.hospital_id` and `diagnostic_reports.diagnostics_organization_id` FKs from `ON DELETE CASCADE` to `ON DELETE RESTRICT` so deleting an organization never wipes patient medical history.
     - Add `CHECK (discharge_date IS NULL OR discharge_date >= admission_date)` on `hospital_visits`.
     - Add `visit_id UUID REFERENCES public.hospital_visits(id) ON DELETE SET NULL` to `prescriptions` (enables discharge prescriptions linked to admissions).
     - Add `test_results JSONB NOT NULL DEFAULT '[]'::jsonb` to `diagnostic_reports` (enables structured lab parameters, units, reference ranges, and abnormal flags).
     - Add `target_patient_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL` to `audit_logs` and change `actor_user_id` FK to `ON DELETE SET NULL` (drop `NOT NULL`).
     - Create `public.contact_inquiries` table (`id`, `name`, `email`, `subject`, `message`, `created_at`) with `INSERT` policy for `anon, authenticated` and `SELECT` restricted to `admin`/`service_role` (replaces fake `Contact.jsx` `setTimeout`).
   - **Role & Identity Integrity (**SEC-1**, **SEC-2**):**
     - Replace `enforce_profile_role_integrity()` using `current_setting('request.jwt.claim.role', true)` / `auth.uid() IS NOT NULL` instead of `current_user`.
     - Add `enforce_patient_profile_integrity()` trigger preventing clients from mutating `patient_identifier`, `is_registered`, or `registered_at`.
     - Rewrite `handle_new_auth_user()` so public signups **always** get `role = 'patient'` (provider roles must be provisioned via admin RPC or seed/service_role), wrap casts safely without leaving orphan `auth.users`, and **remove** automatic unverified `ILIKE`/phone/email account linking at signup. Instead, provide an explicit `claim_walkin_patient_record(p_patient_identifier TEXT, p_phone TEXT, p_date_of_birth DATE)` `SECURITY DEFINER` RPC requiring exact match on all three fields + audit log entry.
     - Restore `profiles_insert_own` `WITH CHECK (auth_user_id = auth.uid() AND role = 'patient')`, and add `auth.uid() IS NOT NULL` to `profiles_select_provider_identities` (or migrate frontend directory reads to `doctor_directory` / `organization_directory` views).
   - **Consent & Clinical Write Model (**SEC-3**, **SEC-4**):**
     - Drop `create_provider_relationship(UUID, UUID)`.
     - Decide and enforce **one consistent, honest authorization rule** across SQL + UI copy:
       - **Recommended Clinical Model:** Require `status = 'active'` (patient-approved consent, OR walk-in patient created by that provider while `is_registered = FALSE`) to **read** historical timeline/records, and fix `request_provider_access` so:
         1. `p_org_id` is derived server-side via `get_my_organization_id()` (preventing cross-org spoofing).
         2. Re-requesting on a `'revoked'` or `'expired'` row `UPDATE`s `status = 'pending'`, `request_note = p_note`, `updated_at = now()` instead of `ON CONFLICT DO NOTHING`.
       - In `create_patient_identity` (walk-in creation), automatically insert an initial `active` relationship for the registering provider/org (since the walk-in patient is physically at the desk and has no portal login yet to click Approve), and record `WALKIN_CREATED` in `audit_logs`.
       - Replace `ensure_clinical_relationship` so it **never** upgrades `'pending'`/`'none'`/`'revoked'` to `'active'` behind a registered patient's back; require active authorization before writing clinical records to a registered patient.
     - Add `get_patient_minimal_identity(p_patient_id UUID)` `SECURITY DEFINER` RPC returning **only** `(id, full_name, patient_identifier, gender, is_registered)` to authenticated providers so detail pages can render the Consent Request gate without leaking PII (**P0-5**).
     - Escape `%`, `_`, `\` wildcards, enforce `length(trim(p_query)) >= 3`, `LIMIT 20`, and strip pre-consent `phone`/`email` from `search_patients_for_provider` and `lookup_patient_by_identifier`.
     - Drop `UPDATE` policies on `prescriptions`, `diagnostic_reports`, and `medical_records` (enforce true append-only immutability; add a narrow `discharge_hospital_visit(p_visit_id, p_discharge_date, p_diagnosis_summary, p_notes)` RPC for completing open hospital admissions!).
     - Gate author/org `SELECT` policies with `is_provider_authorized_for_patient(patient_id)` if revocation must cut off all read access, or clearly label `"Authored by you"` vs `"Full patient chart"` in UI.
     - Drop `audit_logs_insert_own`, add `audit_logs_select_patient` (`USING (target_patient_id = get_my_profile_id())`), and attach automatic `AFTER INSERT/UPDATE` audit triggers on `patient_provider_relationships`, `prescriptions`, `diagnostic_reports`, and `hospital_visits`.
3. **Fix `supabase/seed.sql` (**P0-6**):**
   - Replace `"Popular Diagnostics"` with `"Meridian Diagnostic Centre"` (and update `Login.jsx:225`).
   - Update `ON CONFLICT (auth_user_id) DO UPDATE` on `profiles` to set `role = EXCLUDED.role`, delete bogus trigger-created `patient_profiles` rows for non-patient demo accounts, update `patient_identifier` + `is_registered = TRUE` on `patient_profiles`, make clinical inserts idempotent via deterministic UUIDs + `ON CONFLICT (id) DO UPDATE`, and align demo passwords between `seed.sql` and `Login.jsx`.
4. **Update `README.md` and `PRODUCT.md`:** Document all migrations (`001`–`009`) and accurate table counts.

---

### Phase 2 — Service Layer, Auth Routing & Runtime Crash Fixes (`P0` / `P1`)

1. **Fix Runtime Crashes & ESLint Critical Errors:**
   - `PrescriptionForm.jsx:16` & `HospitalVisitForm.jsx:12`: Destructure `const [searchParams, setSearchParams] = useSearchParams();`.
   - `AboutUs.jsx:129-130`: Remove duplicate `minHeight: '100vh'` key (use CSS fallback class instead).
   - `ToastContext.jsx:10-25` & `RecordDetailDrawer.jsx:17-84`: Declare `removeToast` and `loadDetail` (`useCallback`) *before* referencing them, and clear toast timers on unmount.
   - Add `<ErrorBoundary>` around `<App />` in `src/main.jsx` and around `<Outlet />` in `MainLayout.jsx`.
2. **Fix Auth & Password Recovery Flows:**
   - Move `<Route path="/reset-password" element={<ResetPassword />} />` **out** of `<PublicOnlyRoute>` (`src/App.jsx:74-79`) into `<AuthLayout />` directly so recovery sessions are not redirected away (**P0-2**). Validate recovery session presence in `ResetPassword.jsx`, clear the redirect timer on unmount, and sign out or navigate cleanly after password update.
   - Restrict `Register.jsx:29-34` public self-registration to `PATIENT` (add an `"Institutional / Provider Onboarding"` info tab linking to `/contact` or an admin-approval request form so `Register.jsx` matches its security spec and `Contact.jsx:72`).
   - Fix `Register.jsx:48, 426` gender `<select>` by adding `<option value="">Select gender</option>`.
   - Wire `src/lib/validators.js` into `Register.jsx`, `ResetPassword.jsx`, `CreatePatientForm.jsx`, and all `Profile.jsx` forms (fixing `&&` → `||` in `validateFile` and removing `.svg`/`.gif`/`.bmp`).
   - Fix `AuthContext.jsx`:
     - Eliminate duplicate `fetchProfile()` race between `signIn()` and `onAuthStateChange('SIGNED_IN')` by deduplicating in-flight profile fetches per `userId`.
     - Also preload `organization` for `hospital` and `diagnostics` roles inside `fetchProfile()` (`AuthContext.jsx:29-44`) so components/services stop re-querying `organizations` on every mount!
     - On `TOKEN_REFRESHED`, keep existing `profile`/`role` state if a background refresh transiently fails instead of logging the user out mid-form.
     - Surface an explicit error state + `"Sign Out / Retry"` recovery UI if `user` exists but `profile` is missing, preventing silent `/login` bounce loops.
     - Memoize `AuthContext` `value` with `useMemo`.
   - Fix `Login.jsx:54-59` to check `canAccessRoute(userRole, destination)` before honoring `location.state.from`.
   - Guard `src/lib/supabase.js` so missing env vars render a friendly setup diagnostic screen instead of crashing module evaluation.
3. **Fix Data-Layer Normalization & Queries:**
   - Add a shared helper `normalizePatientProfile(row)` in `src/lib/utils.js` handling both object and array `patient_profiles` shapes, and apply it in `searchService.js`, `doctorService.js`, `HospitalPatientDetail.jsx`, and `DoctorPatientDetail.jsx` (**P0-4**).
   - Update `searchService.getPatientById(id)` to fall back to `supabase.rpc('get_patient_minimal_identity', { p_patient_id: id })` when full profile RLS blocks pre-consent reads, and preserve `is_registered` in `searchService.js:52-60` (**P0-5**).
   - Join `patient_profiles(patient_identifier)` in all doctor, diagnostics, and hospital record queries (`doctorService.js`, `diagnosticsService.js`, `hospitalService.js`, `DoctorPrescriptions.jsx`, `DoctorReports.jsx`) and display the real `patient_identifier` instead of `formatPatientId(patient_id)`.
   - Sanitize search strings before `.or()` in `patientService.js`, add null guards in `hospitalService.js`, strip non-column fields (`doctor_name`) before `.insert()`, check `{ error }` on every `.rpc()`, `medical_records` `.insert()`, and profile `.update()`, and write uploaded attachment metadata to `documents` via `storageService.createDocumentRecord` (with Storage rollback `remove()` if the clinical record insert fails, `crypto.randomUUID()` paths, and `300s` signed URLs).

---

### Phase 3 — Complete Missing Clinical & Portal Functionalities (`P1`)

1. **Patient Portal Upgrades:**
   - **Pending Consent Notification Banner & Sidebar Badge:** Fetch pending access request count in `MainLayout` (for `patient` role) to show a numeric badge on `"Healthcare Providers"` in `Sidebar.jsx` and a prominent action banner at the top of `PatientDashboard.jsx`.
   - **Revoke Confirmation Modal:** Require confirmation in `PatientProviders.jsx` before revoking a provider's access, explaining what access is terminated.
   - **Access Audit Log Tab:** Surface `audit_logs` (`target_patient_id = my_profile_id`) on `/patient/providers` (or `/patient/security`) so patients can see every access request, approval, revocation, and record addition with timestamps.
   - **Claim Walk-In Health ID Modal:** Allow existing patients on `PatientProfile.jsx` / `PatientDashboard.jsx` to claim walk-in records via `claim_walkin_patient_record(health_id, phone, dob)`.
   - **Printable Clinical Summary / Prescription View:** Add a clean `@media print` stylesheet + `"Print / Save PDF"` button inside `RecordDetailDrawer.jsx` for structured prescriptions and lab reports, and fix `PdfViewerModal.jsx` download (`blobUrl || signedUrl`), mobile zoom controls, and `fullscreenchange` listener.
2. **Doctor Portal Upgrades:**
   - Fix `DoctorDashboard.jsx:205, 271` (`organization_name` / `provider_name` and `summary`), replace unbounded `getAuthorizedPatients()` count with ` { count: 'exact', head: true }`, and fix `EmptyState` `action` prop in `DoctorPatients.jsx:261`.
   - Add search, date/category filters, error state (`<ErrorState>`), and pagination to `DoctorPrescriptions.jsx` and `DoctorReports.jsx`.
   - Highlight active drug allergies in an Alert Red pill inside the sticky `.patient-context-ribbon` on `DoctorPatientDetail.jsx` and on `PrescriptionForm.jsx` while prescribing!
3. **Diagnostics Portal Upgrades:**
   - Build **`LabParameterRows.jsx`** (analogous to `MedicationRows.jsx`) inside `DiagnosticReportForm.jsx` supporting structured rows: `Parameter Name`, `Observed Value`, `Unit`, `Reference Range`, and `Flag` (`Normal` / `High` / `Low` / `Critical`), stored in `diagnostic_reports.test_results` JSONB and rendered cleanly as a clinical table inside `RecordDetailDrawer.jsx`.
   - Fix `diagnosticsService.getDashboardStats()` to compute and return `thisMonth` so `"Uploaded This Month"` renders accurately (`DiagnosticsDashboard.jsx:89`).
   - Fix `DiagnosticReportForm.jsx:215` so `accessStatus === 'none'` renders `"No Active Consent"` (never `"✓ ACCESS GRANTED"`).
   - Canonicalize `/diagnostics/upload-report` → `<Navigate to="/diagnostics/reports/new" replace />` (preserving query string) in `src/App.jsx`.
4. **Hospital Portal Upgrades:**
   - **Inpatient Discharge & Encounter Update Flow:** Add a `"Discharge / Complete Visit"` drawer/modal on open encounters (`discharge_date === null`) in `HospitalVisits.jsx`, `HospitalDashboard.jsx`, and `HospitalPatientDetail.jsx`, calling `discharge_hospital_visit(...)` and enforcing `discharge_date >= admission_date`.
   - **Admission-Linked Discharge Prescriptions:** Add `"Issue Discharge Prescription"` action on hospital visits (`?patientId=...&visitId=...`), wait for `orgId` loading before enabling `HospitalNewPrescription.jsx`, pass `organization_name` (`org.name`), allow recording attending doctor name/selection, and fix `"Dr. Dr."` prefix formatting (`HospitalPrescriptions.jsx:138`), `v.doctor?.full_name` (`HospitalDashboard.jsx:225`), literal `patient''s` typos (`HospitalPatientDetail.jsx:145, 181`), and sticky patient header + tabs on `HospitalPatientDetail.jsx`.
5. **Global Search, Public Contact, 404 & Deduplication:**
   - Wire `Navbar.jsx` global search (`Ctrl+K` / `Enter`) to role-appropriate search: filters medical timeline for `patient`, and searches patients/records for `doctor`, `diagnostics`, and `hospital`.
   - Connect `Contact.jsx` form to `supabase.from('contact_inquiries').insert(...)` with real validation and error handling, fix its mobile responsive grid (`.grid-2`), and label academic/demo contact details honestly.
   - Add a proper `<NotFound />` 404 page in `src/App.jsx`, make `PublicNavbar.jsx` auth-aware (`"Go to Dashboard"` when signed in), and either remove dead `ROLES.ADMIN` routes from `permissions.js` or implement a minimal `/admin` provider-verification portal (`organizations.is_verified` & provider approvals).
   - Extract shared `<ProviderPatientsPage />` and `<OrganizationProfilePage />` components to eliminate the ~95% duplication between `Diagnostics*` and `Hospital*` pages, and add reusable `<Pagination />` across all paginated views.

---

### Phase 4 — Supabase Edge Function & Safe Clinical AI (`P0` / `P1`)

1. **Harden `supabase/functions/gemini-ai/index.ts`:**
   - Verify the caller's JWT using `createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { Authorization: authHeader } } })` and `await supabase.auth.getUser()` — reject invalid/missing sessions with `401`.
   - Restrict `Access-Control-Allow-Origin` via `ALLOWED_ORIGIN` env var, enforce `MAX_INPUT_CHARS = 2000`, upgrade retired `gemini-1.5-flash` to `gemini-2.5-flash`, move API key from URL query param to `x-goog-api-key` header, isolate system instructions in Gemini's `system_instruction` field with XML-delimited untrusted clinical input, check `if (!geminiRes.ok)` returning `502`, and never leak raw exception messages.
   - Support an optional `language: 'en' | 'bn'` parameter so patients can request plain-Bangla explanations of English prescriptions and lab reports (`PRODUCT.md:44, 85`).
2. **Fix `src/services/aiService.js` & `src/pages/patient/AiAssistant.jsx`:**
   - Replace substring `key.includes(k)` with strict word-boundary regex (`\b...\b`) so `"blood"`, `"sodium"`, `"thyroid"`, and `"abdominal"` never match `'od'`/`'bd'`.
   - **Delete** the fabricated clinical summary fallback (`aiService.js:89-93`). When the Edge Function is unconfigured (`503` / network error), display an honest `"AI Service Offline — Local Medical Glossary Only"` banner in `AiAssistant.jsx` instead of pretending to analyze pasted clinical text.
   - Add one-click `"Explain with AI"` shortcuts in `RecordDetailDrawer.jsx` (for patients) that pre-fill `AiAssistant` when the Edge Function is online.

---

### Phase 5 — Brand Assets, Design System & Accessibility Remediation (`P1` / `P2`)

1. **Fix Brand Logo & Assets:**
   - Replace `public/Ehealthlogo.png` (`608 KB` white-letter raster) with a crisp `<BrandLogo showLockup />` SVG component (< 4 KB) where `"EH"` uses `var(--text-primary)` (slate ink `#0F172A` in light mode, `#F8FAFC` in dark mode) and `"ealth"` uses `var(--accent)`, accompanied by real accessible DOM text `"Connecting Nation's Health"` (`PRODUCT.md:59`, `DESIGN.md:402`).
   - Switch `index.html:5` favicon to `/favicon.svg`, fix `AppLoadingScreen.jsx` `"eHealthBD"` → `"E-Health"`, remove duplicate mobile/desktop double-logo rendering inside `AuthLayout` child pages, add or replace missing `/Al-Imran-Emon.png` on `AboutUs.jsx:11`, compress `Sinthia.png` (`905 KB` → `< 35 KB` WebP) and `Mashuk.jpeg`, move `Poster_of_EHealth.png` (`3.1 MB`) & `Project_Report(EHealth).pdf` (`1.46 MB`) out of the app bundle root (or into `docs/academic-deliverables/`), and delete unused Vite template files (`src/assets/*`, `App.css`, `Auth.css`, `DocumentViewer.css`, `common/index.js`, `FAB.jsx`, root `d:\ehealthbd\package-lock.json`) + `npm uninstall recharts` (unless used for lab trend sparklines).
2. **Fix CSS Collisions & Unstyled Components:**
   - Scope or remove duplicate `.stat-card` rules in `src/pages/patient/Dashboard.css` and `src/pages/doctor/DoctorDashboard.css` so `src/index.css` remains single source of truth.
   - Author complete `.patient-search`, `.patient-search-results`, and `.patient-search-item` styles in `src/index.css` (surface elevation, hairline borders, keyboard/hover highlight).
   - Fix `QuickActionCard.jsx:8` to pass semantic wash tokens (`var(--color-blue-bg)`, `var(--color-purple-bg)`, `var(--accent-subtle)`) instead of `${color}1A`.
   - Make `MedicationRows.jsx:76` responsive (`2-col` at `≤1024px`, `1-col` at `≤640px`), center `maxWidth: 840` form containers (`margin: 0 auto`), make entire `.timeline-item` cards clickable in `MedicalTimeline.jsx` (`DESIGN.md:383`), replace emojis on `Landing.jsx` with Lucide square-tile icons, align hospital color tokens to Verified Teal, and migrate remaining raw `<button>` spinners to `<Button isLoading>`.
3. **Fix Accessibility & Contrast:**
   - Unmount `Drawer` after close transition (or apply `inert` + `visibility: hidden` when `!isOpen`), and stop event propagation on `Escape` in stacked modals (`PdfViewerModal` over `RecordDetailDrawer`).
   - Add a reusable `useFocusTrap(ref, isOpen, onClose)` hook to `Modal`, `Drawer`, `PdfViewerModal`, `AccessRequestModal`, `CreatePatientForm`, and mobile `Sidebar`/`PublicNavbar`, plus `role="dialog"` and `aria-modal="true"` on all modals.
   - Pair every `<label htmlFor>` with input `id` (via `useId()`), remove `tabIndex={-1}` and add `aria-label` on password visibility buttons, replace clickable `<div>` rows with `<button>` or keyboard handlers, and ensure `44×44px` minimum tap area across mobile/tablet (`≤1024px`) without bloating desktop compact buttons.
   - Fix WCAG AA contrast: use `#0F766E` background for `.btn-primary` in light mode (**5.47:1** with `#FFFFFF`) and `#042F2E` / `#0F172A` dark ink text on `#14B8A6` / `#2DD4BF` in dark mode (**> 8.5:1**), enforce `--accent-text` on all teal washes, darken light-mode warning text on wash to `#B45309` (**5.02:1**), and lighten dark-mode `--text-muted` to `#94A3B8` (**≥ 4.6:1**).

---

### Phase 6 — Bilingual Bangla + English (`i18n`) & Performance (`P2`)

1. **Bilingual `en` / `bn` Architecture (`PRODUCT.md:85`, `DESIGN.md:273`):**
   - Create `src/contexts/LanguageContext.jsx` + `src/locales/en.js` and `src/locales/bn.js` with `t(key, vars)` lookup and `<html lang={lang}>` synchronization.
   - Add a compact `EN | বাং` language toggle alongside `ThemeSwitcher` in `PublicNavbar`, `Navbar`, and `Sidebar`.
   - Adjust CSS when `html[lang="bn"]` is active: relax negative display tracking (`letter-spacing: 0`), bump line-height (`1.65` on body), and avoid `uppercase` / tight `nowrap` truncation on translated UI chrome. Keep clinical terms/medications authored in English intact while translating navigation, timelines, labels, and consent instructions with human-reviewed Bengali medical phrasing.
2. **Route-Level Code Splitting & Query Caching:**
   - Convert all 31 page imports in `src/App.jsx` to `React.lazy()` wrapped in `<Suspense fallback={<AppLoadingScreen />}>` per portal group, splitting `dist/assets/index-*.js` (`810 KB`) into `< 180 KB` initial entry + per-role chunks.
   - Adopt `@tanstack/react-query` (or `AbortController` + sequence-ID guarded hooks with stale-while-revalidate caching) to eliminate navigation skeleton flashes and out-of-order search race conditions.

---

### Phase 7 — Type Safety, Lint Zero, Testing & CI (`P2`)

1. **Zero-Error ESLint Baseline:**
   - Update `eslint.config.js` `globalIgnores(['dist', '.claude/**', '.codex/**', '.impeccable/**'])`.
   - Move `useAuth`, `useTheme`, and `useToast` hooks (or context objects) cleanly or configure `react-refresh/only-export-components` with `allowExportNames`, fix all 20 `set-state-in-effect` / 6 `preserve-manual-memoization` / 7 `exhaustive-deps` issues, and remove all 122 unused imports/variables until `npm run lint` exits with **0 errors and 0 warnings**.
2. **Database Types & Gradual TypeScript Migration:**
   - Generate `src/types/database.types.ts` via `npx supabase gen types typescript --local > src/types/database.types.ts`, add `tsconfig.json` (`allowJs: true`, `checkJs: true`), and type `supabaseClient<Database>` + `src/services/*.ts` first so column/RPC/prop mismatches fail at compile time.
3. **Automated Test Suite (`Vitest` + `@testing-library/react` + `Playwright`):**
   - **Unit tests:** `validators`, `normalizePatientProfile` (1:1 object vs array), `aiService` word-boundary glossary lookup (`"blood"` must NOT match `"od"`), `permissions` (`canAccessRoute`, `getDefaultRoute`).
   - **Database/RLS integration tests (or pgTAP):** Verify patient cannot self-register as `doctor`, provider cannot read patient records before approval, `%` wildcard cannot hijack walk-in patients, re-requesting after `'revoked'` transitions to `'pending'`, and walk-in creation without email succeeds.
   - **Playwright E2E smoke tests:** Public pages + preserved custom footer check, patient signup & login, password recovery route (`/reset-password`), walk-in patient creation → consent request → patient approval → e-prescription & structured lab report upload → timeline & PDF preview → inpatient admission & discharge.
4. **GitHub Actions CI (`.github/workflows/ci.yml`):** Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` on every push/PR.

---

## 4. Verification Checklist Before Marking Upgrade Complete

- [ ] `npm run lint` inside `d:\ehealthbd\ehealth` exits with **0 errors, 0 warnings**.
- [ ] `npm run build` produces route-split chunks with **no chunk > 500 kB** warning.
- [ ] Clicking **"Change"** on a selected patient in `PrescriptionForm` and `HospitalVisitForm` clears selection cleanly with zero console errors.
- [ ] Opening `/reset-password` from a recovery token stays on the Reset Password form instead of redirecting to the dashboard.
- [ ] Prescribing doctors and hospitals see recorded **Known Allergies**, **Blood Group**, **Emergency Contact**, and real **`P-XXXXXXXX` Health ID** on all patient views and tables.
- [ ] Creating a walk-in patient **without an email** succeeds and opens the patient detail view without `"Patient Not Found"`.
- [ ] Attempting `signUp` with `{ role: 'doctor' }` or `{ health_id: '%' }` results in a standard `'patient'` account with zero hijacked walk-in records.
- [ ] `gemini-ai` Edge Function rejects unauthenticated/forged tokens with `401`, uses `gemini-2.5-flash`, and `aiService.js` never matches `"blood"`/`"sodium"`/`"abdominal"` to `"OD"`/`"BD"` or fabricates clinical summaries when offline.
- [ ] Light and dark themes both pass WCAG AA contrast (`≥ 4.5:1`) on primary buttons, badges, washes, and brand logo (`"EH"` clearly visible in light mode).
- [ ] `PublicFooter.jsx` still displays **only** `Made with ♥ by [avatar] imranonweb` linking to `https://github.com/imranonweb/`.
