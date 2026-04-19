import { z } from "zod";

const receiptMonthDayLimits: Record<string, number> = {
  "január": 31,
  "február": 28,
  "március": 31,
  "április": 30,
  "május": 31,
  "június": 30,
  "július": 31,
  "augusztus": 31,
  "szeptember": 30,
  "október": 31,
  "november": 30,
  "december": 31
};

const checklistItemSchema = z.object({
  label: z.string().trim().min(1).max(120),
  value: z.string().trim().max(500000).optional().or(z.literal(""))
});

const signatureBundleString = z.string().trim().max(500000);

export const formSubmissionSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    inspectionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
    shift: z.string().trim().min(2).max(40),
    inspectorName: z.string().trim().min(2).max(80),
    department: z.string().trim().max(80).optional().or(z.literal("")),
    location: z.string().trim().min(2).max(120),
    assetId: z
      .string()
      .trim()
      .min(1, "Az 1. munkavállaló mező kötelező.")
      .max(200),
    startedAt: z.string().trim().min(1).max(10),
    finishedAt: z.string().trim().min(1).max(10),
    weatherConditions: z.string().trim().max(120).optional().or(z.literal("")),
    workDescription: z.string().trim().min(2).max(2000),
    findings: z.string().trim().min(2).max(2000),
    correctiveActions: signatureBundleString,
    hazardsObserved: signatureBundleString,
    ppeConfirmed: z.boolean(),
    areaSecured: z.boolean(),
    equipmentIsolated: z.boolean(),
    supervisorNotified: z.boolean(),
    status: z.enum(["draft", "submitted", "reviewed"]),
    checklistItems: z.array(checklistItemSchema).min(4).max(16),
    signatureName: z.string().trim().max(120).optional().or(z.literal("")),
    notes: z.string().trim().max(1000).optional().or(z.literal(""))
  })
  .superRefine((data, ctx) => {
    validateAssetWorkers(data.assetId, ctx);
    validateSignatureBundle(data.correctiveActions, "correctiveActions", "Az induláskori aláírás", ctx);
    validateSignatureBundle(data.hazardsObserved, "hazardsObserved", "Az érkezés utáni aláírás", ctx);
    validateChecklistItems(data.checklistItems, ctx);
    validateReceiptDate(data.notes, data.inspectionDate, ctx);
  });

export type FormSubmissionValues = z.infer<typeof formSubmissionSchema>;

function validateSignatureBundle(
  value: string,
  path: "correctiveActions" | "hazardsObserved",
  label: string,
  ctx: z.RefinementCtx
) {
  const parsed = parseSignatureBundle(value);

  if (!parsed.employeeId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [path],
      message: `${label} törzsszáma kötelező.`
    });
  }

  if (!parsed.signature) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [path],
      message: `${label} aláírása kötelező.`
    });
  }
}

function validateAssetWorkers(value: string, ctx: z.RefinementCtx) {
  const [firstWorker = "", secondWorker = ""] = value.split(" | ");

  if (!firstWorker.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["assetId"],
      message: "Az 1. munkavállaló mező kötelező."
    });
  }

  if (secondWorker.length > 100 || firstWorker.length > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["assetId"],
      message: "A munkavállaló mezők túl hosszúak."
    });
  }
}

function parseSignatureBundle(value: string) {
  if (!value) {
    return {
      employeeId: "",
      signature: ""
    };
  }

  try {
    const parsed = JSON.parse(value) as { employeeId?: unknown; signature?: unknown };

    return {
      employeeId: typeof parsed.employeeId === "string" ? parsed.employeeId.trim() : "",
      signature: typeof parsed.signature === "string" ? parsed.signature.trim() : ""
    };
  } catch {
    return {
      employeeId: "",
      signature: ""
    };
  }
}

function validateChecklistItems(
  items: Array<{ label: string; value?: string }>,
  ctx: z.RefinementCtx
) {
  items.forEach((item, index) => {
    const value = typeof item.value === "string" ? item.value.trim() : "";

    if (!value) {
      return;
    }

    if (item.label.includes("aláírása")) {
      return;
    }

    if (item.label.includes("Vonali tisztítás")) {
      if (!/^\d+$/.test(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["checklistItems", index, "value"],
          message: "Az elvégzett vonali tisztítás darabszáma csak szám lehet."
        });
      }

      return;
    }

    if (value.length > 200) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["checklistItems", index, "value"],
        message: "A járműazonosító mező legfeljebb 200 karakter lehet."
      });
    }
  });
}

function validateReceiptDate(
  value: string | undefined,
  inspectionDate: string,
  ctx: z.RefinementCtx
) {
  if (!value) {
    return;
  }

  const notes = parseFormNotes(value);
  const month = notes.receiptMonth;
  const day = notes.receiptDay;

  if (!month && !day && !notes.eu200Count && !notes.kpIcfoCount) {
    return;
  }

  if ((month && !day) || (!month && day)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["notes"],
      message: "Az igazolás átvételének idejéhez hónap és nap is szükséges."
    });
  }

  if (month && day) {
    const maxDay = getMaxDayForMonth(month, inspectionDate);
    const dayNumber = Number(day);

    if (!maxDay) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["notes"],
        message: "Az igazolás átvételének hónapja érvénytelen."
      });
      return;
    }

    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > maxDay) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["notes"],
        message: "Az igazolás átvételének napja nem létezik a kiválasztott hónapban."
      });
    }
  }

  if (notes.eu200Count && !/^\d+$/.test(notes.eu200Count)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["notes"],
      message: "Az EÜ_200 darabszám csak szám lehet."
    });
  }

  if (notes.kpIcfoCount && !/^\d+$/.test(notes.kpIcfoCount)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["notes"],
      message: "A KP_ICFO darabszám csak szám lehet."
    });
  }
}

function getMaxDayForMonth(month: string, inspectionDate: string) {
  if (month === "február" && isLeapYearFromDate(inspectionDate)) {
    return 29;
  }

  return receiptMonthDayLimits[month] ?? 0;
}

function isLeapYearFromDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const year = Number(value.slice(0, 4));

  if (!Number.isInteger(year)) {
    return false;
  }

  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function parseFormNotes(value: string) {
  try {
    const parsed = JSON.parse(value) as {
      receiptMonth?: unknown;
      receiptDay?: unknown;
      eu200Count?: unknown;
      kpIcfoCount?: unknown;
    };

    return {
      receiptMonth: typeof parsed.receiptMonth === "string" ? parsed.receiptMonth.trim() : "",
      receiptDay: typeof parsed.receiptDay === "string" ? parsed.receiptDay.trim() : "",
      eu200Count: typeof parsed.eu200Count === "string" ? parsed.eu200Count.trim() : "",
      kpIcfoCount: typeof parsed.kpIcfoCount === "string" ? parsed.kpIcfoCount.trim() : ""
    };
  } catch {
    const [receiptMonth = "", receiptDay = ""] = value.split("|");

    return {
      receiptMonth: receiptMonth.trim(),
      receiptDay: receiptDay.trim(),
      eu200Count: "",
      kpIcfoCount: ""
    };
  }
}
