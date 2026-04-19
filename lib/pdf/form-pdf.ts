import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";

import { formatDate } from "@/lib/utils";
import { FormSubmissionRecord } from "@/types/form";

type SignatureBundle = {
  employeeId: string;
  signature: string;
};

export async function buildFormPdf(form: FormSubmissionRecord) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const departureSignature = parseSignatureBundle(form.correctiveActions);
  const arrivalSignature = parseSignatureBundle(form.hazardsObserved);
  const formNotes = parseFormNotes(form.notes);

  page.drawRectangle({
    x: 24,
    y: 24,
    width: 794,
    height: 547,
    borderWidth: 1,
    borderColor: rgb(0.2, 0.24, 0.3)
  });

  drawTextSafe(page, "Ellenorzesi munkanaplo", {
    x: 36,
    y: 545,
    font: bold,
    size: 20,
    color: rgb(0.06, 0.19, 0.28)
  });

  drawTextSafe(page, form.title, {
    x: 36,
    y: 522,
    font,
    size: 12
  });

  const leftColumn = [
    `Vonatszam: ${form.inspectorName}`,
    `Reszleg: ${form.department}`,
    `Tisztitasi vallalkozo: ${form.location}`,
    `Belepesi engedely: ${form.assetId || "-"}`,
    `Datum: ${formatDate(form.inspectionDate)}`,
    `Sorszam: ${form.shift}`,
    `Ido: ${form.startedAt} - ${form.finishedAt}`,
    `Allapot: ${form.status === "draft" ? "Piszkozat" : form.status === "submitted" ? "Bekuldve" : "Atnezve"}`
  ];

  leftColumn.forEach((line, index) => {
    drawTextSafe(page, line, {
      x: 36,
      y: 488 - index * 18,
      font,
      size: 11
    });
  });

  const safety = [
    `Elvegezte: ${form.ppeConfirmed ? "Igen" : "Nem"}`,
    `Nem vegezte el: ${form.areaSecured ? "Igen" : "Nem"}`,
    `Elvegzett EU_200: ${formNotes.eu200Count || "0"} db`,
    `Atvetel megtortent: ${form.supervisorNotified ? "Igen" : "Nem"}`
  ];

  safety.forEach((line, index) => {
    drawTextSafe(page, line, {
      x: 420,
      y: 488 - index * 18,
      font,
      size: 11
    });
  });

  drawTextSafe(page, "Gyors mezok", {
    x: 36,
    y: 390,
    font: bold,
    size: 13
  });

  let checklistY = 370;
  for (const item of form.checklistItems) {
    page.drawRectangle({
      x: 36,
      y: checklistY - 6,
      width: 360,
      height: 18,
      borderWidth: 0.5,
      borderColor: rgb(0.78, 0.81, 0.85)
    });
    page.drawRectangle({
      x: 396,
      y: checklistY - 6,
      width: 140,
      height: 18,
      borderWidth: 0.5,
      borderColor: rgb(0.78, 0.81, 0.85)
    });
    drawTextSafe(page, item.label, {
      x: 42,
      y: checklistY,
      font,
      size: 10
    });
    drawTextSafe(page, item.value, {
      x: 402,
      y: checklistY,
      font,
      size: 10
    });
    checklistY -= 22;
  }

  const sections = [
    ["Indulo allomas", form.workDescription],
    ["Vegallomas", form.findings],
    ["Indulaskori torzsszam", departureSignature.employeeId || "-"],
    ["Erkezes utani torzsszam", arrivalSignature.employeeId || "-"],
    ["Vezeto jegyvizsgalo eszrevetel", form.weatherConditions || "-"],
    ["Igazolast atvette", form.department || "-"],
    [
      "Igazolas atvetelenek ideje",
      formNotes.receiptMonth && formNotes.receiptDay
        ? `${formNotes.receiptMonth} ${formNotes.receiptDay}.`
        : "-"
    ]
  ] as const;

  let sectionY = 370;
  sections.forEach(([title, body]) => {
    drawTextSafe(page, title, {
      x: 560,
      y: sectionY,
      font: bold,
      size: 11
    });

    const lines = wrapText(body, 26).slice(0, 5);

    lines.forEach((line, index) => {
      drawTextSafe(page, line, {
        x: 560,
        y: sectionY - 18 - index * 12,
        font,
        size: 9
      });
    });

    sectionY -= 80;
  });

  await drawSignaturePreview({
    pdf,
    page,
    title: "Indulaskori alairas",
    signatureDataUrl: departureSignature.signature,
    x: 36,
    y: 84,
    font,
    bold
  });

  await drawSignaturePreview({
    pdf,
    page,
    title: "Erkezes utani alairas",
    signatureDataUrl: arrivalSignature.signature,
    x: 300,
    y: 84,
    font,
    bold
  });

  if (!departureSignature.signature && !arrivalSignature.signature) {
    drawTextSafe(page, "Nincs rajzolt alairas rogzitve.", {
      x: 36,
      y: 62,
      font,
      size: 10
    });
  }

  drawTextSafe(page, `Vallalkozo eszrevetel: ${form.signatureName}`, {
    x: 36,
    y: 44,
    font: bold,
    size: 11
  });

  return pdf.save();
}

