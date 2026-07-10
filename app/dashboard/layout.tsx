import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let fullName = user?.email ?? "";
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).single();
    if (profile?.full_name) fullName = profile.full_name;
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/dashboard" className="text-sm font-semibold text-ink">
            Nephrology Registry
          </Link>
          <nav className="flex items-center gap-4 text-sm text-muted">
            <Link href="/dashboard" className="hover:text-ink">Patients</Link>
            <Link href="/dashboard/patients/new" className="hover:text-ink">New admission</Link>
            <span className="text-line">|</span>
            <span>{fullName}</span>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
