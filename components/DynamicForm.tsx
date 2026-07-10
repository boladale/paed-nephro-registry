"use client";

import { SectionDef, FieldDef } from "@/lib/formTypes";

interface Props {
  section: SectionDef;
  values: Record<string, any>;
  onChange: (name: string, value: any) => void;
}

function Field({ field, values, onChange }: { field: FieldDef; values: Record<string, any>; onChange: Props["onChange"] }) {
  if (field.showIf && !field.showIf(values)) return null;
  const value = values[field.name] ?? "";

  const label = (
    <label htmlFor={field.name} className="text-sm font-medium text-ink">
      {field.label}
      {field.unit && <span className="text-muted font-normal"> ({field.unit})</span>}
    </label>
  );

  if (field.type === "radio" && field.options) {
    return (
      <div className="flex flex-col gap-2">
        {label}
        <div className="flex flex-wrap gap-2">
          {field.options.map((opt) => (
            <button
              type="button"
              key={opt.value}
              onClick={() => onChange(field.name, opt.value)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                value === opt.value
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-white text-ink hover:border-accent"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (field.type === "select" && field.options) {
    return (
      <div className="flex flex-col gap-1.5">
        {label}
        <select
          id={field.name}
          value={value}
          onChange={(e) => onChange(field.name, e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        >
          <option value="">Select…</option>
          {field.options.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
    );
  }

  if (field.type === "textarea") {
    return (
      <div className="flex flex-col gap-1.5">
        {label}
        <textarea
          id={field.name}
          value={value}
          onChange={(e) => onChange(field.name, e.target.value)}
          rows={3}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {label}
      <input
        id={field.name}
        type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
        value={value}
        onChange={(e) => onChange(field.name, e.target.value)}
        className="rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
      />
    </div>
  );
}

export default function DynamicForm({ section, values, onChange }: Props) {
  if (section.kind === "symptom_checklist") {
    return (
      <div className="flex flex-col gap-4">
        {section.description && <p className="text-sm text-muted">{section.description}</p>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {section.checklistItems?.map((item) => {
            const codeKey = `${item}__code`;
            const durationValKey = `${item}__duration_value`;
            const durationUnitKey = `${item}__duration_unit`;
            const code = values[codeKey] ?? "";
            return (
              <div key={item} className="rounded-lg border border-line bg-white p-3">
                <div className="mb-2 text-sm font-medium text-ink">{item}</div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { value: "1", label: "Yes" },
                    { value: "0", label: "No" },
                    { value: "9", label: "Unknown" }
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => onChange(codeKey, opt.value)}
                      className={`rounded-full border px-2.5 py-1 text-xs transition ${
                        code === opt.value
                          ? "border-accent bg-accent text-white"
                          : "border-line bg-white text-ink hover:border-accent"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {section.withDuration && code === "1" && (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="number"
                      placeholder="Duration"
                      value={values[durationValKey] ?? ""}
                      onChange={(e) => onChange(durationValKey, e.target.value)}
                      className="w-24 rounded-lg border border-line px-2 py-1 text-sm focus:border-accent focus:outline-none"
                    />
                    <select
                      value={values[durationUnitKey] ?? ""}
                      onChange={(e) => onChange(durationUnitKey, e.target.value)}
                      className="rounded-lg border border-line px-2 py-1 text-sm focus:border-accent focus:outline-none"
                    >
                      <option value="">Unit…</option>
                      {["hours", "days", "weeks", "months", "years"].map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {section.fields.map((field) => (
        <Field key={field.name} field={field} values={values} onChange={onChange} />
      ))}
    </div>
  );
}
