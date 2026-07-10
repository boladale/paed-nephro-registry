export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "select"
  | "radio";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;               // maps to the DB column
  label: string;
  type: FieldType;
  options?: FieldOption[];     // for select / radio
  unit?: string;               // shown next to the input, e.g. "kg", "cm"
  // Only render this field if `showIf` evaluates true against current values.
  showIf?: (values: Record<string, any>) => boolean;
  helpText?: string;
}

export interface SectionDef {
  key: string;                // table name this section writes to
  title: string;
  description?: string;
  kind?: "fields" | "symptom_checklist";
  fields: FieldDef[];
  // Only used when kind === "symptom_checklist": a flat list of item names,
  // each rendered as code + duration (value + unit), matching the paper
  // form's Complaints / Past History tables.
  checklistItems?: string[];
  withDuration?: boolean;
}

// Shared option lists (mirrors `code_lists` seed data in schema.sql)
export const YES_NO_UNKNOWN: FieldOption[] = [
  { value: "1", label: "Yes" },
  { value: "0", label: "No" },
  { value: "9", label: "Unknown" }
];

export const YES_NO_NA: FieldOption[] = [
  { value: "1", label: "Yes" },
  { value: "2", label: "No" },
  { value: "3", label: "Not applicable" }
];
