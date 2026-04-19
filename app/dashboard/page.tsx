import Link from "next/link";
import { Plus } from "lucide-react";

import { FormsTable } from "@/components/dashboard/forms-table";
import { LogoutButton } from "@/components/dashboard/logout-button";
import { requireSession } from "@/lib/auth/guards";
import { listFormsForUser } from "@/lib/services/form-service";

export default async function DashboardPage() {
  const session = await requireSession();
  const forms = await listFormsForUser(session.userId);

  return (
    <main className="min-h-screen px-4 py-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-col gap-4 rounded-[28px] bg-ink px-8 py-7 text-white shadow-card md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-teal-200">Vezérlőpult</p>
            <h1 className="mt-2 text-3xl font-semibold">Üdv újra, {session.fullName}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Tekintse át a korábbi ellenőrzési naplókat, folytassa a piszkozatokat, és exportálja az aláírt lapokat PDF-be.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/forms/new"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              Új űrlap
            </Link>
            <LogoutButton />
          </div>
        </header>

        <FormsTable forms={forms} />
      </div>
    </main>
  );
}
