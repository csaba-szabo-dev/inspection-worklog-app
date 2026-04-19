-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormSubmission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "inspectionDate" TIMESTAMP(3) NOT NULL,
    "shift" TEXT NOT NULL,
    "inspectorName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "assetId" TEXT,
    "startedAt" TEXT NOT NULL,
    "finishedAt" TEXT NOT NULL,
    "weatherConditions" TEXT,
    "workDescription" TEXT NOT NULL,
    "findings" TEXT NOT NULL,
    "correctiveActions" TEXT NOT NULL,
    "hazardsObserved" TEXT,
    "ppeConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "areaSecured" BOOLEAN NOT NULL DEFAULT false,
    "equipmentIsolated" BOOLEAN NOT NULL DEFAULT false,
    "supervisorNotified" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL,
    "checklistItems" JSONB NOT NULL,
    "signatureName" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "FormSubmission_userId_inspectionDate_idx" ON "FormSubmission"("userId", "inspectionDate");

-- AddForeignKey
ALTER TABLE "FormSubmission" ADD CONSTRAINT "FormSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
