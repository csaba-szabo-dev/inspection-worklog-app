import { prisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import { formSubmissionSchema } from "@/lib/validators/form";

type SerializedForm = Awaited<ReturnType<typeof getFormById>>;
const EDIT_WINDOW_MS = 5 * 60 * 1000;

function getEditableUntil(createdAt: Date) {
  return new Date(createdAt.getTime() + EDIT_WINDOW_MS);
}

function isFormEditable(createdAt: Date) {
  return getEditableUntil(createdAt).getTime() > Date.now();
}

function serializeSubmission(submission: NonNullable<SerializedForm>) {
  const editableUntil = getEditableUntil(submission.createdAt);

  return {
    ...submission,
    inspectionDate: submission.inspectionDate.toISOString().slice(0, 10),
    createdAt: submission.createdAt.toISOString(),
    updatedAt: submission.updatedAt.toISOString(),
    editableUntil: editableUntil.toISOString(),
    isEditable: isFormEditable(submission.createdAt),
    checklistItems: submission.checklistItems as { label: string; value: string }[]
  };
}

export async function listFormsForUser(userId: string) {
  const forms = await prisma.formSubmission.findMany({
    where: { userId },
    orderBy: { inspectionDate: "desc" }
  });

  return forms.map((form) => serializeSubmission(form));
}

export async function getFormById(id: string, userId: string) {
  return prisma.formSubmission.findFirst({
    where: {
      id,
      userId
    }
  });
}

export async function createForm(userId: string, input: unknown) {
  const data = formSubmissionSchema.parse(input);
  const normalizedData = {
    ...data,
    department: data.department ?? "",
    weatherConditions: data.weatherConditions ?? "",
    signatureName: data.signatureName ?? "",
    notes: data.notes ?? ""
  };

  const created = await prisma.formSubmission.create({
    data: {
      userId,
      ...normalizedData,
      inspectionDate: new Date(normalizedData.inspectionDate)
    }
  });

  logger.info({ userId, formId: created.id }, "Form created");

  return serializeSubmission(created);
}

export async function updateForm(id: string, userId: string, input: unknown) {
  const data = formSubmissionSchema.parse(input);
  const normalizedData = {
    ...data,
    department: data.department ?? "",
    weatherConditions: data.weatherConditions ?? "",
    signatureName: data.signatureName ?? "",
    notes: data.notes ?? ""
  };

  const existing = await getFormById(id, userId);

  if (!existing) {
    return null;
  }

  if (!isFormEditable(existing.createdAt)) {
    throw new Error("A szerkesztési időablak lejárt.");
  }

  const updated = await prisma.formSubmission.update({
    where: { id: existing.id },
    data: {
      ...normalizedData,
      inspectionDate: new Date(normalizedData.inspectionDate)
    }
  });

  logger.info({ userId, formId: updated.id }, "Form updated");

  return serializeSubmission(updated);
}

export async function getSerializedFormById(id: string, userId: string) {
  const form = await getFormById(id, userId);
  return form ? serializeSubmission(form) : null;
}
