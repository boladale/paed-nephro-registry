import { createClient } from "@/lib/supabase/server";
import InvestigationsForm from "@/components/InvestigationsForm";

interface LabParameter {
  code: string;
  panel: string;
  label: string;
  unit: string | null;
  value_type: "numeric" | "text" | "code";
  code_list: string | null;
}

export default async function InvestigationsPage({
  params
}: {
  params: Promise<{ id: string; admissionId: string }>;
}) {
  const { admissionId } = await params;
  const supabase = await createClient();

  const { data: parameters } = await supabase
    .from("lab_parameters")
    .select("*")
    .order("panel", { ascending: true });

  const { data: existingResults } = await supabase
    .from("lab_results")
    .select("*")
    .eq("admission_id", admissionId);

  const { data: codeLists } = await supabase.from("code_lists").select("*");

  // Group parameters by panel for display.
  const panels: Record<string, LabParameter[]> = {};
  for (const p of (parameters ?? []) as LabParameter[]) {
    panels[p.panel] = panels[p.panel] ? [...panels[p.panel], p] : [p];
  }

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-ink">Laboratory investigations</h1>
      <p className="mb-6 text-sm text-muted">
        Enter results for the "initial" and "outcome" timepoints. New lab parameters can be added by inserting a row
        into <code className="rounded bg-line px-1">lab_parameters</code> — no code change needed.
      </p>
      <InvestigationsForm
        admissionId={admissionId}
        panels={panels}
        existingResults={existingResults ?? []}
        codeLists={codeLists ?? []}
      />
    </div>
  );
}
