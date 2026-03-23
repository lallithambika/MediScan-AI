import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { supabase } from "../lib/supabase"
import { computeAllergyAssessment, computeExpiryRisk } from "../lib/alerts"
import {
  addUserAllergy,
  deleteUserAllergy,
  fetchUserAllergies,
  updateUserAllergy,
} from "../lib/allergyService"
import { parsePrescription } from "../lib/prescriptionParser"
import { validateMedicine } from "../lib/medicineDataset"
import { extractTextFromFile } from "../lib/ocr"
import {
  fetchPrescriptionHistory,
  savePrescription,
  updatePrescriptionMedicines,
  uploadPrescriptionImage,
} from "../lib/prescriptionService"
import {
  loadLatestPrescription,
  loadLocalAllergies,
  loadPrescriptionHistory as loadLocalPrescriptionHistory,
  saveLatestPrescription,
  saveLocalAllergies,
  savePrescriptionHistory,
} from "../lib/storageUtils"
import type { AllergySeverity, MediScanState, Medicine, Prescription } from "../lib/types"
import {
  calculateAdherencePercentage,
  calculateStreak,
  markDoseTaken as markDoseTakenUtil,
  markDoseSkipped as markDoseSkippedUtil,
  markDoseReset as markDoseResetUtil,
} from "../lib/adherenceUtils"
import { dismissAlert, getCurrentAlerts } from "../lib/alertsManager"
import { getLabAlerts, dismissLabAlert } from "../lib/labAlerts"
import { collectActiveMedicines, detectDrugConflicts } from "../lib/drugConflicts"
import { addTimelineRecord, fetchTimelineRecords } from "../lib/recordService"
import { addLabTests, createLabReport, fetchLabData, parseLabReportWithApi } from "../lib/labReportService"
import { detectUploadType } from "../lib/fileUploadValidator"
import { parseLabXlsx } from "../lib/labXlsxParser"
import { frequencyToSchedule } from "../lib/scheduleUtils"

const initialState: MediScanState = {
  isLoading: false,
  error: null,
  currentPrescription: null,
  history: [],
  labReports: [],
  labTests: [],
  labAlerts: [],
  conflicts: [],
  userAllergies: [],
  allergyProfiles: [],
  alerts: [],
}

