# Paediatric Nephrology Registry — staff data entry app

A Next.js + Supabase app for hospital staff to enter data from the "Patients
With Nephrotic Syndrome and Other Renal Disorders" case report form, replacing
the paper questionnaire with structured, validated entry that collates into
one database.

## How it's built

- **Supabase** (Postgres + Auth) — patients, admissions, and the huge lab
  panel are normalized so the schema doesn't need to change every time a new
  lab test or follow-up date is added. See `supabase/schema.sql` for the
  full design rationale in comments.
- **Config-driven forms** — `lib/formSchema.ts` encodes every field from the
  paper form (label, type, options, conditional visibility) as data.
  `components/DynamicForm.tsx` renders whatever section you pass it. To add
  a field: add one line to `formSchema.ts` (and the matching column to
  `schema.sql`) — no new UI code needed.
- **Per-user logins with roles** — Supabase Auth handles sign-in;
  `profiles.role` distinguishes `admin` from `data_entry`. Row-Level Security
  policies are pre-wired in `schema.sql`; tighten them further if you need
  per-ward or per-role restrictions later.
- **PII isolation** — identifying fields (name, address, phone, parents'
  names) live only in the `patients` table. A `patients_deidentified` view
  is provided for any reporting/analysis work that shouldn't touch PII.

## First-time setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is fine to start).
2. In the Supabase SQL Editor, run the contents of `supabase/schema.sql`.
3. In **Authentication → Providers**, make sure Email is enabled.
4. Create staff accounts: **Authentication → Users → Add user** (set a
   password directly — there's no public sign-up form in this app on
   purpose). Each new user automatically gets a `profiles` row with
   `role = data_entry`. To make someone an admin:
   ```sql
   update profiles set role = 'admin' where id = '<their-user-id>';
   ```
5. Copy `.env.local.example` to `.env.local` and fill in your project's URL
   and anon key (**Project Settings → API**).
6. Install dependencies and run locally:
   ```bash
   npm install
   npm run dev
   ```
7. Deploy to Vercel as usual (`vercel` CLI or the dashboard) and add the same
   two environment variables there.

## What's built vs. what's a starting pattern

Fully wired end-to-end:
- Login / logout, protected `/dashboard` routes
- Patient list, new-admission multi-step wizard (Demographics → This
  Admission → Complaints → Past History → Birth History → Family/Social →
  Examination → Diagnosis)
- Investigations entry screen, driven entirely by the `lab_parameters`
  reference table (add a row there to add a new lab test — no code change)

Scaffolded with the schema in place, following the same patterns above, ready
to extend with a form screen the same way `InvestigationsForm.tsx` was built:
- Treatment (diuretics, proteinuria management, cytotoxic drugs, renal
  failure management, dialysis, surgical management, supportive care)
- BP-over-time / urine-output-over-time repeating entry
- Imaging/histology/echo findings
- Outcome (the `outcome` fields already exist on `admissions` — add to the
  wizard or a dedicated "close admission" screen)

Happy to build out any of these next — say which one and I'll wire it up the
same way.

## A few things to decide with your data governance / ethics contact

- Who should have `admin` vs `data_entry` role, and whether that split needs
  further splitting (e.g., read-only analyst accounts)
- Whether patient-identifying fields need additional restriction beyond RLS
  (e.g., a separate Supabase schema with its own policies)
- Backup/retention policy for the Supabase project
- NDPR compliance sign-off for storing patient identifiers
