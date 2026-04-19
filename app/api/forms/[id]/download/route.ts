import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/auth/session";
import { buildFormPdf } from "@/lib/pdf/form-pdf";
import { getSerializedFormById } from "@/lib/services/form-service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Nincs jogosultság." }, { status: 401 });
  }

  const { id } = await params;
  const form = await getSerializedFormById(id, session.userId);

  if (!form) {
    return NextResponse.json({ error: "Az űrlap nem található." }, { status: 404 });
  }

  const pdfBytes = await buildFormPdf(form);
  const fileName = buildPdfFileName(form.inspectionDate, form.assetId);

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`
    }
  });
}

function buildPdfFileName(inspectionDate: string, assetId?: string | null) {
  const safeDate = sanitizeFileNameSegment(inspectionDate || "datum-nelkul");
  const safeAssetId = sanitizeFileNameSegment(assetId || "azonosito-nelkul");

  return `${safeDate}_${safeAssetId}.pdf`;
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
