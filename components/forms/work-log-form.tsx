"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { ChecklistItem, FormSubmissionInput, FormSubmissionRecord } from "@/types/form";

const stationOptions = ["KESZTHELY Vá.", "BUDAPEST - DÉLI Pu.", "SZÉKESFEHÉRVÁR"];
const vehicleIdentifierLabels = [
  ...Array.from({ length: 11 }, (_, index) => `Járműazonosító ${index + 1}`),
  "Elvégzett Vonali tisztítás (db)",
  "Tisztítást ellenőrző személy aláírása"
];
const monthOptions = [
  "január",
  "február",
  "március",
  "április",
  "május",
  "június",
  "július",
  "augusztus",
  "szeptember",
  "október",
  "november",
  "december"
];
const monthDayLimits: Record<string, number> = {
  január: 31,
  február: 28,
  március: 31,
  április: 30,
  május: 31,
  június: 30,
  július: 31,
  augusztus: 31,
  szeptember: 30,
  október: 31,
  november: 30,
  december: 31
};

const emptyForm: FormSubmissionInput = {
  title: "Fedélzeti tisztítás igazolólap",
  inspectionDate: new Date().toISOString().slice(0, 10),
  shift: "KI",
  inspectorName: "",
  department: "",
  location: "B + N Magyarország Kft.",
  assetId: "",
  startedAt: "08:00",
  finishedAt: "16:00",
  weatherConditions: "",
  workDescription: stationOptions[0],
  findings: stationOptions[1],
  correctiveActions: "",
  hazardsObserved: "",
  ppeConfirmed: true,
  areaSecured: false,
  equipmentIsolated: false,
  supervisorNotified: false,
  status: "draft",
  checklistItems: vehicleIdentifierLabels.map((label) => ({ label, value: "" })),
  signatureName: "",
  notes: ""
};
type ErrorMap = Record<string, string | string[] | undefined>;

type SignatureBundle = {
  employeeId: string;
  signature: string;
};

type FormNotesState = {
  receiptMonth: string;
  receiptDay: string;
  eu200Count: string;
  kpIcfoCount: string;
};

type AssetWorkers = {
  firstWorker: string;
  secondWorker: string;
};

