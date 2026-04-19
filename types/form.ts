export type ChecklistItem = {
  label: string;
  value: string;
};

export type FormSubmissionInput = {
  title: string;
  inspectionDate: string;
  shift: string;
  inspectorName: string;
  department: string;
  location: string;
  assetId?: string | null;
  startedAt: string;
  finishedAt: string;
  weatherConditions?: string | null;
  workDescription: string;
  findings: string;
  correctiveActions: string;
  hazardsObserved?: string | null;
  ppeConfirmed: boolean;
  areaSecured: boolean;
  equipmentIsolated: boolean;
  supervisorNotified: boolean;
  status: string;
  checklistItems: ChecklistItem[];
  signatureName: string;
  notes?: string | null;
};

export type FormSubmissionRecord = FormSubmissionInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
  editableUntil: string;
  isEditable: boolean;
};
