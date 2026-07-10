-- ============================================================================
-- Paediatric Nephrology Registry — Supabase schema
-- ============================================================================
-- Design notes:
-- 1. `patients` holds identifiers (PII). RLS restricts direct access; a
--    de-identified view (`patients_deidentified`) is used for non-admin roles.
-- 2. One `patients` row can have many `admissions` (a patient may be admitted
--    more than once). Almost everything else hangs off `admission_id`.
-- 3. Repeating clinical observations (BP over time, urine output, and the
--    enormous lab panel) use LONG/NORMALIZED tables instead of one column
--    per timepoint. This avoids schema changes every time a new lab
--    parameter or an extra follow-up date is needed, and keeps date+value
--    bound together (the paper form's wide BP/lab tables lost this link).
-- 4. Reference tables (`lab_parameters`, `code_lists`) store the coded
--    vocab from the paper form, so the UI can render dropdowns/labels
--    without hardcoding strings in the frontend.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Staff / roles
-- ---------------------------------------------------------------------------
create type staff_role as enum ('admin', 'data_entry');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role staff_role not null default 'data_entry',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 1. Patients (identifiers / PII live here)
-- ---------------------------------------------------------------------------
create table patients (
  id uuid primary key default gen_random_uuid(),
  hosp_no text unique not null,
  study_id text unique,                       -- optional secondary ID
  first_name text,
  surname text,
  date_of_birth date,
  gender smallint check (gender in (1, 2)),    -- 1=male, 2=female
  father_name text,
  mother_name text,
  street_address text,
  city_town text,
  phone_no text,
  religion smallint check (religion in (1, 2, 3)), -- 1=Christianity 2=Islam 3=Other
  tribe smallint check (tribe in (1, 2, 3, 4, 9)),  -- 1=Hausa 2=Igbo 3=Yoruba 4=Other 9=Not known
  tribe_other text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- De-identified view: safe for anyone who only needs clinical context,
-- never exposes name / address / phone / parents' names.
create view patients_deidentified as
  select id, hosp_no, study_id, date_of_birth, gender, tribe, tribe_other,
         religion, created_at
  from patients;

-- ---------------------------------------------------------------------------
-- 2. Admissions ("This Admission" + birth hx + family/social hx)
-- ---------------------------------------------------------------------------
create table admissions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  admission_date date not null,
  ward text,
  ward_other text,

  -- Pregnancy / birth / neonatal history
  birth_weight_kg numeric(4,2),
  apgar_1min integer,     -- -9999 sentinel kept for legacy import; UI should just leave null
  apgar_5min integer,
  delayed_cry smallint check (delayed_cry in (1, 2, 9)),
  neonatal_seizures smallint check (neonatal_seizures in (1, 2, 9)),

  -- Family & social history
  father_age integer,
  father_occupation_code smallint check (father_occupation_code between 1 and 5 or father_occupation_code = 9),
  father_occupation_other text,
  father_education_code smallint check (father_education_code between 1 and 5 or father_education_code = 9),
  father_education_other text,
  mother_age integer,
  mother_occupation_code smallint check (mother_occupation_code between 1 and 5 or mother_occupation_code = 9),
  mother_occupation_other text,
  mother_education_code smallint check (mother_education_code between 1 and 5 or mother_education_code = 9),
  mother_education_other text,
  family_hx_similar_illness smallint check (family_hx_similar_illness in (1, 2, 9)),
  lives_with text,

  -- Outcome
  outcome smallint check (outcome in (1, 2)), -- 1=discharge, 2=death
  outcome_date date,

  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on admissions (patient_id);

-- ---------------------------------------------------------------------------
-- 3. Complaints & Past medical history (long format: one row per symptom)
-- ---------------------------------------------------------------------------
-- code convention used throughout this schema unless noted otherwise:
--   0 = no, 1 = yes, 9 = unknown/not known
create table complaints (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references admissions(id) on delete cascade,
  symptom text not null,          -- e.g. 'Oedema', '"coca cola" urine', 'Fever'...
  code smallint check (code in (0, 1, 9)),
  duration_value numeric,
  duration_unit text check (duration_unit in ('hours','days','weeks','months','years'))
);

create table past_history (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references admissions(id) on delete cascade,
  item text not null,             -- 'Similar illness', 'Oedema', 'Hospital admission'...
  code smallint check (code in (0, 1, 9))
);

-- ---------------------------------------------------------------------------
-- 4. Examination (one row per admission — exam happens once on assessment)
-- ---------------------------------------------------------------------------
create table examination (
  admission_id uuid primary key references admissions(id) on delete cascade,

  -- General
  weight_kg numeric(5,2),
  height_cm numeric(5,2),
  bsa numeric(4,2),
  temperature_c numeric(4,2),
  oedema smallint check (oedema in (0,1,9)),
  periorbital_oedema smallint check (periorbital_oedema in (0,1,9)),
  pedal_oedema smallint check (pedal_oedema in (0,1,9)),
  scrotal_oedema smallint check (scrotal_oedema in (0,1,9)),
  sacral_oedema smallint check (sacral_oedema in (0,1,9)),
  pallor smallint check (pallor in (0,1,9)),
  jaundice smallint check (jaundice in (0,1,9)),

  -- CVS
  systolic_bp integer,
  diastolic_bp integer,
  heart_rate integer,
  pulse_volume smallint check (pulse_volume in (1,2,3,9)), -- 1=small 2=moderate 3=full 9=unknown
  heart_sounds smallint check (heart_sounds in (1,2,9)),    -- 1=normal 2=abnormal
  heart_sounds_description text,

  -- Respiratory
  respiratory_rate integer,
  breathlessness smallint check (breathlessness in (0,1,9)),
  breath_sounds smallint check (breath_sounds in (1,2,9)),
  breath_sounds_description text,

  -- Abdomen
  abdomen_inspection smallint check (abdomen_inspection in (1,2,3,9)), -- 1=distended 2=full 3=scaphoid
  abdominal_girth_cm numeric(5,2),
  hepatomegaly smallint check (hepatomegaly in (0,1,9)),
  hepatomegaly_size_cm numeric(4,1),
  splenomegaly smallint check (splenomegaly in (0,1,9)),
  splenomegaly_size_cm numeric(4,1),
  palpable_right_kidney smallint check (palpable_right_kidney in (0,1,9)),
  palpable_left_kidney smallint check (palpable_left_kidney in (0,1,9)),
  palpable_bladder smallint check (palpable_bladder in (0,1,9)),
  palpable_bladder_dimension_cm numeric(4,1),
  ascites smallint check (ascites in (0,1,9)),
  other_abdominal_masses smallint check (other_abdominal_masses in (0,1,9)),
  other_abdominal_masses_description text,

  -- CNS
  altered_sensorium smallint check (altered_sensorium in (0,1,9)),
  gcs_verbal integer,
  gcs_motor integer,
  gcs_eye integer,
  gcs_total integer generated always as (coalesce(gcs_verbal,0) + coalesce(gcs_motor,0) + coalesce(gcs_eye,0)) stored,
  pupils smallint check (pupils in (1,2,9)),          -- 1=equal 2=unequal
  pupillary_reflex smallint check (pupillary_reflex in (1,2,9)), -- 1=normal 2=abnormal
  pupillary_reflex_description text,
  fundoscopy_findings text,

  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. Diagnosis (one row per admission)
-- ---------------------------------------------------------------------------
create table diagnosis (
  admission_id uuid primary key references admissions(id) on delete cascade,
  nephrotic_syndrome smallint check (nephrotic_syndrome in (0,1,9)),
  ns_type smallint check (ns_type between 1 and 7), -- 1=MCNS 2=MPGN 3=FSGS 4=MN 5=DPGN 6=Others 7=Not known
  ns_type_other text,
  cause_of_ns text,

  renal_failure smallint check (renal_failure in (0,1,9)),
  acute_renal_failure smallint check (acute_renal_failure in (0,1,9)),
  cause_of_arf text,
  chronic_renal_failure smallint check (chronic_renal_failure in (0,1,9)),
  cause_of_crf text,

  acute_glomerulonephritis smallint check (acute_glomerulonephritis in (0,1,9)),
  cause_of_agn text,

  obstructive_uropathy smallint check (obstructive_uropathy in (0,1,9)),
  obstructive_uropathy_type smallint check (obstructive_uropathy_type in (1,2,3,4)), -- 1=PUV 2=PUJ 3=UVJ 4=Other
  obstructive_uropathy_type_other text,

  cystic_kidney_disease smallint check (cystic_kidney_disease in (0,1,9)),
  cystic_kidney_disease_type smallint check (cystic_kidney_disease_type in (1,2,3,4)), -- 1=ADPKD 2=ARPKD 3=Multicystic 4=Other
  cystic_kidney_disease_type_other text,

  congenital_renal_malformation smallint check (congenital_renal_malformation in (0,1,9)),
  congenital_renal_malformation_type text,

  urinary_tract_infection smallint check (urinary_tract_infection in (0,1,9)),
  full_diagnosis text,

  renal_biopsy_result smallint check (renal_biopsy_result in (1,2,3,4,5,6,7,8)),
  -- 1=MCNS 2=MPGN 3=FSGS 4=MN 5=DPGN 6=Other 7=Not known 8=Not done
  renal_biopsy_result_other text,

  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. Repeated measurements over time: BP & urine output
-- ---------------------------------------------------------------------------
create table bp_readings (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references admissions(id) on delete cascade,
  reading_date date not null,
  label text,               -- 'Initial' | 'Outcome' | null for interim readings
  systolic_bp integer,
  diastolic_bp integer
);

create table urine_output_readings (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references admissions(id) on delete cascade,
  reading_date date not null,
  output_ml numeric
);

-- ---------------------------------------------------------------------------
-- 7. Laboratory investigations — long format
-- ---------------------------------------------------------------------------
-- Reference table describing every lab parameter on the paper form, grouped
-- by panel, with its unit and (where relevant) its code list. The UI reads
-- this table to render the investigations entry screen and to group results
-- under the right heading, instead of one DB column per lab value.
create table lab_parameters (
  code text primary key,             -- e.g. 'serum_na', 'urinalysis_glucose'
  panel text not null,               -- e.g. 'Electrolytes & Urea', 'Urinalysis'
  label text not null,               -- display label, e.g. 'Serum Na'
  unit text,
  value_type text not null check (value_type in ('numeric','text','code')),
  code_list text                     -- references code_lists.list_name, if value_type = 'code'
);

create table code_lists (
  list_name text not null,
  code smallint not null,
  label text not null,
  primary key (list_name, code)
);

create table lab_results (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references admissions(id) on delete cascade,
  parameter_code text not null references lab_parameters(code),
  timepoint text not null default 'initial' check (timepoint in ('initial','outcome','other')),
  result_date date,
  value_numeric numeric,
  value_text text,
  entered_by uuid references profiles(id),
  entered_at timestamptz not null default now(),
  unique (admission_id, parameter_code, timepoint, result_date)
);

create index on lab_results (admission_id);

-- ---------------------------------------------------------------------------
-- 8. Imaging / histology / echo (free-text findings, one row per study)
-- ---------------------------------------------------------------------------
create table imaging_studies (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references admissions(id) on delete cascade,
  study_type text not null, -- 'Abdominal USS','IVU','MCUG','Renal biopsy','Other biopsy','CXR','ECG'
  study_date date,
  findings text
);

create table echo_results (
  admission_id uuid primary key references admissions(id) on delete cascade,
  echo_date date,
  ao_pa_ratio numeric,
  la_ao_ratio numeric,
  edd numeric,
  esd numeric,
  ivs numeric,
  lvpw numeric,
  fs numeric,
  ef numeric,
  echo_diagnosis text
);

-- ---------------------------------------------------------------------------
-- 9. Treatment
-- ---------------------------------------------------------------------------
create table treatment_items (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references admissions(id) on delete cascade,
  category text not null, -- 'diuretic','proteinuria_drug','supportive_drug','renal_failure_mgmt'
  item_name text not null, -- 'HCT','i.v Frusemide','Enalapril','Antibiotics',...
  code smallint check (code in (0,1,9)),
  detail text              -- free-text specify field where relevant
);

create table proteinuria_management (
  admission_id uuid primary key references admissions(id) on delete cascade,
  total_daily_pred_dose_mg numeric,
  pred_administration smallint check (pred_administration in (1,2,3,4)), -- 1=once 2=twice 3=thrice 4=NA
  pred_start_date date,
  pred_outcome smallint check (pred_outcome in (1,2,3)), -- 1=remission 2=resistance 3=NA
  remission_date date,
  last_daily_pred_date date
);

create table cytotoxic_drugs (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references admissions(id) on delete cascade,
  drug text not null check (drug in ('iv_cyclophosphamide','po_cyclophosphamide','po_chlorambucil')),
  dose text,
  duration text
);

create table renal_failure_management (
  admission_id uuid primary key references admissions(id) on delete cascade,
  conservative smallint check (conservative in (1,2,3)),
  haemodialysis smallint check (haemodialysis in (1,2,3)),
  peritoneal_dialysis smallint check (peritoneal_dialysis in (1,2,3)),
  hd_and_pd smallint check (hd_and_pd in (1,2,3)),
  other_specify text
);

create table peritoneal_dialysis_detail (
  admission_id uuid primary key references admissions(id) on delete cascade,
  date_commenced date,
  date_discontinued date,
  no_of_cycles integer,
  peritonitis smallint check (peritonitis in (1,2,9))
);

create table haemodialysis_detail (
  admission_id uuid primary key references admissions(id) on delete cascade,
  date_commenced date,
  date_last_session date,
  no_of_sessions integer
);

create table surgical_management (
  admission_id uuid primary key references admissions(id) on delete cascade,
  surgery_done smallint check (surgery_done in (1,2,9)),
  nature_of_surgery text,
  renal_function_after_surgery smallint check (renal_function_after_surgery in (1,2,9))
);

-- ---------------------------------------------------------------------------
-- 10. Reference data seed — code lists used across the app
-- ---------------------------------------------------------------------------
insert into code_lists (list_name, code, label) values
  ('yes_no_unknown', 0, 'No'), ('yes_no_unknown', 1, 'Yes'), ('yes_no_unknown', 9, 'Unknown'),
  ('gender', 1, 'Male'), ('gender', 2, 'Female'),
  ('religion', 1, 'Christianity'), ('religion', 2, 'Islam'), ('religion', 3, 'Other'),
  ('tribe', 1, 'Hausa'), ('tribe', 2, 'Igbo'), ('tribe', 3, 'Yoruba'), ('tribe', 4, 'Other'), ('tribe', 9, 'Not known'),
  ('social_class', 1, 'Senior public servants / professionals / managers / large-scale traders / businessmen / contractors'),
  ('social_class', 2, 'Intermediate grade public servants / senior school teachers'),
  ('social_class', 3, 'Junior school teachers / drivers / artisans'),
  ('social_class', 4, 'Petty traders / labourers / messengers / similar grades'),
  ('social_class', 5, 'Unemployed / full-time housewife / students / subsistence farmers'),
  ('social_class', 9, 'Not known'),
  ('education', 1, 'University graduate / postgraduate'),
  ('education', 2, 'Secondary school certificate + teaching/professional training'),
  ('education', 3, 'Secondary school certificate holder'),
  ('education', 4, 'Primary school certificate holder'),
  ('education', 5, '< primary six education / no formal education'),
  ('education', 9, 'Not known'),
  ('ns_type', 1, 'MCNS'), ('ns_type', 2, 'MPGN'), ('ns_type', 3, 'FSGS'), ('ns_type', 4, 'MN'),
  ('ns_type', 5, 'DPGN'), ('ns_type', 6, 'Other'), ('ns_type', 7, 'Not known'),
  ('urinalysis_semiquant', 0, 'Negative'), ('urinalysis_semiquant', 1, 'Trace'), ('urinalysis_semiquant', 2, '+'),
  ('urinalysis_semiquant', 3, '++'), ('urinalysis_semiquant', 4, '+++'), ('urinalysis_semiquant', 5, '++++'),
  ('culture_organism', 1, 'Sterile/no growth'), ('culture_organism', 2, 'E. coli'), ('culture_organism', 3, 'Klebsiella'),
  ('culture_organism', 4, 'S. aureus'), ('culture_organism', 5, 'Proteus'), ('culture_organism', 6, 'Pseudomonas'),
  ('culture_organism', 7, 'S. pneumoniae'), ('culture_organism', 8, 'Group A beta-haemolytic Streptococcus'),
  ('culture_organism', 9, 'H. influenzae'), ('culture_organism', 10, 'Candida'),
  ('culture_organism', 11, 'Coagulase negative Staph (CONS)'), ('culture_organism', 12, 'N. meningitidis'),
  ('culture_organism', 13, 'Normal flora'), ('culture_organism', 14, 'Other'), ('culture_organism', 15, 'Not done/not available')
on conflict do nothing;

insert into lab_parameters (code, panel, label, unit, value_type, code_list) values
  ('serum_na','Electrolytes & Urea','Serum Na','mmol/L','numeric', null),
  ('serum_k','Electrolytes & Urea','Serum K','mmol/L','numeric', null),
  ('serum_hco3','Electrolytes & Urea','Serum HCO3','mmol/L','numeric', null),
  ('serum_cl','Electrolytes & Urea','Serum Cl','mmol/L','numeric', null),
  ('serum_urea','Electrolytes & Urea','Serum urea','mmol/L','numeric', null),
  ('serum_cr','Serum Creatinine','Serum Cr','umol/L','numeric', null),
  ('serum_ca','Serum Ca/PO4/Uric acid','Serum Ca','mmol/L','numeric', null),
  ('serum_po4','Serum Ca/PO4/Uric acid','Serum PO4','mmol/L','numeric', null),
  ('serum_uric_acid','Serum Ca/PO4/Uric acid','Serum uric acid','umol/L','numeric', null),
  ('pcv','FBC','PCV','%','numeric', null),
  ('wcc','FBC','White cell count','/mm3','numeric', null),
  ('neutrophil','FBC','Neutrophil','%','numeric', null),
  ('lymphocyte','FBC','Lymphocyte','%','numeric', null),
  ('monocyte','FBC','Monocyte','%','numeric', null),
  ('eosinophil','FBC','Eosinophil','%','numeric', null),
  ('basophil','FBC','Basophil','%','numeric', null),
  ('platelet_count','FBC','Platelet count','/mm3','numeric', null),
  ('peripheral_film','FBC','Peripheral film','','text', null),
  ('serum_protein_total','Serum Protein & Albumin','Serum protein (total)','g/L','numeric', null),
  ('serum_albumin','Serum Protein & Albumin','Serum albumin','g/L','numeric', null),
  ('urinalysis_glucose','Urinalysis','Glucose','','code','urinalysis_semiquant'),
  ('urinalysis_bilirubin','Urinalysis','Bilirubin','','code','urinalysis_semiquant'),
  ('urinalysis_ketones','Urinalysis','Ketones','','code','urinalysis_semiquant'),
  ('urinalysis_sg','Urinalysis','Specific gravity','0.xxxx','numeric', null),
  ('urinalysis_blood','Urinalysis','Blood','','code','urinalysis_semiquant'),
  ('urinalysis_ph','Urinalysis','pH','0.xxxx','numeric', null),
  ('urinalysis_protein','Urinalysis','Protein','','code','urinalysis_semiquant'),
  ('urinalysis_urobilinogen','Urinalysis','Urobilinogen','mg/dL','numeric', null),
  ('urinalysis_nitrite','Urinalysis','Nitrite','','code','urinalysis_semiquant'),
  ('urinalysis_leukocyte','Urinalysis','Leukocyte','','code','urinalysis_semiquant'),
  ('urine_mcs_appearance','Urine Microscopy','Appearance','','text', null),
  ('urine_mcs_wbc','Urine Microscopy','WBC/HPF','/HPF','numeric', null),
  ('urine_mcs_rbc','Urine Microscopy','RBC/HPF','/HPF','numeric', null),
  ('urine_mcs_casts','Urine Microscopy','Casts','','text', null),
  ('urine_mcs_crystals','Urine Microscopy','Crystals','','text', null),
  ('urine_protein_24h','24hr Urine','24-hour urinary protein','g','numeric', null),
  ('urine_cr_clearance','24hr Urine','24-hour Cr clearance (GFR)','mL/min','numeric', null),
  ('urine_cr_clearance_bsa','24hr Urine','24-hour Cr clearance (GFR), BSA-corrected','mL/min/1.73m2','numeric', null),
  ('cholesterol','Fasting Lipid Profile','Serum cholesterol','mmol/L','numeric', null),
  ('triglycerides','Fasting Lipid Profile','Serum triglycerides','mmol/L','numeric', null),
  ('hdl','Fasting Lipid Profile','HDL','mmol/L','numeric', null),
  ('ldl','Fasting Lipid Profile','LDL','mmol/L','numeric', null),
  ('hbsag','Hepatitis Screening','HBsAg','','text', null),
  ('anti_hcv','Hepatitis Screening','Anti-HCV','','text', null),
  ('hb_genotype','Haematology','Haemoglobin genotype','','text', null),
  ('g6pd','Haematology','G6PD screening','','text', null),
  ('dct','Haematology','Direct Coombs test','','text', null),
  ('hiv_screen','Haematology','HIV screening','','text', null),
  ('abo_group','Haematology','ABO blood group','','text', null),
  ('rhesus_group','Haematology','Rhesus blood group','','text', null),
  ('pt_test','Coagulation','PT test','sec','numeric', null),
  ('pt_control','Coagulation','PT control','sec','numeric', null),
  ('inr','Coagulation','INR','','numeric', null),
  ('pttk_test','Coagulation','PTTK (test)','sec','numeric', null),
  ('pttk_control','Coagulation','PTTK (control)','sec','numeric', null),
  ('asot','Immunology','ASOT','IU/mL','numeric', null),
  ('serum_c3','Immunology','Serum C3','g/L','numeric', null),
  ('serum_c4','Immunology','Serum C4','g/L','numeric', null),
  ('serum_bilirubin_total','Liver Function','Serum bilirubin (total)','umol/L','numeric', null),
  ('serum_bilirubin_conj','Liver Function','Serum bilirubin (conjugated)','umol/L','numeric', null),
  ('alt','Liver Function','ALT','U/L','numeric', null),
  ('alk_phos','Liver Function','Alkaline phosphatase','U/L','numeric', null)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 11. Row-Level Security
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table patients enable row level security;
alter table admissions enable row level security;
alter table complaints enable row level security;
alter table past_history enable row level security;
alter table examination enable row level security;
alter table diagnosis enable row level security;
alter table bp_readings enable row level security;
alter table urine_output_readings enable row level security;
alter table lab_results enable row level security;
alter table imaging_studies enable row level security;
alter table echo_results enable row level security;
alter table treatment_items enable row level security;
alter table proteinuria_management enable row level security;
alter table cytotoxic_drugs enable row level security;
alter table renal_failure_management enable row level security;
alter table peritoneal_dialysis_detail enable row level security;
alter table haemodialysis_detail enable row level security;
alter table surgical_management enable row level security;

-- Any authenticated staff member (admin or data_entry) can read/write clinical
-- tables. Adjust this if you need finer-grained per-ward or per-role splits.
create policy "staff can read own profile" on profiles
  for select using (auth.uid() = id);

create policy "staff full access to patients" on patients
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to admissions" on admissions
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to complaints" on complaints
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to past_history" on past_history
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to examination" on examination
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to diagnosis" on diagnosis
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to bp_readings" on bp_readings
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to urine_output_readings" on urine_output_readings
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to lab_results" on lab_results
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to imaging_studies" on imaging_studies
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to echo_results" on echo_results
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to treatment_items" on treatment_items
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to proteinuria_management" on proteinuria_management
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to cytotoxic_drugs" on cytotoxic_drugs
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to renal_failure_management" on renal_failure_management
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to peritoneal_dialysis_detail" on peritoneal_dialysis_detail
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to haemodialysis_detail" on haemodialysis_detail
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "staff full access to surgical_management" on surgical_management
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- Auto-create a profile row when a new auth user signs up (default role:
-- data_entry — promote to admin manually in Supabase Studio or via SQL).
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'data_entry');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
