"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface LabParameter {
  code: string;
  panel: string;
  label: string;
  unit: string | null;
  value_type: "numeric" | "text" | "code";
  code_list: string | null;
}

interface LabResult {
  parameter_code: string;
  timepoint: string;
  result_date: string | null;
  value_numeric: number | null;
  value_text: string | null;
}

interface CodeListEntry {
  list_name: string;
  code: number;
  label: string;
}

interface Props {
  admissionId: string;
  panels: Record<string, LabParameter[]>;
  existingResults: LabResult[];
  codeLists: CodeListEntry[];
}

type Timepoint = "initial" | "outcome";

function keyOf(parameterCode: string, timepoint: Timepoint) {
  return `${parameterCode}__${timepoint}`;
}

export default function InvestigationsForm({ admissionId, panels, existingResults, codeLists }: Props) {
  const supabase = createClient();
  const [timepoint, setTimepoint] = useState<Timepoint>("initial");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const initialValues: Record<string, string> = {};
  for (const r of existingResults) {
    initialValues[keyOf(r.parameter_code, r.timepoint as Timepoint)] = String(r.value_numeric ?? r.value_text ?? "");
  }
  const [values, setValues] = useState<Record<string, string>>(initialValues);

  function onChange(parameterCode: string, value: string) {
    setValues((v) => ({ ...v, [keyOf(parameterCode, timepoint)]: value }));
  }

  function codeOptions(listName: string | null) {
    if (!listName) return [];
    return codeLists.filter((c) => c.list_name === listName);
  }

  async function handleSave() {
    setSaving(true);
    setSavedMessage(null);

    const rows = Object.values(panels)
      .flat()
      .map((param) => {
        const raw = values[keyOf(param.code, timepoint)];
        if (raw === undefined || raw === "") return null;
        return {
          admission_id: admissionId,
          parameter_code: param.code,
          timepoint,
          result_date: date || null,
          value_numeric: param.value_type !== "text" ? Number(raw) : null,
          value_text: param.value_type === "text" ? raw : null
        };
      })
      .filter(Boolean);

    if (rows.length) {
      const { error } = await supabase
        .from("lab_results")
        .upsert(rows as any[], { onConflict: "admission_id,parameter_code,timepoint,result_date" });
      if (error) {
        setSavedMessage(`Error: ${error.message}`);
        setSaving(false);
        return;
      }
    }

    setSavedMessage("Saved.");
    setSaving(false);
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border border-line bg-white p-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-ink">Timepoint</label>
          <div className="flex gap-2">
            {(["initial", "outcome"] as Timepoint[]).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setTimepoint(tp)}
                className={`rounded-full border px-3 py-1.5 text-sm capitalize transition ${
                  timepoint === tp ? "border-accent bg-accent text-white" : "border-line bg-white text-ink"
                }`}
              >
                {tp}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-ink">Result date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-line px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {Object.entries(panels).map(([panelName, params]) => (
          <div key={panelName} className="rounded-xl border border-line bg-white p-5">
            <h3 className="mb-3 text-sm font-semibold text-ink">{panelName}</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {params.map((param) => (
                <div key={param.code} className="flex flex-col gap-1.5">
                  <label className="text-sm text-ink">
                    {param.label}
                    {param.unit && <span className="text-muted"> ({param.unit})</span>}
                  </label>
                  {param.value_type === "code" ? (
                    <select
                      value={values[keyOf(param.code, timepoint)] ?? ""}
                      onChange={(e) => onChange(param.code, e.target.value)}
                      className="rounded-lg border border-line px-3 py-2 text-sm focus:border-accent focus:outline-none"
                    >
                      <option value="">Select…</option>
                      {codeOptions(param.code_list).map((opt) => (
                        <option key={opt.code} value={opt.code}>{opt.label}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={param.value_type === "numeric" ? "number" : "text"}
                      value={values[keyOf(param.code, timepoint)] ?? ""}
                      onChange={(e) => onChange(param.code, e.target.value)}
                      className="rounded-lg border border-line px-3 py-2 text-sm focus:border-accent focus:outline-none"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accentDark disabled:opacity-60"
        >
          {saving ? "Saving…" : `Save ${timepoint} results`}
        </button>
        {savedMessage && <span className="text-sm text-muted">{savedMessage}</span>}
      </div>
    </div>
  );
}