export function useMediScan(userId?: string) {
  const [state, setState] = useState<MediScanState>(() => ({
    ...initialState,
    currentPrescription: loadLatestPrescription(),
    history: loadLocalPrescriptionHistory(),
  }))
  const [progress, setProgress] = useState(0)
  const isSettingUpRealtime = useRef(false)

  const scanPrescription = useCallback(async (file: File, shouldUploadImage: boolean) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }))
    setProgress(0)
    try {
      const ocr = await extractTextFromFile(file, setProgress)
      if (!ocr.text.trim() || ocr.text.trim().length < 20) {
        throw new Error("Could not extract text clearly. Please upload a clearer image or add manually.")
      }
      
      // Use new prescriptionParser for structured parsing
      const prescriptionData = parsePrescription(ocr.text)
      
      // If no medicines were extracted, still capture OCR text (user can add manually)
      if (!prescriptionData.medicines.length) {
        console.info("No medicines detected in parsed prescription. Saving raw OCR for manual entry.")
      } else {
        console.info(`Found ${prescriptionData.medicines.length} medicines:`, prescriptionData.medicines.map(m => m.name))
      }
      
      // Validate each medicine and convert to Medicine objects
      const validatedMedicines: Medicine[] = prescriptionData.medicines.map((med) => {
        const validation = validateMedicine(med.name)
        
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: validation.medicine?.name || med.name,
          normalizedName: med.name.toLowerCase(),
          dosage: med.dosage,
          frequency: med.frequency,
          schedule: frequencyToSchedule(med.frequency),
          verificationStatus: validation.status,
          riskLevel: "safe",
          validationSource: validation.source,
          validationConfidenceScore: validation.confidence,
          notes:
            validation.status !== "verified"
              ? `Medicine validation: ${validation.status} (${validation.confidence}% confidence)`
              : undefined,
        }
      })

      console.info(`Validated ${validatedMedicines.length} medicines:`, validatedMedicines.map(m => ({ name: m.name, status: m.verificationStatus })))

      const allergyProfiles = state.allergyProfiles
      const riskAwareMedicines = validatedMedicines.map((medicine) => {
        const assessment = computeAllergyAssessment(medicine, allergyProfiles)
        return {
          ...medicine,
          riskLevel: assessment.riskLevel,
          matchedAllergy: assessment.matchedAllergy,
          allergySeverity: assessment.allergySeverity,
          alternativeSuggestion: assessment.alternativeSuggestion,
        }
      })

      console.info(`Risk-aware medicines: ${riskAwareMedicines.length}`, riskAwareMedicines.map(m => m.name))

      let imageUrl: string | undefined = undefined
      let storageWarning: string | null = null
      if (shouldUploadImage) {
        try {
          imageUrl = await uploadPrescriptionImage(file)
        } catch (error) {
          storageWarning =
            error instanceof Error ? error.message : "Image upload failed. Continuing without image."
        }
      }

      const localPrescription: Prescription = {
        id: `local-${Date.now()}`,
        uploadDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        rawText: ocr.text,
        extractedText: prescriptionData.rawText,
        doctorName: prescriptionData.doctorName,
        patientName: prescriptionData.patientName,
        medicines: riskAwareMedicines,
        imageUrl,
        confidenceScore: ocr.confidence ?? 75,
        ocrSource: ocr.source, // "HuggingFace", "GoogleVision", "TextExtraction", "Local-Tesseract"
      }

      let persistedPrescription = localPrescription
      let saveWarning: string | null = null
      try {
        const savedPrescription = await savePrescription({
          extractedText: prescriptionData.rawText,
          medicines: riskAwareMedicines,
          imageUrl,
        })
        console.info("Saved prescription from DB:", {
          id: savedPrescription.id,
          medicinesCount: savedPrescription.medicines?.length || 0,
          medicines: savedPrescription.medicines?.map(m => m.name) || []
        })
        persistedPrescription = {
          ...savedPrescription,
          rawText: ocr.text,
          doctorName: prescriptionData.doctorName,
          patientName: prescriptionData.patientName,
          confidenceScore: ocr.confidence ?? 75,
        }
        console.info("Final persisted prescription:", {
          id: persistedPrescription.id,
          medicinesCount: persistedPrescription.medicines?.length || 0,
          medicines: persistedPrescription.medicines?.map(m => m.name) || []
        })
        if (userId) {
          void addTimelineRecord({
            userId,
            recordType: "prescription",
            referenceId: persistedPrescription.id,
            meta: { medicines: persistedPrescription.medicines.length },
          })
        }
      } catch (error) {
        saveWarning = error instanceof Error ? error.message : "Cloud save failed. Stored locally."
      }

      setState((prev) => {
        console.info("Setting state with new prescription:", {
          id: persistedPrescription.id,
          medicinesCount: persistedPrescription.medicines?.length || 0,
          medicines: persistedPrescription.medicines?.map(m => m.name) || []
        })
        const nextHistory = [persistedPrescription, ...prev.history.filter((item) => item.id !== persistedPrescription.id)]
        saveLatestPrescription(persistedPrescription)
        savePrescriptionHistory(nextHistory)
        return {
          ...prev,
          isLoading: false,
          currentPrescription: persistedPrescription,
          history: nextHistory,
          error: storageWarning ?? saveWarning ?? null,
        }
      })
      setProgress(0)
    } catch (error) {
      setState((prev) => {
        const failedRecord: Prescription = {
          id: `failed-${Date.now()}`,
          createdAt: new Date().toISOString(),
          extractedText: "",
          medicines: [],
        }
        const nextHistory = [failedRecord, ...prev.history]
        savePrescriptionHistory(nextHistory)
        return {
          ...prev,
          isLoading: false,
          history: nextHistory,
          error: sanitizeErrorMessage(error instanceof Error ? error.message : "Unexpected scan failure."),
        }
      })
      setProgress(0)
    }
  }, [state.allergyProfiles, userId])

  const setAllergies = useCallback((input: string[]) => {
    setState((prev) => {
      if (!prev.currentPrescription) return { ...prev, userAllergies: input }
      const medicines = prev.currentPrescription.medicines.map((medicine) => ({
        ...medicine,
        ...computeAllergyAssessment(
          medicine,
          input.map((allergy, index) => ({
            id: `local-${index}`,
            userId: userId ?? "local",
            allergy,
            severity: "medium",
            createdAt: new Date().toISOString(),
          })),
        ),
      }))
      return {
        ...prev,
        userAllergies: input,
        currentPrescription: { ...prev.currentPrescription, medicines },
      }
    })
  }, [userId])

  const loadAllergies = useCallback(async () => {
    if (!userId) {
      const local = loadLocalAllergies()
      setState((prev) => ({
        ...prev,
        allergyProfiles: local.map((item, index) => ({
          id: `local-${index}`,
          userId: "local",
          allergy: item.allergy,
          severity: item.severity as AllergySeverity,
          createdAt: new Date().toISOString(),
        })),
        userAllergies: local.map((item) => item.allergy),
      }))
      return
    }
    try {
      const allergyProfiles = await fetchUserAllergies(userId)
      saveLocalAllergies(allergyProfiles.map((item) => ({ allergy: item.allergy, severity: item.severity })))
      setState((prev) => ({
        ...prev,
        allergyProfiles,
        userAllergies: allergyProfiles.map((item) => item.allergy),
      }))
    } catch (error) {
      const local = loadLocalAllergies()
      setState((prev) => ({
        ...prev,
        allergyProfiles: local.map((item, index) => ({
          id: `local-${index}`,
          userId: userId ?? "local",
          allergy: item.allergy,
          severity: item.severity as AllergySeverity,
          createdAt: new Date().toISOString(),
        })),
        userAllergies: local.map((item) => item.allergy),
        // Keep app usable silently when allergy service is temporarily unavailable.
        error: prev.error,
      }))
    }
  }, [userId])

  const addAllergyProfile = useCallback(
    async (allergy: string, severity: AllergySeverity) => {
      if (!userId) return
      try {
        const created = await addUserAllergy(userId, allergy.trim().toLowerCase(), severity)
        setState((prev) => {
          const allergyProfiles = [created, ...prev.allergyProfiles]
          saveLocalAllergies(allergyProfiles.map((item) => ({ allergy: item.allergy, severity: item.severity })))
          return {
            ...prev,
            allergyProfiles,
            userAllergies: allergyProfiles.map((item) => item.allergy),
          }
        })
      } catch (error) {
        // Graceful degradation: Save to local storage only, don't show error
        setState((prev) => {
          const fallback = [
            {
              id: `local-${Date.now()}`,
              userId: userId ?? "local",
              allergy: allergy.trim().toLowerCase(),
              severity,
              createdAt: new Date().toISOString(),
            },
            ...prev.allergyProfiles,
          ]
          saveLocalAllergies(fallback.map((item) => ({ allergy: item.allergy, severity: item.severity })))
          return {
            ...prev,
            allergyProfiles: fallback,
            userAllergies: fallback.map((item) => item.allergy),
            // Don't show error - fall back to local storage silently
          }
        })
      }
    },
    [userId],
  )

  const editAllergyProfile = useCallback(async (id: string, allergy: string, severity: AllergySeverity) => {
    try {
      const updated = await updateUserAllergy(id, allergy.trim().toLowerCase(), severity)
      setState((prev) => {
        const allergyProfiles = prev.allergyProfiles.map((item) => (item.id === id ? updated : item))
        saveLocalAllergies(allergyProfiles.map((item) => ({ allergy: item.allergy, severity: item.severity })))
        return {
          ...prev,
          allergyProfiles,
          userAllergies: allergyProfiles.map((item) => item.allergy),
        }
      })
    } catch (error) {
      // Graceful degradation: Update local storage only, don't show error
      setState((prev) => {
        const allergyProfiles = prev.allergyProfiles.map((item) => 
          item.id === id 
            ? { ...item, allergy: allergy.trim().toLowerCase(), severity }
            : item
        )
        saveLocalAllergies(allergyProfiles.map((item) => ({ allergy: item.allergy, severity: item.severity })))
        return {
          ...prev,
          allergyProfiles,
          userAllergies: allergyProfiles.map((item) => item.allergy),
        }
      })
    }
  }, [])

  const removeAllergyProfile = useCallback(async (id: string) => {
    try {
      await deleteUserAllergy(id)
      setState((prev) => {
        const allergyProfiles = prev.allergyProfiles.filter((item) => item.id !== id)
        saveLocalAllergies(allergyProfiles.map((item) => ({ allergy: item.allergy, severity: item.severity })))
        return {
          ...prev,
          allergyProfiles,
          userAllergies: allergyProfiles.map((item) => item.allergy),
        }
      })
    } catch (error) {
      // Graceful degradation: Remove from local storage, don't show error
      setState((prev) => {
        const allergyProfiles = prev.allergyProfiles.filter((item) => item.id !== id)
        saveLocalAllergies(allergyProfiles.map((item) => ({ allergy: item.allergy, severity: item.severity })))
        return {
          ...prev,
          allergyProfiles,
          userAllergies: allergyProfiles.map((item) => item.allergy),
        }
      })
    }
  }, [])

  const setMedicineExpiry = useCallback((medicineId: string, expiryDate: string | null | undefined) => {
    setState((prev) => {
      if (!prev.currentPrescription) return prev
      const medicines = prev.currentPrescription.medicines.map((medicine) => {
        if (medicine.id !== medicineId) return medicine
        return {
          ...medicine,
          expiryDate: expiryDate || undefined,
          riskLevel: computeExpiryRisk(expiryDate || undefined),
        }
      })
      const updated = { ...prev.currentPrescription, medicines }
      saveLatestPrescription(updated)
      if (!updated.id.startsWith("local-") && !updated.id.startsWith("manual-") && !updated.id.startsWith("failed-")) {
        void updatePrescriptionMedicines(updated.id, updated.medicines)
      }
      return {
        ...prev,
        currentPrescription: updated,
      }
    })
  }, [])

  const loadPrescriptionHistory = useCallback(async () => {
    try {
      const history = await fetchPrescriptionHistory()
      setState((prev) => {
        savePrescriptionHistory(history)
        return { ...prev, history }
      })
    } catch (error) {
      setState((prev) => ({
        ...prev,
        history: prev.history.length ? prev.history : loadLocalPrescriptionHistory(),
        error: error instanceof Error ? error.message : "Failed to fetch history. Showing local data.",
      }))
    }
  }, [])

  const ingestLabReport = useCallback(async (file: File) => {
    if (!userId) {
      setState((prev) => ({ ...prev, error: "Please sign in to upload lab reports." }))
      return
    }
    setState((prev) => ({ ...prev, isLoading: true, error: null }))
    setProgress(0.1)
    try {
      const uploadType = detectUploadType(file)
      if (uploadType === "unknown") {
        throw new Error("Unsupported lab file type.")
      }
      const sourceType = uploadType === "xlsx" ? "xlsx" : uploadType
      const report = await createLabReport({
        userId,
        sourceType,
        fileName: file.name,
      })
      let tests: Array<{ test_name: string; value: number | null; unit: string | null; date: string | null }> = []
      if (uploadType === "xlsx") {
        tests = await parseLabXlsx(file)
      } else {
        const ocr = await extractTextFromFile(file, setProgress)
        tests = await parseLabReportWithApi(ocr.text)
      }
      if (!tests.length) {
        throw new Error("No lab values detected. Please upload a clearer report or try XLSX format.")
      }
      const savedTests = await addLabTests(report.id, userId, tests)
      await addTimelineRecord({
        userId,
        recordType: "lab_report",
        referenceId: report.id,
        meta: { tests: savedTests.length, sourceType },
      })
      setState((prev) => {
        const newLabAlerts = getLabAlerts(savedTests, prev.labAlerts)
        return {
          ...prev,
          isLoading: false,
          labReports: [report, ...prev.labReports],
          labTests: [...savedTests, ...prev.labTests],
          labAlerts: [...newLabAlerts, ...prev.labAlerts.filter((a) => !a.dismissed)],
          error: `Processed ${savedTests.length} lab test${savedTests.length !== 1 ? "s" : ""}.`,
        }
      })
      setProgress(0)
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: sanitizeErrorMessage(error instanceof Error ? error.message : "Failed to ingest lab report."),
      }))
      setProgress(0)
    }
  }, [userId])

  const loadLabRecords = useCallback(async () => {
    if (!userId) return
    try {
      const data = await fetchLabData(userId)
      setState((prev) => {
        const newLabAlerts = getLabAlerts(data.tests, prev.labAlerts)
        return {
          ...prev,
          labReports: data.reports,
          labTests: data.tests,
          labAlerts: [...newLabAlerts, ...prev.labAlerts.filter((a) => !a.dismissed)],
        }
      })
    } catch {
      // Keep UI available without lab backend.
    }
  }, [userId])

  const loadTimeline = useCallback(async (filters?: {
    type?: "prescription" | "lab_report" | "schedule"
    startDate?: string
    endDate?: string
    q?: string
  }) => {
    if (!userId) return []
    try {
      return await fetchTimelineRecords(userId, filters)
    } catch {
      return []
    }
  }, [userId])

  useEffect(() => {
    void loadPrescriptionHistory()
  }, [loadPrescriptionHistory])

  useEffect(() => {
    void loadAllergies()
  }, [loadAllergies])

  useEffect(() => {
    void loadLabRecords()
  }, [loadLabRecords])

  // Set up Supabase Realtime subscriptions
  useEffect(() => {
    if (!userId || isSettingUpRealtime.current) return
    isSettingUpRealtime.current = true

    console.log("Setting up Supabase Realtime for user:", userId)

    // Subscribe to prescriptions table
    const prescriptionsChannel = supabase
      .channel(`user-prescriptions-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "prescriptions",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log("Realtime prescription change:", payload.eventType)
          // Simply reload history when a change happens to stay in sync
          void loadPrescriptionHistory()
        }
      )
      .subscribe()

    // Subscribe to allergies/user_allergies
    // We try both as per the service logic
    const allergiesChannel = supabase
      .channel(`user-allergies-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_allergies",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          console.log("Realtime allergy change")
          void loadAllergies()
        }
      )
      .subscribe()

    return () => {
      console.log("Cleaning up Supabase Realtime")
      void supabase.removeChannel(prescriptionsChannel)
      void supabase.removeChannel(allergiesChannel)
      isSettingUpRealtime.current = false
    }
  }, [userId, loadPrescriptionHistory, loadAllergies])

  useEffect(() => {
    setState((prev) => {
      if (!prev.currentPrescription) return prev
      const medicines = prev.currentPrescription.medicines.map((medicine) => {
        const assessment = computeAllergyAssessment(medicine, prev.allergyProfiles)
        return {
          ...medicine,
          riskLevel: assessment.riskLevel,
          matchedAllergy: assessment.matchedAllergy,
          allergySeverity: assessment.allergySeverity,
          alternativeSuggestion: assessment.alternativeSuggestion,
        }
      })
      return {
        ...prev,
        currentPrescription: { ...prev.currentPrescription, medicines },
      }
    })
  }, [state.allergyProfiles])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  const setErrorMessage = useCallback((message: string) => {
    setState((prev) => ({ ...prev, error: sanitizeErrorMessage(message) }))
  }, [])

  /**
   * Add a manually entered medicine to current prescription
   */
  const addManualMedicine = useCallback((medicine: Medicine) => {
    setState((prev) => {
      if (!prev.currentPrescription) {
        // Create new prescription if none exists
        const newPrescription: Prescription = {
          id: `manual-${Date.now()}`,
          createdAt: new Date().toISOString(),
          extractedText: "",
          medicines: [medicine],
        }
        saveLatestPrescription(newPrescription)
        return { ...prev, currentPrescription: newPrescription }
      }

      // Add to existing prescription
      const existingMedicineIndex = prev.currentPrescription.medicines.findIndex((m) => m.id === medicine.id)
      const medicines =
        existingMedicineIndex >= 0
          ? prev.currentPrescription.medicines.map((m, idx) => (idx === existingMedicineIndex ? medicine : m))
          : [...prev.currentPrescription.medicines, medicine]

      const updated = { ...prev.currentPrescription, medicines }
      saveLatestPrescription(updated)

      return { ...prev, currentPrescription: updated }
    })
  }, [])

  /**
   * Remove a medicine from current prescription
   */
  const removeMedicine = useCallback((medicineId: string) => {
    setState((prev) => {
      if (!prev.currentPrescription) return prev

      const medicines = prev.currentPrescription.medicines.filter((m) => m.id !== medicineId)
      const updated = { ...prev.currentPrescription, medicines }
      saveLatestPrescription(updated)

      return { ...prev, currentPrescription: updated }
    })
  }, [])

  /**
   * Mark a dose as taken
   */
  const markDoseTaken = useCallback((medicineId: string, timeSlot: "morning" | "afternoon" | "night", date: string) => {
    setState((prev) => {
      if (!prev.currentPrescription) return prev

      const medicines = prev.currentPrescription.medicines.map((medicine) => {
        if (medicine.id !== medicineId) return medicine

        const updatedRecords = markDoseTakenUtil(medicine.doseRecords, date, timeSlot)
        const adherencePercentage = calculateAdherencePercentage(medicine.frequency, updatedRecords, medicine.startDate, medicine.duration)
        const streak = calculateStreak(medicine.frequency, updatedRecords, medicine.startDate)

        return {
          ...medicine,
          doseRecords: updatedRecords,
          adherencePercentage,
          streak,
        }
      })

      const updated = { ...prev.currentPrescription, medicines }
      saveLatestPrescription(updated)

      return { ...prev, currentPrescription: updated }
    })
  }, [])

  /**
   * Mark a dose as skipped
   */
  const markDoseSkipped = useCallback((medicineId: string, timeSlot: "morning" | "afternoon" | "night", date: string) => {
    setState((prev) => {
      if (!prev.currentPrescription) return prev

      const medicines = prev.currentPrescription.medicines.map((medicine) => {
        if (medicine.id !== medicineId) return medicine

        const updatedRecords = markDoseSkippedUtil(medicine.doseRecords, date, timeSlot)
        const adherencePercentage = calculateAdherencePercentage(medicine.frequency, updatedRecords, medicine.startDate, medicine.duration)
        const streak = calculateStreak(medicine.frequency, updatedRecords, medicine.startDate)

        return {
          ...medicine,
          doseRecords: updatedRecords,
          adherencePercentage,
          streak,
        }
      })

      const updated = { ...prev.currentPrescription, medicines }
      saveLatestPrescription(updated)

      return { ...prev, currentPrescription: updated }
    })
  }, [])

  /**
   * Reset a dose record (clear pending/taken/skipped status)
   */
  const markDoseReset = useCallback((medicineId: string, timeSlot: "morning" | "afternoon" | "night", date: string) => {
    setState((prev) => {
      if (!prev.currentPrescription) return prev

      const medicines = prev.currentPrescription.medicines.map((medicine) => {
        if (medicine.id !== medicineId) return medicine

        const updatedRecords = markDoseResetUtil(medicine.doseRecords, date, timeSlot)
        const adherencePercentage = calculateAdherencePercentage(medicine.frequency, updatedRecords, medicine.startDate, medicine.duration)
        const streak = calculateStreak(medicine.frequency, updatedRecords, medicine.startDate)

        return {
          ...medicine,
          doseRecords: updatedRecords,
          adherencePercentage,
          streak,
        }
      })

      const updated = { ...prev.currentPrescription, medicines }
      saveLatestPrescription(updated)

      return { ...prev, currentPrescription: updated }
    })
  }, [])

  /**
   * Dismiss an alert
   */
  const dismissAlertHandler = useCallback((alertId: string) => {
    setState((prev) => ({
      ...prev,
      alerts: dismissAlert(prev.alerts, alertId),
    }))
  }, [])

  const dismissLabAlertHandler = useCallback((alertId: string) => {
    setState((prev) => ({
      ...prev,
      labAlerts: dismissLabAlert(prev.labAlerts, alertId),
    }))
  }, [])

  /**
   * Refresh active alerts based on current medicines
   */
  const refreshAlerts = useCallback(() => {
    setState((prev) => {
      if (!prev.currentPrescription) return prev

      const newAlerts = getCurrentAlerts(prev.currentPrescription.medicines, prev.alerts)
      const mergedAlerts = [
        ...newAlerts,
        ...prev.alerts.filter((a) => a.dismissed || newAlerts.some((na) => na.id === a.id)),
      ]

      return { ...prev, alerts: mergedAlerts }
    })
  }, [])

  const groupedSchedule = useMemo(() => {
    const items = state.currentPrescription?.medicines ?? []
    return {
      morning: items.filter((item) => item.schedule.includes("morning")),
      afternoon: items.filter((item) => item.schedule.includes("afternoon")),
      night: items.filter((item) => item.schedule.includes("night")),
    }
  }, [state.currentPrescription])

  const conflicts = useMemo(() => {
    const current = state.currentPrescription?.medicines ?? []
    const fromHistory = state.history.flatMap((item) => item.medicines ?? [])
    const active = collectActiveMedicines(current, groupedSchedule.morning.concat(groupedSchedule.afternoon, groupedSchedule.night), fromHistory)
    return detectDrugConflicts(active)
  }, [groupedSchedule, state.currentPrescription, state.history])

  return {
    ...state,
    progress,
    groupedSchedule,
    conflicts,
    scanPrescription,
    setAllergies,
    setMedicineExpiry,
    clearError,
    setErrorMessage,
    loadPrescriptionHistory,
    addManualMedicine,
    removeMedicine,
    markDoseTaken,
    markDoseSkipped,
    markDoseReset,
    dismissAlertHandler,
    refreshAlerts,
    loadAllergies,
    addAllergyProfile,
    editAllergyProfile,
    removeAllergyProfile,
    ingestLabReport,
    loadLabRecords,
    loadTimeline,
    dismissLabAlertHandler,
  }
}

function sanitizeErrorMessage(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes("allerg") || lower.includes("allergies")) {
    return "⚠️ Allergy service unavailable"
  }
  if (
    lower.includes("schema cache") ||
    lower.includes("relation") ||
    lower.includes("row-level security") ||
    lower.includes("permission denied") ||
    lower.includes("violates")
  ) {
    return "⚠️ Service unavailable. Please try again."
  }
  if (lower.includes("lab report")) {
    return "⚠️ Lab processing failed. Please upload a clearer report."
  }
  return message
}

export type UseMediScanReturn = ReturnType<typeof useMediScan>

export type ScheduledGroups = {
  morning: Medicine[]
  afternoon: Medicine[]
  night: Medicine[]
}

export function hasPrescription(prescription: Prescription | null): prescription is Prescription {
  return Boolean(prescription?.medicines?.length)
}
