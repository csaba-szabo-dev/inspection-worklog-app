import Link from "next/link";
import { Download, PencilLine, Plus } from "lucide-react";

import { formatDate, formatDateTime } from "@/lib/utils";
import { FormSubmissionRecord } from "@/types/form";

export function FormsTable({ forms }: { forms: FormSubmissionRecord[] }) {
  if (!forms.length) {
    return (
      <div className="card flex min-h-64 flex-col items-center justify-center p-8 text-center">
        <p className="text-lg font-semibold text-ink">Még nincs beküldött űrlap</p>
        <p className="mt-2 max-w-md text-sm text-steel">
          Kezdje egy új ellenőrzési munkanapló létrehozásával. Az elmentett piszkozatok és a beküldött lapok itt jelennek meg.
        </p>
        <Link
          href="/forms/new"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accentDark"
        >
          <Plus className="h-4 w-4" />
          Új űrlap
        </Link>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr className="text-left text-xs uppercase tracking-[0.18em] text-steel">
              <th className="px-5 py-4">Cím</th>
              <th className="px-5 py-4">Dátum</th>
              <th className="px-5 py-4">Helyszín</th>
              <th className="px-5 py-4">Állapot</th>
              <th className="px-5 py-4">Frissítve</th>
              <th className="px-5 py-4">Műveletek</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {forms.map((form) => (
              <tr key={form.id} className="text-sm text-ink">
                <td className="px-5 py-4">
                  <div className="font-medium">{form.title}</div>
                  <div className="text-xs text-steel">{form.inspectorName}</div>
                </td>
                <td className="px-5 py-4">{formatDate(form.inspectionDate)}</td>
                <td className="px-5 py-4">{form.location}</td>
                <td className="px-5 py-4">
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-accentDark">
                    {form.status === "draft" ? "Piszkozat" : form.status === "submitted" ? "Beküldve" : "Átnézve"}
                  </span>
                </td>
                <td className="px-5 py-4 text-steel">{formatDateTime(form.updatedAt)}</td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    {form.isEditable ? (
                      <Link
                        href={`/forms/${form.id}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium hover:bg-slate-50"
                      >
                        <PencilLine className="h-4 w-4" />
                        Szerkesztés
                      </Link>
                    ) : (
                      <span
                        className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-400"
                        title={`A szerkesztés ${formatDateTime(form.editableUntil)} után letiltva.`}
                      >
                        <PencilLine className="h-4 w-4" />
                        Szerkesztés lezárva
                      </span>
                    )}
                    <a
                      href={`/forms/${form.id}/print`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium hover:bg-slate-50"
                    >
                      <Download className="h-4 w-4" />
                      PDF
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