async function drawSignaturePreview({
  pdf,
  page,
  title,
  signatureDataUrl,
  x,
  y,
  font,
  bold
}: {
  pdf: PDFDocument;
  page: PDFPage;
  title: string;
  signatureDataUrl: string;
  x: number;
  y: number;
  font: PDFFont;
  bold: PDFFont;
}) {
  drawTextSafe(page, `${title}:`, {
    x,
    y,
    font: bold,
    size: 10
  });

  if (!signatureDataUrl) {
    drawTextSafe(page, "Nincs rogzitve", {
      x,
      y: y - 22,
      font,
      size: 10
    });
    return;
  }

  try {
    const base64Payload = signatureDataUrl.split(",")[1];

    if (!base64Payload) {
      throw new Error("Missing signature payload");
    }

    const pngBytes = Uint8Array.from(Buffer.from(base64Payload, "base64"));
    const signatureImage = await pdf.embedPng(pngBytes);
    page.drawImage(signatureImage, {
      x,
      y: y - 30,
      width: 120,
      height: 40
    });
  } catch {
    drawTextSafe(page, "Alairas rogzitve", {
      x,
      y: y - 22,
      font,
      size: 10
    });
  }
}

function drawTextSafe(
  page: PDFPage,
  text: string,
  options: {
    x: number;
    y: number;
    font: PDFFont;
    size: number;
    color?: ReturnType<typeof rgb>;
  }
) {
  page.drawText(toPdfSafeText(text), options);
}

function wrapText(text: string, maxLength: number) {
  const words = toPdfSafeText(text).split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;

    if (next.length > maxLength) {
      if (current) {
        lines.push(current);
      }
      current = word;
    } else {
      current = next;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

function toPdfSafeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseSignatureBundle(value?: string | null): SignatureBundle {
  if (!value) {
    return {
      employeeId: "",
      signature: ""
    };
  }

  if (value.startsWith("data:image")) {
    return {
      employeeId: "",
      signature: value
    };
  }

  try {
    const parsed = JSON.parse(value) as Partial<SignatureBundle>;
    return {
      employeeId: typeof parsed.employeeId === "string" ? parsed.employeeId : "",
      signature: typeof parsed.signature === "string" ? parsed.signature : ""
    };
  } catch {
    return {
      employeeId: value.replace(/\D/g, ""),
      signature: ""
    };
  }
}

function parseFormNotes(value?: string | null) {
  if (!value) {
    return {
      receiptMonth: "",
      receiptDay: "",
      eu200Count: ""
    };
  }

  try {
    const parsed = JSON.parse(value) as {
      receiptMonth?: unknown;
      receiptDay?: unknown;
      eu200Count?: unknown;
    };

    return {
      receiptMonth: typeof parsed.receiptMonth === "string" ? parsed.receiptMonth : "",
      receiptDay: typeof parsed.receiptDay === "string" ? parsed.receiptDay : "",
      eu200Count: typeof parsed.eu200Count === "string" ? parsed.eu200Count : ""
    };
  } catch {
    const [receiptMonth = "", receiptDay = ""] = value.split("|");

    return {
      receiptMonth,
      receiptDay,
      eu200Count: ""
    };
  }
}
