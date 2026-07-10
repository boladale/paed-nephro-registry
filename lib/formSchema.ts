import { SectionDef, YES_NO_UNKNOWN, YES_NO_NA } from "./formTypes";

// ============================================================================
// This file is the single source of truth for the questionnaire. Each
// SectionDef maps 1:1 onto a Supabase table (see supabase/schema.sql). To add
// a field: add one line here — the dynamic form renderer and the Supabase
// write logic both read from this list, so no other file needs to change.
// ============================================================================

export const demographicsSection: SectionDef = {
  key: "patients",
  title: "Demography",
  fields: [
    { name: "hosp_no", label: "Hospital No.", type: "text" },
    { name: "study_id", label: "ID No. (optional)", type: "text" },
    { name: "first_name", label: "First name", type: "text" },
    { name: "surname", label: "Surname", type: "text" },
    { name: "date_of_birth", label: "Date of birth", type: "date" },
    {
      name: "gender", label: "Gender", type: "radio",
      options: [{ value: "1", label: "Male" }, { value: "2", label: "Female" }]
    },
    { name: "father_name", label: "Father's name", type: "text" },
    { name: "mother_name", label: "Mother's name", type: "text" },
    { name: "street_address", label: "Street address", type: "textarea" },
    { name: "city_town", label: "City/town", type: "text" },
    { name: "phone_no", label: "Phone no.", type: "text" },
    {
      name: "religion", label: "Religion", type: "radio",
      options: [
        { value: "1", label: "Christianity" },
        { value: "2", label: "Islam" },
        { value: "3", label: "Other" }
      ]
    },
    {
      name: "tribe", label: "Tribe", type: "select",
      options: [
        { value: "1", label: "Hausa" }, { value: "2", label: "Igbo" },
        { value: "3", label: "Yoruba" }, { value: "4", label: "Other" },
        { value: "9", label: "Not known" }
      ]
    },
    {
      name: "tribe_other", label: "Other tribe, specify", type: "text",
      showIf: (v) => v.tribe === "4"
    }
  ]
};

export const admissionSection: SectionDef = {
  key: "admissions",
  title: "This Admission",
  fields: [
    { name: "admission_date", label: "Admission date", type: "date" },
    {
      name: "ward", label: "Ward", type: "select",
      options: ["SE2", "OTCHEW", "SW2", "NW2", "C12ND", "SCBU", "ICU", "Other"]
        .map((w) => ({ value: w, label: w }))
    },
    { name: "ward_other", label: "Other ward, specify", type: "text", showIf: (v) => v.ward === "Other" }
  ]
};

export const complaintsSection: SectionDef = {
  key: "complaints",
  title: "Complaints",
  description: "Code: 1 = yes, 0 = no, 9 = unknown. Give duration + unit where relevant.",
  kind: "symptom_checklist",
  withDuration: true,
  checklistItems: [
    "Oedema", "Fever", '"Coca cola" urine', "Sore throat", "Oliguria/anuria",
    "Skin rash", "Cough", "Poor urinary stream", "Breathlessness", "Hesitancy",
    "Orthopnoea", "Dysuria", "Jaundice", "Dribbling", "Vomiting", "Seizure",
    "Diarrhoea"
  ],
  fields: []
};

export const pastHistorySection: SectionDef = {
  key: "past_history",
  title: "Past Medical History",
  description: "Code: 1 = yes, 0 = no, 9 = unknown.",
  kind: "symptom_checklist",
  withDuration: false,
  checklistItems: [
    "Similar illness", "Oedema", 'Haematuria / "coca cola" urine',
    "Blood transfusion", "Hospital admission", "Hypertension", "Follow up in CHOP"
  ],
  fields: []
};

export const birthHistorySection: SectionDef = {
  key: "admissions", // stored on the admissions row
  title: "Pregnancy, Birth and Neonatal History",
  fields: [
    { name: "birth_weight_kg", label: "Birth weight", type: "number", unit: "kg" },
    { name: "apgar_1min", label: "Apgar score, 1 minute", type: "number" },
    { name: "apgar_5min", label: "Apgar score, 5 minutes", type: "number" },
    { name: "delayed_cry", label: "Delayed cry at birth", type: "radio", options: YES_NO_UNKNOWN },
    { name: "neonatal_seizures", label: "Neonatal seizures", type: "radio", options: YES_NO_UNKNOWN }
  ]
};