export function WorkLogForm({
  mode,
  initialData,
  readOnly = false,
  showActions = true
}: {
  mode: "create" | "edit";
  initialData?: FormSubmissionRecord;
  readOnly?: boolean;
  showActions?: boolean;
}) {
  const router = useRouter();
  const inspectionDatePickerRef = useRef<HTMLInputElement | null>(null);
  const initialValues = normalizeFormValues(initialData ?? emptyForm);
  const [values, setValues] = useState<FormSubmissionInput>(() => initialValues);
  const [inspectionDateInput, setInspectionDateInput] = useState(() =>
    formatInspectionDateForDisplay(initialValues.inspectionDate)
  );
  const [fieldErrors, setFieldErrors] = useState<ErrorMap>({});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const departureSignature = parseSignatureBundle(values.correctiveActions);
  const arrivalSignature = parseSignatureBundle(values.hazardsObserved);
  const formNotes = parseFormNotes(values.notes);
  const assetWorkers = parseAssetWorkers(values.assetId);
  const receiptDayOptions = getDayOptionsForMonth(formNotes.receiptMonth, values.inspectionDate);
  const printStaticMode = readOnly && !showActions;

  const endpoint = mode === "edit" && initialData ? `/api/forms/${initialData.id}` : "/api/forms";
  const method = mode === "edit" ? "PUT" : "POST";

  function updateField<K extends keyof FormSubmissionInput>(key: K, value: FormSubmissionInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateVehicleIdentifier(index: number, value: string) {
    setValues((current) => {
      const checklistItems = normalizeChecklistItems(current.checklistItems);
      checklistItems[index] = {
        ...checklistItems[index],
        value
      };

      return {
        ...current,
        checklistItems
      };
    });
  }

  function applyInspectionDate(nextInspectionDateInput: string, nextInspectionDate: string) {
    const nextDayOptions = getDayOptionsForMonth(formNotes.receiptMonth, nextInspectionDate);
    const normalizedDay = nextDayOptions.includes(formNotes.receiptDay) ? formNotes.receiptDay : "";

    setInspectionDateInput(nextInspectionDateInput);
    setValues((current) => ({
      ...current,
      inspectionDate: nextInspectionDate,
      notes: serializeFormNotes({
        receiptMonth: formNotes.receiptMonth,
        receiptDay: normalizedDay,
        eu200Count: formNotes.eu200Count,
        kpIcfoCount: formNotes.kpIcfoCount
      })
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (readOnly) {
      return;
    }

    setError(null);
    setFieldErrors({});
    setIsSaving(true);

    try {
      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(values)
      });

      const payload = await response.json();
      if (!response.ok) {
        if (payload.fieldErrors) {
          const nextFieldErrors = payload.fieldErrors as ErrorMap;
          setFieldErrors(nextFieldErrors);

          throw new Error(getFirstFieldError(nextFieldErrors) ?? payload.error ?? "Nem siker?lt menteni az ?rlapot.");
        }

        throw new Error(payload.error ?? "Nem siker?lt menteni az ?rlapot.");
      }
      router.push("/dashboard");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Nem sikerült menteni az űrlapot.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit} data-print-form>
      <section className="card relative overflow-hidden border-slate-300">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-slate-100" />
        <div className="border-b border-slate-300 bg-slate-100 px-6 py-4">
          <div className="form-header-grid grid gap-4 xl:grid-cols-[1.2fr_0.7fr_0.8fr] xl:items-end">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-steel">Minta alapján</p>
              <h2 className="text-3xl font-semibold text-ink">Fedélzeti tisztítás igazolólap</h2>
            </div>
            <div className="max-w-sm">
              <InlineField label="Igazoló lap sorszáma" error={fieldErrors.shift}>
                {printStaticMode ? (
                  <StaticInlineValue value={values.shift} />
                ) : (
                  <input
                    value={values.shift}
                    onChange={(event) => updateField("shift", event.target.value)}
                    className="w-full border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                )}
              </InlineField>
            </div>
            <div className="max-w-md">
              <InlineField label="Vonatszám" error={fieldErrors.inspectorName}>
                {printStaticMode ? (
                  <StaticInlineValue value={values.inspectorName} />
                ) : (
                  <input
                    value={values.inspectorName}
                    onChange={(event) => updateField("inspectorName", event.target.value)}
                    className="w-full border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                )}
              </InlineField>
            </div>
          </div>
        </div>

        <div className="form-main-layout md:flex md:items-start">
          <div className="form-main-content min-w-0 flex-1 grid divide-y divide-slate-300">
            <section className="form-top-grid grid auto-rows-min content-start md:grid-cols-[220px_minmax(0,1fr)_185px_minmax(0,0.88fr)]">
              <TopGridLabel>Munkavégzés dátuma</TopGridLabel>
              <TopGridValue error={fieldErrors.inspectionDate}>
                {printStaticMode ? (
                  <StaticTopGridValue value={inspectionDateInput} />
                ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="YYYY.MM.DD"
                    value={inspectionDateInput}
                    onChange={(event) => {
                      const nextInspectionDateInput = formatInspectionDateInput(event.target.value);
                      const nextInspectionDate = parseInspectionDateFromDisplay(nextInspectionDateInput);

                      applyInspectionDate(nextInspectionDateInput, nextInspectionDate);
                    }}
                    className="w-full border-0 bg-transparent px-0 py-2 text-sm focus:outline-none"
                  />
                  <input
                    ref={inspectionDatePickerRef}
                    type="date"
                    value={values.inspectionDate}
                    onChange={(event) =>
                      applyInspectionDate(
                        formatInspectionDateForDisplay(event.target.value),
                        event.target.value
                      )
                    }
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const picker = inspectionDatePickerRef.current;

                      if (!picker) {
                        return;
                      }

                      if (typeof picker.showPicker === "function") {
                        picker.showPicker();
                        return;
                      }

                      picker.focus();
                      picker.click();
                    }}
                    className="shrink-0 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-slate-50"
                  >
                    Dátum választása
                  </button>
                </div>
                )}
              </TopGridValue>
              <TopGridLabel>Tisztítási vállalkozó</TopGridLabel>
              <TopGridValue error={fieldErrors.location}>
                {printStaticMode ? (
                  <StaticTopGridValue value={values.location} className="font-semibold" />
                ) : (
                <input
                  value={values.location}
                  onChange={(event) => updateField("location", event.target.value)}
                  className="w-full border-0 bg-transparent px-0 py-2 text-sm font-semibold focus:outline-none"
                />
                )}
              </TopGridValue>

              <TopGridLabel className="min-h-[40px] py-0.5">A fedélzeti tisztító belépési engedélyének sorszáma</TopGridLabel>
              <TopGridValue error={fieldErrors.assetId} className="min-h-[40px] py-0.5">
                {printStaticMode ? (
                  <StaticAssetWorkers workers={assetWorkers} />
                ) : (
                <div className="grid grid-cols-2 divide-x divide-slate-300 border border-slate-300 bg-white">
                  <label className="grid gap-1 px-2 py-1">
                    <span className="text-[10px] font-semibold text-steel">1. munkavállaló</span>
                    <input
                      required
                      value={assetWorkers.firstWorker}
                      onChange={(event) =>
                        updateField(
                          "assetId",
                          serializeAssetWorkers({
                            firstWorker: event.target.value,
                            secondWorker: assetWorkers.secondWorker
                          })
                        )
                      }
                      className="w-full border-0 bg-transparent px-0 py-0 text-sm leading-tight focus:outline-none"
                    />
                  </label>
                  <label className="grid gap-1 px-2 py-1">
                    <span className="text-[10px] font-semibold text-steel">2. munkavállaló</span>
                    <input
                      value={assetWorkers.secondWorker}
                      onChange={(event) =>
                        updateField(
                          "assetId",
                          serializeAssetWorkers({
                            firstWorker: assetWorkers.firstWorker,
                            secondWorker: event.target.value
                          })
                        )
                      }
                      className="w-full border-0 bg-transparent px-0 py-0 text-sm leading-tight focus:outline-none"
                    />
                  </label>
                </div>
                )}
              </TopGridValue>
              <TopGridLabel className="min-h-[40px] py-0.5">Jelentkezés ideje</TopGridLabel>
              <TopGridValue error={fieldErrors.startedAt} className="min-h-[40px] py-0.5">
                {printStaticMode ? (
                  <StaticTopGridValue value={values.startedAt} trailing="Ã³ra" />
                ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={values.startedAt}
                    onChange={(event) => updateField("startedAt", event.target.value)}
                    className="w-full border-0 bg-transparent px-0 py-0 text-sm leading-tight focus:outline-none"
                  />
                  <span className="text-xs text-steel">óra</span>
                </div>
                )}
              </TopGridValue>

              <TopGridLabel className="min-h-[40px] py-0.5">Induló állomás</TopGridLabel>
              <TopGridValue error={fieldErrors.workDescription} className="min-h-[40px] py-0.5">
                {printStaticMode ? (
                  <StaticTopGridValue value={values.workDescription} className="font-semibold" />
                ) : (
                <select
                  value={values.workDescription}
                  onChange={(event) => updateField("workDescription", event.target.value)}
                  className="w-full border-0 bg-transparent px-0 py-0 text-sm font-semibold leading-tight focus:outline-none"
                >
                  {stationOptions.map((station) => (
                    <option key={station} value={station}>
                      {station}
                    </option>
                  ))}
                </select>
                )}
              </TopGridValue>
              <TopGridLabel className="min-h-[40px] py-0.5">Végállomás</TopGridLabel>
              <TopGridValue error={fieldErrors.findings} className="min-h-[40px] py-0.5">
                {printStaticMode ? (
                  <StaticTopGridValue value={values.findings} className="font-semibold" />
                ) : (
                <select
                  value={values.findings}
                  onChange={(event) => updateField("findings", event.target.value)}
                  className="w-full border-0 bg-transparent px-0 py-0 text-sm font-semibold leading-tight focus:outline-none"
                >
                  {stationOptions.map((station) => (
                    <option key={station} value={station}>
                      {station}
                    </option>
                  ))}
                </select>
                )}
              </TopGridValue>

              <TopGridLabel className="min-h-[40px] py-0.5">Takarítás igazolása</TopGridLabel>
              <TopGridValue className="min-h-[40px] py-0.5">
                {printStaticMode ? (
                  <div className="flex flex-wrap gap-2 py-0 text-sm leading-tight">
                    <StaticCheckLine label="ElvÃ©gezte" checked={values.ppeConfirmed} />
                    <StaticCheckLine label="Nem vÃ©gezte el" checked={values.areaSecured} />
                  </div>
                ) : (
                <div className="flex flex-wrap gap-2 py-0 text-sm leading-tight">
                  <CheckLine
                    label="Elvégezte"
                    checked={values.ppeConfirmed}
                    onChange={(checked) => {
                      updateField("ppeConfirmed", checked);
                      if (checked) {
                        updateField("areaSecured", false);
                      }
                    }}
                  />
                  <CheckLine
                    label="Nem végezte el"
                    checked={values.areaSecured}
                    onChange={(checked) => {
                      updateField("areaSecured", checked);
                      if (checked) {
                        updateField("ppeConfirmed", false);
                      }
                    }}
                  />
                </div>
                )}
              </TopGridValue>
              <TopGridLabel className="min-h-[40px] py-0.5">Érkezés ideje</TopGridLabel>
              <TopGridValue error={fieldErrors.finishedAt} className="min-h-[40px] py-0.5">
                {printStaticMode ? (
                  <StaticTopGridValue value={values.finishedAt} trailing="Ã³ra" />
                ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={values.finishedAt}
                    onChange={(event) => updateField("finishedAt", event.target.value)}
                    className="w-full border-0 bg-transparent px-0 py-0 text-sm leading-tight focus:outline-none"
                  />
                  <span className="text-xs text-steel">óra</span>
                </div>
                )}
              </TopGridValue>
          </section>

          <PaperRow className="md:grid-cols-[220px_minmax(0,1fr)_185px_minmax(0,0.88fr)]">
            <PaperLabel>Vezető jegyvizsgáló aláírása induláskor</PaperLabel>
            <PaperCell error={fieldErrors.correctiveActions}>
              <SignatureBundleField
                readOnly={printStaticMode}
                employeeId={departureSignature.employeeId}
                signature={departureSignature.signature}
                onEmployeeIdChange={(employeeId) =>
                  updateField(
                    "correctiveActions",
                    serializeSignatureBundle({
                      employeeId,
                      signature: departureSignature.signature
                    })
                  )
                }
                onSignatureChange={(signature) =>
                  updateField(
                    "correctiveActions",
                    serializeSignatureBundle({
                      employeeId: departureSignature.employeeId,
                      signature
                    })
                  )
                }
              />
            </PaperCell>
            <PaperLabel>Vezető jegyvizsgáló érkezés utáni aláírása</PaperLabel>
            <PaperCell error={fieldErrors.hazardsObserved}>
              <SignatureBundleField
                readOnly={printStaticMode}
                employeeId={arrivalSignature.employeeId}
                signature={arrivalSignature.signature}
                onEmployeeIdChange={(employeeId) =>
                  updateField(
                    "hazardsObserved",
                    serializeSignatureBundle({
                      employeeId,
                      signature: arrivalSignature.signature
                    })
                  )
                }
                onSignatureChange={(signature) =>
                  updateField(
                    "hazardsObserved",
                    serializeSignatureBundle({
                      employeeId: arrivalSignature.employeeId,
                      signature
                    })
                  )
                }
              />
            </PaperCell>
          </PaperRow>

          <PaperRow className="md:grid-cols-[220px_minmax(0,1fr)_185px_minmax(0,0.88fr)]">
            <PaperLabel>Vezető jegyvizsgáló észrevétel</PaperLabel>
            <PaperCell error={fieldErrors.weatherConditions}>
              {printStaticMode ? (
                <StaticTextareaValue value={values.weatherConditions ?? ""} />
              ) : (
                <textarea
                  rows={3}
                  value={values.weatherConditions ?? ""}
                  onChange={(event) => updateField("weatherConditions", event.target.value)}
                  className="w-full resize-none border-0 bg-transparent px-0 py-2 text-sm focus:outline-none"
                />
              )}
            </PaperCell>
            <PaperLabel>Vállalkozó észrevétel</PaperLabel>
            <PaperCell error={fieldErrors.signatureName}>
              {printStaticMode ? (
                <StaticTextareaValue value={values.signatureName} />
              ) : (
                <textarea
                  rows={3}
                  value={values.signatureName}
                  onChange={(event) => updateField("signatureName", event.target.value)}
                  className="w-full resize-none border-0 bg-transparent px-0 py-2 text-sm focus:outline-none"
                />
              )}
            </PaperCell>
          </PaperRow>

          <PaperRow className="md:grid-cols-[220px_minmax(0,1fr)_185px_minmax(0,0.88fr)]">
            <PaperLabel className="min-h-[88px]">{"Tev\u00e9kenys\u00e9gi id\u0151 kezd\u00e9s"}</PaperLabel>
            <PaperCell error={fieldErrors.startedAt} className="min-h-[88px]">
              {printStaticMode ? (
                <StaticInlineValue value={values.startedAt} />
              ) : (
                <input
                  type="time"
                  value={values.startedAt}
                  onChange={(event) => updateField("startedAt", event.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-sm"
                />
              )}
            </PaperCell>
            <PaperLabel className="min-h-[88px]">{"Tev\u00e9kenys\u00e9gi id\u0151 befejez\u00e9s"}</PaperLabel>
            <PaperCell error={fieldErrors.finishedAt} className="min-h-[88px]">
              {printStaticMode ? (
                <StaticInlineValue value={values.finishedAt} />
              ) : (
                <input
                  type="time"
                  value={values.finishedAt}
                  onChange={(event) => updateField("finishedAt", event.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-sm"
                />
              )}
            </PaperCell>
          </PaperRow>

          <PaperRow className="md:grid-cols-[220px_minmax(0,1fr)_185px_minmax(0,0.88fr)]">
            <PaperLabel className="min-h-[96px]">{"Elv\u00e9gzett KP_ICFO:"}</PaperLabel>
            <PaperCell className="min-h-[96px]">
              {printStaticMode ? (
                <StaticCountField value={formNotes.kpIcfoCount} />
              ) : (
                <label className="grid gap-1 text-sm">
                  <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">{"Darabsz\u00e1m"}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={formNotes.kpIcfoCount}
                      onChange={(event) =>
                        updateField(
                          "notes",
                          serializeFormNotes({
                            receiptMonth: formNotes.receiptMonth,
                            receiptDay: formNotes.receiptDay,
                            eu200Count: formNotes.eu200Count,
                            kpIcfoCount: event.target.value.replace(/\D/g, "")
                          })
                        )
                      }
                      className="w-full border border-slate-300 px-3 py-2 text-sm"
                    />
                    <span className="shrink-0 text-sm font-medium text-ink">db</span>
                  </div>
                </label>
              )}
            </PaperCell>
            <PaperLabel className="min-h-[96px]">{"Elv\u00e9gzett E\u00dc_200:"}</PaperLabel>
            <PaperCell className="min-h-[96px]">
              {printStaticMode ? (
                <StaticCountField value={formNotes.eu200Count} />
              ) : (
                <label className="grid gap-1 text-sm">
                  <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">{"Darabsz\u00e1m"}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={formNotes.eu200Count}
                      onChange={(event) =>
                        updateField(
                          "notes",
                          serializeFormNotes({
                            receiptMonth: formNotes.receiptMonth,
                            receiptDay: formNotes.receiptDay,
                            eu200Count: event.target.value.replace(/\D/g, ""),
                            kpIcfoCount: formNotes.kpIcfoCount
                          })
                        )
                      }
                      className="w-full border border-slate-300 px-3 py-2 text-sm"
                    />
                    <span className="shrink-0 text-sm font-medium text-ink">db</span>
                  </div>
                </label>
              )}
            </PaperCell>
          </PaperRow>

          <PaperRow className="md:grid-cols-[220px_minmax(0,1fr)_185px_minmax(0,0.88fr)]">
            <PaperLabel className="min-h-[184px]">{"Igazol\u00e1st \u00e1tvette"}</PaperLabel>
            <PaperCell error={fieldErrors.department} className="min-h-[184px]">
              {printStaticMode ? (
                <StaticTextareaValue value={values.department ?? ""} />
              ) : (
                <input
                  value={values.department ?? ""}
                  onChange={(event) => updateField("department", event.target.value)}
                  className="w-full border-0 bg-transparent px-0 py-2 text-sm focus:outline-none"
                />
              )}
            </PaperCell>
            <PaperLabel className="min-h-[184px]">{"Igazol\u00e1s \u00e1tv\u00e9tel\u00e9nek ideje:"}</PaperLabel>
            <PaperCell className="min-h-[184px]">
              {printStaticMode ? (
                <StaticReceiptDate month={formNotes.receiptMonth} day={formNotes.receiptDay} />
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm">
                    <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">{"H\u00f3nap"}</span>
                    <select
                      value={formNotes.receiptMonth}
                      onChange={(event) => {
                        const nextMonth = event.target.value;
                        const nextDayOptions = getDayOptionsForMonth(nextMonth, values.inspectionDate);
                        const normalizedDay = nextDayOptions.includes(formNotes.receiptDay) ? formNotes.receiptDay : "";

                        updateField(
                          "notes",
                          serializeFormNotes({
                            receiptMonth: nextMonth,
                            receiptDay: normalizedDay,
                            eu200Count: formNotes.eu200Count,
                            kpIcfoCount: formNotes.kpIcfoCount
                          })
                        );
                      }}
                      className="border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">{"V\u00e1lasszon h\u00f3napot"}</option>
                      {monthOptions.map((month) => (
                        <option key={month} value={month}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">
                    <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">Nap</span>
                    <select
                      value={formNotes.receiptDay}
                      onChange={(event) =>
                        updateField(
                          "notes",
                          serializeFormNotes({
                            receiptMonth: formNotes.receiptMonth,
                            receiptDay: event.target.value,
                            eu200Count: formNotes.eu200Count,
                            kpIcfoCount: formNotes.kpIcfoCount
                          })
                        )
                      }
                      className="border border-slate-300 bg-white px-3 py-2 text-sm"
                      disabled={!formNotes.receiptMonth}
                    >
                      <option value="">{"V\u00e1lasszon napot"}</option>
                      {receiptDayOptions.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </PaperCell>
          </PaperRow>
          </div>
          <div className="relative box-border w-[210px] shrink-0 border-l border-slate-300">
            <div className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-slate-100" />
            <div className="relative z-10 pr-4">
              <TopGridLabel className="border-r-0 border-b border-slate-300">Járműazonosító</TopGridLabel>
              <VehicleIdentifierColumn
                items={normalizeChecklistItems(values.checklistItems)}
                onChange={updateVehicleIdentifier}
                readOnly={printStaticMode}
              />
            </div>
          </div>
        </div>
        <div className="h-4 border-t border-slate-300 bg-slate-100" />
      </section>

      {!readOnly && error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p>
      ) : null}

      {showActions ? (
        <div className="flex flex-wrap items-center gap-3 print-hidden">
          <button
            type="submit"
            disabled={isSaving || readOnly}
            className="rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:bg-accentDark disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSaving ? "Mentés..." : mode === "edit" ? "Űrlap frissítése" : "Űrlap mentése"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-medium text-ink transition hover:bg-white"
          >
            Mégse
          </button>
        </div>
      ) : null}
    </form>
  );
}

function getFirstFieldError(fieldErrors: ErrorMap) {
  for (const value of Object.values(fieldErrors)) {
    if (Array.isArray(value) && value.length > 0) {
      return value[0];
    }

    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  return null;
}

function normalizeFormValues(input: FormSubmissionInput | FormSubmissionRecord): FormSubmissionInput {
  return {
    ...emptyForm,
    ...input,
    checklistItems: normalizeChecklistItems(input.checklistItems)
  };
}

function normalizeChecklistItems(items?: ChecklistItem[]) {
  return vehicleIdentifierLabels.map((label, index) => ({
    label,
    value: items?.[index]?.value ?? ""
  }));
}

function StaticInlineValue({
  value,
  className = ""
}: {
  value?: string;
  className?: string;
}) {
  return <div className={`w-full border border-slate-300 bg-white px-3 py-2 text-sm ${className}`}>{value || "\u00a0"}</div>;
}

function StaticTopGridValue({
  value,
  trailing,
  className = ""
}: {
  value?: string;
  trailing?: string;
  className?: string;
}) {
  return (
    <div className={`flex w-full items-center gap-2 py-2 text-sm ${className}`}>
      <span className="min-w-0 flex-1">{value || "\u00a0"}</span>
      {trailing ? <span className="text-xs text-steel">{trailing}</span> : null}
    </div>
  );
}

function StaticAssetWorkers({
  workers
}: {
  workers: AssetWorkers;
}) {
  return (
    <div className="grid grid-cols-2 divide-x divide-slate-300 border border-slate-300 bg-white">
      <div className="grid gap-1 px-2 py-1">
        <span className="text-[10px] font-semibold text-steel">1. munkavállaló</span>
        <span className="min-h-[20px] text-sm leading-tight">{workers.firstWorker || "\u00a0"}</span>
      </div>
      <div className="grid gap-1 px-2 py-1">
        <span className="text-[10px] font-semibold text-steel">2. munkavállaló</span>
        <span className="min-h-[20px] text-sm leading-tight">{workers.secondWorker || "\u00a0"}</span>
      </div>
    </div>
  );
}

function StaticCheckLine({
  label,
  checked
}: {
  label: string;
  checked: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink">
      <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-slate-400 bg-white text-[10px]">
        {checked ? "✓" : ""}
      </span>
      <span>{label}</span>
    </span>
  );
}

function StaticTextareaValue({
  value
}: {
  value?: string;
}) {
  return <div className="min-h-[88px] w-full whitespace-pre-wrap py-2 text-sm">{value || "\u00a0"}</div>;
}

function StaticCountField({
  value
}: {
  value?: string;
}) {
  return (
    <div className="grid gap-1 text-sm">
      <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">{"Darabsz\u00e1m"}</span>
      <div className="flex items-center gap-2">
        <StaticInlineValue value={value} className="py-2" />
        <span className="shrink-0 text-sm font-medium text-ink">db</span>
      </div>
    </div>
  );
}

function StaticReceiptDate({
  month,
  day
}: {
  month?: string;
  day?: string;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="grid gap-1 text-sm">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">{"H\u00f3nap"}</span>
        <StaticInlineValue value={month} />
      </div>
      <div className="grid gap-1 text-sm">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">Nap</span>
        <StaticInlineValue value={day} />
      </div>
    </div>
  );
}

function StaticSignaturePreview({
  value,
  compact = false
}: {
  value?: string;
  compact?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-slate-300 bg-white">
      {value?.startsWith("data:image") ? (
        <img
          src={value}
          alt="Aláírás"
          className={`w-full object-contain ${compact ? "h-[72px]" : "h-[110px]"}`}
        />
      ) : (
        <div
          className={`flex w-full items-center px-4 text-sm italic text-steel ${compact ? "h-[72px]" : "h-[110px]"}`}
        >
          Rajzolja ide az aláírást
        </div>
      )}
    </div>
  );
}

function TopGridLabel({
  children,
  className = ""
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center border-r border-b border-slate-300 bg-slate-100 px-4 py-2 text-sm font-semibold text-ink ${className}`}>
      {children}
    </div>
  );
}

function TopGridValue({
  children,
  error,
  className = ""
}: {
  children: React.ReactNode;
  error?: string | string[];
  className?: string;
}) {
  const errorText = Array.isArray(error) ? error[0] : error;
  return (
    <div className={`flex items-center border-r border-b border-slate-300 px-4 py-2 ${className}`}>
      {children}
      {errorText ? <p className="pt-1 text-xs text-danger">{errorText}</p> : null}
    </div>
  );
}

function VehicleIdentifierColumn({
  items,
  onChange,
  readOnly = false
}: {
  items: ChecklistItem[];
  onChange: (index: number, value: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="grid h-full divide-y divide-slate-300 overflow-visible">
      {items.map((item, index) => (
        <VehicleIdentifierField
          key={item.label}
          index={index}
          item={item}
          totalItems={items.length}
          readOnly={readOnly}
          onChange={(value) => onChange(index, value)}
        />
      ))}
    </div>
  );
}

function VehicleIdentifierField({
  index,
  item,
  totalItems,
  readOnly,
  onChange
}: {
  index: number;
  item: ChecklistItem;
  totalItems: number;
  readOnly: boolean;
  onChange: (value: string) => void;
}) {
  if (index === totalItems - 2) {
    return <LineCleaningCountBox value={item.value} onChange={onChange} readOnly={readOnly} />;
  }

  if (index === totalItems - 1) {
    return <InspectorSignatureBox value={item.value} onChange={onChange} readOnly={readOnly} />;
  }

  return <VehicleIdentifierBox value={item.value} onChange={onChange} readOnly={readOnly} />;
}

function VehicleIdentifierBox({
  value,
  readOnly,
  onChange
}: {
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative grid min-h-[42px] gap-1 overflow-hidden px-1.5 pb-6 pt-1.5">
      <span className="text-[8px] font-semibold uppercase tracking-[0.08em] text-steel">
        Járműazonosító
      </span>
      {readOnly ? (
        <span className="min-h-[14px] text-xs leading-tight">{value || "\u00a0"}</span>
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-[14px] w-full border-0 bg-transparent px-0 text-xs leading-tight focus:outline-none"
        />
      )}
      <span className="absolute bottom-1 left-1.5 inline-flex h-4 min-w-6 items-center justify-center border border-slate-400 bg-white px-1 text-[8px] font-semibold text-ink">
        EÜ
      </span>
      <span className="absolute bottom-1 right-1.5 inline-flex h-4 min-w-6 items-center justify-center border border-slate-400 bg-white px-1 text-[8px] font-semibold text-ink">
        KP
      </span>
    </div>
  );
}

function LineCleaningCountBox({
  value,
  readOnly,
  onChange
}: {
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative min-h-[44px] px-1.5 pb-2 pt-4">
      <span className="absolute left-1.5 top-1 text-[8px] font-semibold text-steel">
        Elvégzett Vonali tisztítás (db)
      </span>
      {readOnly ? (
        <span className="block min-h-[18px] text-xs leading-tight">{value || "\u00a0"}</span>
      ) : (
        <input
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
          className="h-full min-h-[18px] w-full border-0 bg-transparent px-0 text-xs leading-tight focus:outline-none"
        />
      )}
    </div>
  );
}

function InspectorSignatureBox({
  value,
  readOnly = false,
  onChange
}: {
  value: string;
  readOnly?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="overflow-hidden px-1.5 py-2">
      <div className="grid gap-1">
        <span className="text-[8px] font-semibold text-steel">Tisztítást ellenőrző személy aláírása:</span>
        {readOnly ? (
          <StaticSignaturePreview value={value} compact />
        ) : (
          <SignaturePad value={value} onChange={onChange} showHelperText={false} compact />
        )}
        {!readOnly ? <div className="flex items-center justify-between gap-2">
          <span className="min-w-0 flex-1 text-[8px] text-steel">Egérrel vagy érintéssel aláírható.</span>
          <button
            type="button"
            onClick={() => onChange("")}
            className="shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-[8px] font-medium text-ink transition hover:bg-slate-50"
          >
            Törlés
          </button>
        </div> : null}
      </div>
    </div>
  );
}

function PaperRow({
  children,
  className = "md:grid-cols-[220px_1fr_220px_1fr]"
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`form-paper-row grid ${className}`}>{children}</div>;
}

function PaperLabel({
  children,
  className = ""
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`border-r border-slate-300 bg-slate-100 px-4 py-3 text-sm font-semibold text-ink ${className}`}>{children}</div>
  );
}

function PaperCell({
  children,
  error,
  className = ""
}: {
  children?: React.ReactNode;
  error?: string | string[];
  className?: string;
}) {
  const errorText = Array.isArray(error) ? error[0] : error;
  return (
    <div className={`px-4 py-2 ${className}`}>
      {children}
      {errorText ? <p className="pt-1 text-xs text-danger">{errorText}</p> : null}
    </div>
  );
}

function InlineField({
  label,
  error,
  children
}: {
  label: string;
  error?: string | string[];
  children: React.ReactNode;
}) {
  const errorText = Array.isArray(error) ? error[0] : error;
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium text-ink">{label}</span>
      {children}
      {errorText ? <span className="text-xs text-danger">{errorText}</span> : null}
    </label>
  );
}

function CheckLine({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-slate-400 text-accent"
      />
      <span>{label}</span>
    </label>
  );
}

function SmallTextField({
  label,
  value,
  onChange,
  type = "text",
  error
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "time";
  error?: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border border-slate-300 px-3 py-2 text-sm"
      />
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </label>
  );
}

function SignaturePad({
  value,
  onChange,
  showHelperText = true,
  compact = false
}: {
  value: string;
  onChange: (value: string) => void;
  showHelperText?: boolean;
  compact?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const [isEmpty, setIsEmpty] = useState(!value);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;

    if (!canvas || !wrapper) {
      return;
    }

    const ratio = window.devicePixelRatio || 1;
    const width = compact ? wrapper.clientWidth : Math.max(wrapper.clientWidth, 260);
    const height = compact ? 72 : 110;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    context.scale(ratio, ratio);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = 2;
    context.strokeStyle = "#17202a";
    context.clearRect(0, 0, width, height);

    if (value.startsWith("data:image")) {
      const image = new Image();
      image.onload = () => {
        context.clearRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        setIsEmpty(false);
      };
      image.src = value;
    } else {
      setIsEmpty(true);
    }
  }, [value]);

  function getPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;

    if (!canvas) {
      return { x: 0, y: 0 };
    }

    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  function startDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    const { x, y } = getPoint(event);
    drawingRef.current = true;
    canvas.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo(x, y);
  }

  function draw(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) {
      return;
    }

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    const { x, y } = getPoint(event);
    context.lineTo(x, y);
    context.stroke();
    setIsEmpty(false);
  }

  function finishDrawing() {
    if (!drawingRef.current) {
      return;
    }

    drawingRef.current = false;
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    onChange(canvas.toDataURL("image/png"));
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
    onChange("");
  }

  return (
    <div ref={wrapperRef} className="space-y-2">
      <div className="relative rounded-md border border-slate-300 bg-white">
        <canvas
          ref={canvasRef}
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={finishDrawing}
          onPointerLeave={finishDrawing}
          className="block w-full cursor-crosshair touch-none"
        />
        {isEmpty ? (
          <span className="pointer-events-none absolute left-3 top-3 text-sm italic text-slate-400">
            Rajzolja ide az aláírást
          </span>
        ) : null}
      </div>
      {showHelperText ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-steel">Egérrel vagy érintéssel aláírható.</p>
          <button
            type="button"
            onClick={clearSignature}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-slate-50"
          >
            Törlés
          </button>
        </div>
      ) : null}
    </div>
  );
}

function SignatureBundleField({
  employeeId,
  signature,
  readOnly = false,
  onEmployeeIdChange,
  onSignatureChange
}: {
  employeeId: string;
  signature: string;
  readOnly?: boolean;
  onEmployeeIdChange: (value: string) => void;
  onSignatureChange: (value: string) => void;
}) {
  return (
    <div className="space-y-3">
      <label className="grid gap-1">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">Törzsszám *</span>
        {readOnly ? (
          <StaticInlineValue value={employeeId} />
        ) : (
        <input
          type="text"
          inputMode="numeric"
          required
          value={employeeId}
          onChange={(event) => onEmployeeIdChange(event.target.value.replace(/\D/g, ""))}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none"
        />
        )}
      </label>
      <div className="grid gap-1">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-steel">Aláírás *</span>
        {readOnly ? <StaticSignaturePreview value={signature} /> : <SignaturePad value={signature} onChange={onSignatureChange} />}
      </div>
    </div>
  );
}

function parseSignatureBundle(value?: string | null): SignatureBundle {
  if (!value) {
    return {
      employeeId: "",
      signature: ""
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

function serializeSignatureBundle(bundle: SignatureBundle) {
  if (!bundle.employeeId && !bundle.signature) {
    return "";
  }

  return JSON.stringify(bundle);
}

function parseFormNotes(value?: string | null): FormNotesState {
  if (!value) {
    return {
      receiptMonth: "",
      receiptDay: "",
      eu200Count: "",
      kpIcfoCount: ""
    };
  }

  try {
    const parsed = JSON.parse(value) as Partial<FormNotesState>;

    return {
      receiptMonth: typeof parsed.receiptMonth === "string" ? parsed.receiptMonth : "",
      receiptDay: typeof parsed.receiptDay === "string" ? parsed.receiptDay : "",
      eu200Count: typeof parsed.eu200Count === "string" ? parsed.eu200Count : "",
      kpIcfoCount: typeof parsed.kpIcfoCount === "string" ? parsed.kpIcfoCount : ""
    };
  } catch {
    const [receiptMonth = "", receiptDay = ""] = value.split("|");

    return {
      receiptMonth,
      receiptDay,
      eu200Count: "",
      kpIcfoCount: ""
    };
  }
}

function serializeFormNotes(notes: FormNotesState) {
  if (!notes.receiptMonth && !notes.receiptDay && !notes.eu200Count && !notes.kpIcfoCount) {
    return "";
  }

  return JSON.stringify(notes);
}

function parseAssetWorkers(value?: string | null): AssetWorkers {
  if (!value) {
    return {
      firstWorker: "",
      secondWorker: ""
    };
  }

  const [firstWorker = "", secondWorker = ""] = value.split(" | ");

  return {
    firstWorker,
    secondWorker
  };
}

function serializeAssetWorkers(workers: AssetWorkers) {
  const firstWorker = workers.firstWorker.trim();
  const secondWorker = workers.secondWorker.trim();

  if (!firstWorker && !secondWorker) {
    return "";
  }

  if (!secondWorker) {
    return firstWorker;
  }

  return `${firstWorker} | ${secondWorker}`;
}

function formatInspectionDateForDisplay(value: string) {
  if (!value) {
    return "";
  }

  return value.replace(/-/g, ".");
}

function formatInspectionDateInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  const year = digits.slice(0, 4);
  const month = digits.slice(4, 6);
  const day = digits.slice(6, 8);

  return [year, month, day].filter(Boolean).join(".");
}

function parseInspectionDateFromDisplay(value: string) {
  const [year = "", month = "", day = ""] = value.split(".");

  if (year.length !== 4 || month.length !== 2 || day.length !== 2) {
    return "";
  }

  return `${year}-${month}-${day}`;
}

function getDayOptionsForMonth(month: string, inspectionDate?: string) {
  const maxDay = getMaxDayForMonth(month, inspectionDate);

  if (!maxDay) {
    return [];
  }

  return Array.from({ length: maxDay }, (_, index) => String(index + 1));
}

function getMaxDayForMonth(month: string, inspectionDate?: string) {
  if (month === "február" && isLeapYearFromDate(inspectionDate)) {
    return 29;
  }

  return monthDayLimits[month] ?? 0;
}

function isLeapYearFromDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const year = Number(value.slice(0, 4));

  if (!Number.isInteger(year)) {
    return false;
  }

  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
