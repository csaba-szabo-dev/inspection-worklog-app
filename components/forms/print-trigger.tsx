"use client";

import { useEffect, useState } from "react";

import { PDFDocument } from "pdf-lib";
import { toPng } from "html-to-image";

export function PrintTrigger({ fileName }: { fileName: string }) {
  const [status, setStatus] = useState<"preparing" | "done" | "error">("preparing");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function exportPdf() {
      try {
        if ("fonts" in document) {
          await (document as Document & { fonts: FontFaceSet }).fonts.ready;
        }

        await waitForPaint();

        const target = document.querySelector<HTMLElement>("[data-export-capture]");

        if (!target) {
          throw new Error("Az exportálandó űrlap nem található.");
        }

        const dataUrl = await toPng(target, {
          cacheBust: true,
          pixelRatio: 2,
          backgroundColor: "#ffffff"
        });

        const pdf = await PDFDocument.create();
        const page = pdf.addPage([841.89, 595.28]);
        const png = await pdf.embedPng(dataUrl);

        page.drawImage(png, {
          x: 0,
          y: 0,
          width: page.getWidth(),
          height: page.getHeight()
        });

        const pdfBytes = await pdf.save();

        if (cancelled) {
          return;
        }

        downloadPdf(pdfBytes, `${fileName}.pdf`);
        setStatus("done");
      } catch (exportError) {
        if (cancelled) {
          return;
        }

        setStatus("error");
        setError(exportError instanceof Error ? exportError.message : "A PDF export nem sikerült.");
      }
    }

    exportPdf();

    return () => {
      cancelled = true;
    };
  }, [fileName]);

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-steel">
      {status === "preparing" ? "PDF előkészítése..." : null}
      {status === "done" ? "A PDF letöltése elindult." : null}
      {status === "error" ? error ?? "A PDF export nem sikerült." : null}
    </div>
  );
}

async function waitForPaint() {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

function downloadPdf(pdfBytes: Uint8Array, fileName: string) {
  const safeBytes = new Uint8Array(pdfBytes.byteLength);
  safeBytes.set(pdfBytes);

  const blob = new Blob([safeBytes], {
    type: "application/pdf"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;
  anchor.click();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