const occupationOptions = [
  { value: "1", label: "Senior public servant / professional / manager / large-scale trader / businessman / contractor" },
  { value: "2", label: "Intermediate grade public servant / senior school teacher" },
  { value: "3", label: "Junior school teacher / driver / artisan" },
  { value: "4", label: "Petty trader / labourer / messenger / similar grade" },
  { value: "5", label: "Unemployed / full-time housewife / student / subsistence farmer" },
  { value: "9", label: "Not known" }
];

const educationOptions = [
  { value: "1", label: "University graduate / postgraduate" },
  { value: "2", label: "Secondary school certificate + teaching/professional training" },
  { value: "3", label: "Secondary school certificate holder" },
  { value: "4", label: "Primary school certificate holder" },
  { value: "5", label: "< primary six education / no formal education" },
  { value: "9", label: "Not known" }
];

export const familySocialSection: SectionDef = {
  key: "admissions",
  title: "Family and Social History",
  fields: [
    { name: "father_age", label: "Father's age", type: "number", unit: "years" },
    { name: "father_occupation_code", label: "Father's occupation", type: "select", options: occupationOptions },
    { name: "father_occupation_other", label: "Father's occupation, specify", type: "text" },
    { name: "father_education_code", label: "Father's educational status", type: "select", options: educationOptions },
    { name: "father_education_other", label: "Father's educational status, specify", type: "text" },
    { name: "mother_age", label: "Mother's age", type: "number", unit: "years" },
    { name: "mother_occupation_code", label: "Mother's occupation", type: "select", options: occupationOptions },
    { name: "mother_occupation_other", label: "Mother's occupation, specify", type: "text" },
    { name: "mother_education_code", label: "Mother's educational status", type: "select", options: educationOptions },
    { name: "mother_education_other", label: "Mother's educational status, specify", type: "text" },
    { name: "family_hx_similar_illness", label: "Family history of similar illness", type: "radio", options: YES_NO_UNKNOWN },
    { name: "lives_with", label: "Who does the patient live with?", type: "text" }
  ]
};

export const generalExamSection: SectionDef = {
  key: "examination",
  title: "General Examination",
  fields: [
    { name: "weight_kg", label: "Weight", type: "number", unit: "kg" },
    { name: "height_cm", label: "Height", type: "number", unit: "cm" },
    { name: "bsa", label: "BSA", type: "number", unit: "m²" },
    { name: "temperature_c", label: "Temperature", type: "number", unit: "°C" },
    { name: "oedema", label: "Oedema", type: "radio", options: YES_NO_UNKNOWN },
    { name: "periorbital_oedema", label: "Periorbital oedema", type: "radio", options: YES_NO_UNKNOWN },
    { name: "pedal_oedema", label: "Pedal oedema", type: "radio", options: YES_NO_UNKNOWN },
    { name: "scrotal_oedema", label: "Scrotal oedema", type: "radio", options: YES_NO_UNKNOWN },
    { name: "sacral_oedema", label: "Sacral oedema", type: "radio", options: YES_NO_UNKNOWN },
    { name: "pallor", label: "Pallor", type: "radio", options: YES_NO_UNKNOWN },
    { name: "jaundice", label: "Jaundice", type: "radio", options: YES_NO_UNKNOWN }
  ]
};

export const cvsExamSection: SectionDef = {
  key: "examination",
  title: "Cardiovascular System",
  fields: [
    { name: "systolic_bp", label: "Systolic BP", type: "number", unit: "mmHg" },
    { name: "diastolic_bp", label: "Diastolic BP", type: "number", unit: "mmHg" },
    { name: "heart_rate", label: "Heart rate", type: "number", unit: "/min" },
    {
      name: "pulse_volume", label: "Pulse volume", type: "radio",
      options: [{ value: "1", label: "Small" }, { value: "2", label: "Moderate" }, { value: "3", label: "Full" }, { value: "9", label: "Unknown" }]
    },
    {
      name: "heart_sounds", label: "Heart sounds", type: "radio",
      options: [{ value: "1", label: "Normal" }, { value: "2", label: "Abnormal" }, { value: "9", label: "Unknown" }]
    },
    {
      name: "heart_sounds_description", label: "Description of heart sounds", type: "textarea",
      showIf: (v) => v.heart_sounds === "2"
    }
  ]
};

export const respExamSection: SectionDef = {
  key: "examination",
  title: "Respiratory System",
  fields: [
    { name: "respiratory_rate", label: "Respiratory rate", type: "number", unit: "/min" },
    { name: "breathlessness", label: "Breathlessness", type: "radio", options: YES_NO_UNKNOWN },
    {
      name: "breath_sounds", label: "Breath sounds", type: "radio",
      options: [{ value: "1", label: "Normal" }, { value: "2", label: "Abnormal" }, { value: "9", label: "Unknown" }]
    },
    {
      name: "breath_sounds_description", label: "Description of abnormal breath sounds", type: "textarea",
      showIf: (v) => v.breath_sounds === "2"
    }
  ]
};

