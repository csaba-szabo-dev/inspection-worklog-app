import { Metadata } from "next";
import { notFound } from "next/navigation";

import { WorkLogForm } from "@/components/forms/work-log-form";
import { PrintTrigger } from "@/components/forms/print-trigger";
import { requireSession } from "@/lib/auth/guards";
import { getSerializedFormById } from "@/lib/services/form-service";

type PrintFormPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PrintFormPageProps): Promise<Metadata> {
  const session = await requireSession();
  const { id } = await params;
  const form = await getSerializedFormById(id, session.userId);

  if (!form) {
    return {
      title: "nyomtatas"
    };
  }

  return {
    title: buildPrintFileName(form.inspectionDate, form.assetId)
  };
}

export default async function PrintFormPage({ params }: PrintFormPageProps) {
  const session = await requireSession();
  const { id } = await params;
  const form = await getSerializedFormById(id, session.userId);

  if (!form) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-mist px-4 py-6">
      <PrintTrigger fileName={buildPrintFileName(form.inspectionDate, form.assetId)} />
      <div className="mx-auto max-w-7xl print:max-w-none">
        <div className="print-sheet" data-export-capture>
          <WorkLogForm mode="edit" initialData={form} showActions={false} />
        </div>
      </div>
    </main>
  );
}

function buildPrintFileName(inspectionDate: string, assetId?: string | null) {
  const safeDate = sanitizeFileNameSegment(inspectionDate || "datum-nelkul");
  const safeAssetId = sanitizeFileNameSegment(assetId || "azonosito-nelkul");

  return `${safeDate}_${safeAssetId}`;
}

function sanitizeFileNameSegment(value: string) {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/_+/g, "_")
    .replace(/^[-_.]+|[-_.]+$/g, "");

  return normalized || "ertek-nelkul";
}
