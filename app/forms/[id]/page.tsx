import Link from "next/link";
import { notFound } from "next/navigation";

import { WorkLogForm } from "@/components/forms/work-log-form";
import { requireSession } from "@/lib/auth/guards";
import { getSerializedFormById } from "@/lib/services/form-service";

export default async function EditFormPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const form = await getSerializedFormById(id, session.userId);

  if (!form) {
    notFound();
  }

  return (
    <main className="min-h-screen px-4 py-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-accentDark">Űrlap szerkesztése</p>
          <h1 className="mt-2 text-3xl font-semibold text-ink">{form.title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-steel">
            Frissítse a mentett ellenőrzési adatokat, és exportálja újra a legfrissebb aláírt PDF-et.
          </p>
        </div>
        {form.isEditable ? (
          <WorkLogForm mode="edit" initialData={form} />
        ) : (
          <div className="card max-w-3xl p-6">
            <p className="text-lg font-semibold text-ink">A szerkesztési időablak lejárt.</p>
            <p className="mt-2 text-sm text-steel">
              Ez az űrlap csak a mentés után 5 percig szerkeszthető. Az űrlap továbbra is letölthető PDF-ben a vezérlőpultról.
            </p>
            <p className="mt-2 text-sm text-steel">Szerkeszthető eddig: {new Date(form.editableUntil).toLocaleString("hu-HU")}</p>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accentDark"
            >
              Vissza a vezérlőpultra
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