export const abdomenExamSection: SectionDef = {
  key: "examination",
  title: "Abdomen",
  fields: [
    {
      name: "abdomen_inspection", label: "Abdomen (inspection)", type: "radio",
      options: [
        { value: "1", label: "Distended" }, { value: "2", label: "Full" },
        { value: "3", label: "Scaphoid" }, { value: "9", label: "Unknown" }
      ]
    },
    { name: "abdominal_girth_cm", label: "Abdominal girth", type: "number", unit: "cm" },
    { name: "hepatomegaly", label: "Hepatomegaly", type: "radio", options: YES_NO_UNKNOWN },
    { name: "hepatomegaly_size_cm", label: "Size below costal margin", type: "number", unit: "cm", showIf: (v) => v.hepatomegaly === "1" },
    { name: "splenomegaly", label: "Splenomegaly", type: "radio", options: YES_NO_UNKNOWN },
    { name: "splenomegaly_size_cm", label: "Size below costal margin", type: "number", unit: "cm", showIf: (v) => v.splenomegaly === "1" },
    { name: "palpable_right_kidney", label: "Bimanually palpable right kidney", type: "radio", options: YES_NO_UNKNOWN },
    { name: "palpable_left_kidney", label: "Bimanually palpable left kidney", type: "radio", options: YES_NO_UNKNOWN },
    { name: "palpable_bladder", label: "Palpable bladder", type: "radio", options: YES_NO_UNKNOWN },
    {
      name: "palpable_bladder_dimension_cm", label: "Dimension above pubic symphysis", type: "number", unit: "cm",
      showIf: (v) => v.palpable_bladder === "1"
    },
    { name: "ascites", label: "Ascites", type: "radio", options: YES_NO_UNKNOWN },
    { name: "other_abdominal_masses", label: "Other abdominal masses", type: "radio", options: YES_NO_UNKNOWN },
    {
      name: "other_abdominal_masses_description", label: "Description of other abdominal masses", type: "textarea",
      showIf: (v) => v.other_abdominal_masses === "1"
    }
  ]
};

export const cnsExamSection: SectionDef = {
  key: "examination",
  title: "Central Nervous System",
  fields: [
    { name: "altered_sensorium", label: "Altered sensorium", type: "radio", options: YES_NO_UNKNOWN },
    { name: "gcs_verbal", label: "GCS — best verbal", type: "number", showIf: (v) => v.altered_sensorium === "1" },
    { name: "gcs_motor", label: "GCS — best motor", type: "number", showIf: (v) => v.altered_sensorium === "1" },
    { name: "gcs_eye", label: "GCS — eye opening", type: "number", showIf: (v) => v.altered_sensorium === "1" },
    {
      name: "pupils", label: "Pupils", type: "radio",
      options: [{ value: "1", label: "Equal" }, { value: "2", label: "Unequal" }, { value: "9", label: "Unknown" }]
    },
    {
      name: "pupillary_reflex", label: "Pupillary reflex", type: "radio",
      options: [{ value: "1", label: "Normal" }, { value: "2", label: "Abnormal" }, { value: "9", label: "Unknown" }]
    },
    {
      name: "pupillary_reflex_description", label: "Description if abnormal", type: "textarea",
      showIf: (v) => v.pupillary_reflex === "2"
    },
    { name: "fundoscopy_findings", label: "Fundoscopy findings", type: "textarea" }
  ]
};

