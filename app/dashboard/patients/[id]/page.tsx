import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export default async function PatientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: patient } = await supabase.from("patients").select("*").eq("id", id).single();
  if (!patient) notFound();

  const { data: admissions } = await supabase
    .from("admissions")
    .select("id, admission_date, ward, outcome")
    .eq("patient_id", id)
    .order("admission_date", { ascending: false });

  return (
    <div>
      <div className="mb-6 rounded-xl border border-line bg-white p-6">
        <h1 className="text-xl font-semibold text-ink">
          {[patient.first_name, patient.surname].filter(Boolean).join(" ") || "Unnamed patient"}
        </h1>
        <p className="text-sm text-muted">Hosp No. {patient.hosp_no}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
          <div><dt className="text-muted">DOB</dt><dd className="text-ink">{patient.date_of_birth ?? "—"}</dd></div>
          <div><dt className="text-muted">Gender</dt><dd className="text-ink">{patient.gender === 1 ? "Male" : patient.gender === 2 ? "Female" : "—"}</dd></div>
          <div><dt className="text-muted">City/town</dt><dd className="text-ink">{patient.city_town ?? "—"}</dd></div>
          <div><dt className="text-muted">Phone</dt><dd className="text-ink">{patient.phone_no ?? "—"}</dd></div>
        </dl>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-ink">Admissions</h2>
        <Link href="/dashboard/patients/new" className="text-sm font-medium text-accent hover:underline">
          + Record another admission
        </Link>
      </div>

      <div className="flex flex-col gap-3">
        {admissions?.length ? (
          admissions.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-xl border border-line bg-white p-4">
              <div>
                <p className="text-sm font-medium text-ink">Admitted {a.admission_date}</p>
                <p className="text-sm text-muted">{a.ward ?? "Ward not recorded"}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted">
                  {a.outcome === 1 ? "Discharged" : a.outcome === 2 ? "Death" : "Ongoing"}
                </span>
                <Link
                  href={`/dashboard/patients/${id}/investigations/${a.id}`}
                  className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink hover:border-accent"
                >
                  Investigations
                </Link>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">No admissions recorded yet.</p>
        )}
      </div>
    </div>
  );
}
