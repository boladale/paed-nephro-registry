"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { wizardSections, complaintsSection, pastHistorySection } from "@/lib/formSchema";
import DynamicForm from "@/components/DynamicForm";

// Columns that belong to each Supabase table, so we know how to split the
// single flat `values` object when we save. Keep in sync with formSchema.ts.
const TABLE_COLUMNS: Record<string, string[]> = {
  patients: [
    "hosp_no", "study_id", "first_name", "surname", "date_of_birth", "gender",
    "father_name", "mother_name", "street_address", "city_town", "phone_no",
    "religion", "tribe", "tribe_other"
  ],
  admissions: [
    "admission_date", "ward", "ward_other",
    "birth_weight_kg", "apgar_1min", "apgar_5min", "delayed_cry", "neonatal_seizures",
    "father_age", "father_occupation_code", "father_occupation_other", "father_education_code", "father_education_other",
    "mother_age", "mother_occupation_code", "mother_occupation_other", "mother_education_code", "mother_education_other",
    "family_hx_similar_illness", "lives_with", "outcome", "outcome_date"
  ],
  examination: [
    "weight_kg", "height_cm", "bsa", "temperature_c", "oedema", "periorbital_oedema", "pedal_oedema",
    "scrotal_oedema", "sacral_oedema", "pallor", "jaundice",
    "systolic_bp", "diastolic_bp", "heart_rate", "pulse_volume", "heart_sounds", "heart_sounds_description",
    "respiratory_rate", "breathlessness", "breath_sounds", "breath_sounds_description",
    "abdomen_inspection", "abdominal_girth_cm", "hepatomegaly", "hepatomegaly_size_cm", "splenomegaly",
    "splenomegaly_size_cm", "palpable_right_kidney", "palpable_left_kidney", "palpable_bladder",
    "palpable_bladder_dimension_cm", "ascites", "other_abdominal_masses", "other_abdominal_masses_description",
    "altered_sensorium", "gcs_verbal", "gcs_motor", "gcs_eye", "pupils", "pupillary_reflex",
    "pupillary_reflex_description", "fundoscopy_findings"
  ],
  diagnosis: [
    "nephrotic_syndrome", "ns_type", "ns_type_other", "cause_of_ns",
    "renal_failure", "acute_renal_failure", "cause_of_arf", "chronic_renal_failure", "cause_of_crf",
    "acute_glomerulonephritis", "cause_of_agn",
    "obstructive_uropathy", "obstructive_uropathy_type", "obstructive_uropathy_type_other",
    "cystic_kidney_disease", "cystic_kidney_disease_type", "cystic_kidney_disease_type_other",
    "congenital_renal_malformation", "congenital_renal_malformation_type",
    "urinary_tract_infection", "full_diagnosis", "renal_biopsy_result", "renal_biopsy_result_other"
  ]
};

function pick(values: Record<string, any>, columns: string[]) {
  const out: Record<string, any> = {};
  for (const col of columns) {
    if (values[col] !== undefined && values[col] !== "") out[col] = values[col];
  }
  return out;
}

function buildChecklistRows(values: Record<string, any>, items: string[], withDuration: boolean) {
  return items
    .filter((item) => values[`${item}__code`] !== undefined && values[`${item}__code`] !== "")
    .map((item) => ({
      symptom_or_item: item,
      code: Number(values[`${item}__code`]),
      duration_value: withDuration && values[`${item}__duration_value`] ? Number(values[`${item}__duration_value`]) : null,
      duration_unit: withDuration ? values[`${item}__duration_unit`] || null : undefined
    }));
}

export default function NewAdmissionPage() {
  const router = useRouter();
  const supabase = createClient();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const section = wizardSections[step];
  const isLastStep = step === wizardSections.length - 1;

  function onChange(name: string, value: any) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      // 1. Patient (upsert on hosp_no so re-admissions don't duplicate the patient record)
      const patientPayload = pick(values, TABLE_COLUMNS.patients);
      if (!patientPayload.hosp_no) throw new Error("Hospital No. is required.");

      const { data: patient, error: patientErr } = await supabase
        .from("patients")
        .upsert(patientPayload, { onConflict: "hosp_no" })
        .select()
        .single();
      if (patientErr) throw patientErr;

      // 2. Admission
      const admissionPayload: Record<string, any> = { ...pick(values, TABLE_COLUMNS.admissions), patient_id: patient.id };
      if (!admissionPayload.admission_date) throw new Error("Admission date is required.");

      const { data: admission, error: admissionErr } = await supabase
        .from("admissions")
        .insert(admissionPayload)
        .select()
        .single();
      if (admissionErr) throw admissionErr;

      const admissionId = admission.id;

      // 3. Examination (single row keyed by admission_id)
      const examPayload = pick(values, TABLE_COLUMNS.examination);
      if (Object.keys(examPayload).length) {
        const { error: examErr } = await supabase.from("examination").insert({ admission_id: admissionId, ...examPayload });
        if (examErr) throw examErr;
      }

      // 4. Diagnosis (single row keyed by admission_id)
      const diagnosisPayload = pick(values, TABLE_COLUMNS.diagnosis);
      if (Object.keys(diagnosisPayload).length) {
        const { error: diagErr } = await supabase.from("diagnosis").insert({ admission_id: admissionId, ...diagnosisPayload });
        if (diagErr) throw diagErr;
      }

      // 5. Complaints (one row per symptom ticked)
      const complaintRows = buildChecklistRows(values, complaintsSection.checklistItems || [], true).map((r) => ({
        admission_id: admissionId,
        symptom: r.symptom_or_item,
        code: r.code,
        duration_value: r.duration_value,
        duration_unit: r.duration_unit
      }));
      if (complaintRows.length) {
        const { error: compErr } = await supabase.from("complaints").insert(complaintRows);
        if (compErr) throw compErr;
      }

      // 6. Past history (one row per item ticked)
      const historyRows = buildChecklistRows(values, pastHistorySection.checklistItems || [], false).map((r) => ({
        admission_id: admissionId,
        item: r.symptom_or_item,
        code: r.code
      }));
      if (historyRows.length) {
        const { error: histErr } = await supabase.from("past_history").insert(historyRows);
        if (histErr) throw histErr;
      }

      router.push(`/dashboard/patients/${patient.id}`);
      router.refresh();
    } catch (e: any) {
      setError(e.message ?? "Something went wrong while saving.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-ink">New admission</h1>
        <p className="text-sm text-muted">
          Step {step + 1} of {wizardSections.length}: {section.title}
        </p>
        <div className="mt-3 h-1.5 w-full rounded-full bg-line">
          <div
            className="h-1.5 rounded-full bg-accent transition-all"
            style={{ width: `${((step + 1) / wizardSections.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="rounded-xl border border-line bg-white p-6">
        <h2 className="mb-1 text-base font-semibold text-ink">{section.title}</h2>
        {section.description && <p className="mb-4 text-sm text-muted">{section.description}</p>}
        <DynamicForm section={section} values={values} onChange={onChange} />
      </div>

      {error && <p className="mt-4 text-sm text-danger">{error}</p>}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink disabled:opacity-40"
        >
          Back
        </button>

        {isLastStep ? (
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accentDark disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save admission"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(wizardSections.length - 1, s + 1))}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accentDark"
          >
            Next
          </button>
        )}
      </div>

      <p className="mt-4 text-xs text-muted">
        Investigations and treatment are entered after the admission is created — you'll be taken to the patient
        record to add those next.
      </p>
    </div>
  );
}
