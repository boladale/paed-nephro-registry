import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function PatientListPage() {
  const supabase = await createClient();
  const { data: admissions } = await supabase
    .from("admissions")
    .select("id, admission_date, ward, outcome, patients(id, hosp_no, first_name, surname, date_of_birth, gender)")
    .order("admission_date", { ascending: false })
    .limit(50);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-ink">Patients</h1>
          <p className="text-sm text-muted">Most recent admissions.</p>
        </div>
        <Link
          href="/dashboard/patients/new"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accentDark"
        >
          + New admission
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-surface text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Hosp No.</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">DOB</th>
              <th className="px-4 py-3">Admitted</th>
              <th className="px-4 py-3">Ward</th>
              <th className="px-4 py-3">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {admissions?.length ? (
              admissions.map((a: any) => (
                <tr key={a.id} className="border-b border-line last:border-0 hover:bg-surface">
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/patients/${a.patients?.id}`} className="font-medium text-accent hover:underline">
                      {a.patients?.hosp_no ?? "—"}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{[a.patients?.first_name, a.patients?.surname].filter(Boolean).join(" ") || "—"}</td>
                  <td className="px-4 py-3">{a.patients?.date_of_birth ?? "—"}</td>
                  <td className="px-4 py-3">{a.admission_date}</td>
                  <td className="px-4 py-3">{a.ward ?? "—"}</td>
                  <td className="px-4 py-3">{a.outcome === 1 ? "Discharged" : a.outcome === 2 ? "Death" : "—"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  No admissions recorded yet. Click "New admission" to add the first patient.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
