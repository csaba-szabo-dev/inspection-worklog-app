import { WorkLogForm } from "@/components/forms/work-log-form";
import { requireSession } from "@/lib/auth/guards";

export default async function NewFormPage() {
  await requireSession();

  return (
    <main className="min-h-screen px-4 py-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-accentDark">Űrlap létrehozása</p>
          <h1 className="mt-2 text-3xl font-semibold text-ink">Új ellenőrzési munkanapló</h1>
          <p className="mt-2 max-w-2xl text-sm text-steel">
            Rögzítse strukturáltan az ellenőrzési részleteket, a biztonsági ellenőrzéseket és az aláírási adatokat.
          </p>
        </div>
        <WorkLogForm mode="create" />
      </div>
    </main>
  );
}
