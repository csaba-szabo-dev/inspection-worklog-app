export function AuthShell({
  title,
  subtitle,
  children
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen px-4 py-12">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="flex min-h-[320px] flex-col justify-between rounded-[32px] bg-ink p-8 text-white shadow-card lg:p-12">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-teal-200">Ellenőrzési Platform</p>
            <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight">
              Strukturált munkanaplók, ellenőrzési adatok és PDF export egyetlen biztonságos folyamatban.
            </h1>
          </div>
          <div className="grid gap-4 text-sm text-slate-200 sm:grid-cols-3">
            <div>
              <p className="text-2xl font-semibold text-white">Belépés</p>
              <p>Csak HTTP-s munkamenet sütik és biztonságos jelszó-hashelés.</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white">Naplózás</p>
              <p>Minden beküldés időbélyeget kap, és a tulajdonosához kapcsolódik.</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-white">PDF</p>
              <p>Ellenőrzési űrlapok exportálása archiváláshoz, nyomtatáshoz vagy átnézéshez.</p>
            </div>
          </div>
        </section>
        <section className="card p-8 lg:p-10">
          <div className="mb-8">
            <h2 className="text-3xl font-semibold text-ink">{title}</h2>
            <p className="mt-2 text-sm text-steel">{subtitle}</p>
          </div>
          {children}
        </section>
      </div>
    </main>
  );
}