export const diagnosisSection: SectionDef = {
  key: "diagnosis",
  title: "Diagnosis",
  fields: [
    { name: "nephrotic_syndrome", label: "Nephrotic syndrome (NS)", type: "radio", options: YES_NO_UNKNOWN },
    {
      name: "ns_type", label: "NS type", type: "radio",
      options: [
        { value: "1", label: "MCNS" }, { value: "2", label: "MPGN" }, { value: "3", label: "FSGS" },
        { value: "4", label: "MN" }, { value: "5", label: "DPGN" }, { value: "6", label: "Other" }, { value: "7", label: "Not known" }
      ],
      showIf: (v) => v.nephrotic_syndrome === "1"
    },
    { name: "ns_type_other", label: "Other histologic type, specify", type: "text", showIf: (v) => v.ns_type === "6" },
    { name: "cause_of_ns", label: "Cause of NS", type: "text", showIf: (v) => v.nephrotic_syndrome === "1" },

    { name: "renal_failure", label: "Renal failure", type: "radio", options: YES_NO_UNKNOWN },
    { name: "acute_renal_failure", label: "Acute renal failure (ARF)", type: "radio", options: YES_NO_UNKNOWN },
    { name: "cause_of_arf", label: "Cause of ARF", type: "text", showIf: (v) => v.acute_renal_failure === "1" },
    { name: "chronic_renal_failure", label: "Chronic renal failure (CRF)", type: "radio", options: YES_NO_UNKNOWN },
    { name: "cause_of_crf", label: "Cause of CRF", type: "text", showIf: (v) => v.chronic_renal_failure === "1" },

    { name: "acute_glomerulonephritis", label: "Acute glomerulonephritis (AGN)", type: "radio", options: YES_NO_UNKNOWN },
    { name: "cause_of_agn", label: "Cause of AGN", type: "text", showIf: (v) => v.acute_glomerulonephritis === "1" },

    { name: "obstructive_uropathy", label: "Obstructive uropathy", type: "radio", options: YES_NO_UNKNOWN },
    {
      name: "obstructive_uropathy_type", label: "Type of obstructive uropathy", type: "radio",
      options: [
        { value: "1", label: "Posterior urethral valves (PUV)" },
        { value: "2", label: "Pelviureteric junction (PUJ) obstruction" },
        { value: "3", label: "Ureterovesical junction obstruction" },
        { value: "4", label: "Other" }
      ],
      showIf: (v) => v.obstructive_uropathy === "1"
    },
    { name: "obstructive_uropathy_type_other", label: "Other type, specify", type: "text", showIf: (v) => v.obstructive_uropathy_type === "4" },

    { name: "cystic_kidney_disease", label: "Cystic kidney disease", type: "radio", options: YES_NO_UNKNOWN },
    {
      name: "cystic_kidney_disease_type", label: "Type of cystic kidney disease", type: "radio",
      options: [
        { value: "1", label: "Autosomal dominant polycystic kidney disease (ADPKD)" },
        { value: "2", label: "Autosomal recessive polycystic kidney disease (ARPKD)" },
        { value: "3", label: "Multicystic kidney disease" },
        { value: "4", label: "Other" }
      ],
      showIf: (v) => v.cystic_kidney_disease === "1"
    },
    { name: "cystic_kidney_disease_type_other", label: "Other type, specify", type: "text", showIf: (v) => v.cystic_kidney_disease_type === "4" },

    { name: "congenital_renal_malformation", label: "Congenital renal malformation", type: "radio", options: YES_NO_UNKNOWN },
    {
      name: "congenital_renal_malformation_type", label: "Specify type", type: "text",
      showIf: (v) => v.congenital_renal_malformation === "1"
    },

    { name: "urinary_tract_infection", label: "Urinary tract infection", type: "radio", options: YES_NO_UNKNOWN },
    { name: "full_diagnosis", label: "Full diagnosis (specify)", type: "textarea" },

    {
      name: "renal_biopsy_result", label: "Renal biopsy result", type: "radio",
      options: [
        { value: "1", label: "MCNS" }, { value: "2", label: "MPGN" }, { value: "3", label: "FSGS" },
        { value: "4", label: "MN" }, { value: "5", label: "DPGN" }, { value: "6", label: "Other" },
        { value: "7", label: "Not known" }, { value: "8", label: "Not done" }
      ]
    },
    { name: "renal_biopsy_result_other", label: "Other, specify", type: "text", showIf: (v) => v.renal_biopsy_result === "6" }
  ]
};

export const outcomeSection: SectionDef = {
  key: "admissions",
  title: "Outcome",
  fields: [
    {
      name: "outcome", label: "Outcome", type: "radio",
      options: [{ value: "1", label: "Discharge" }, { value: "2", label: "Death" }]
    },
    { name: "outcome_date", label: "Date of death or discharge", type: "date" }
  ]
};

// Groups shown as steps in the multi-step "New Admission" wizard.
export const wizardSections: SectionDef[] = [
  demographicsSection,
  admissionSection,
  complaintsSection,
  pastHistorySection,
  birthHistorySection,
  familySocialSection,
  generalExamSection,
  cvsExamSection,
  respExamSection,
  abdomenExamSection,
  cnsExamSection,
  diagnosisSection
  // Investigations (lab_results) and Treatment are handled by their own
  // dedicated screens — see app/dashboard/patients/[id]/investigations and
  // .../treatment — because they're driven by the lab_parameters reference
  // table / repeating rows rather than a flat field list.
];
