import { useLocation, useNavigate } from "react-router-dom"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { ChevronLeft, CheckCircle2, AlertCircle, BookOpen, Pill, FileText } from "lucide-react"
import type { Medicine, Prescription } from "../../lib/types"

type LocationState = {
  prescription?: Prescription | null
  selectedMedicine?: Medicine
}

export function TranscribedScreen() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = (location.state ?? {}) as LocationState
  const prescription = state.prescription
  const selectedMedicine = state.selectedMedicine

  if (!prescription) {
    return (
      <div className="space-y-4 pb-20">
        <Card className="text-center space-y-3 py-8 bg-gradient-to-br from-amber-50 to-white">
          <AlertCircle className="h-8 w-8 text-amber-600 mx-auto" />
          <p className="text-sm font-semibold text-amber-900">No prescription data</p>
          <p className="text-xs text-amber-800">Please scan and select a medicine first</p>
        </Card>
        <Button onClick={() => navigate("/upload")} className="w-full">
          Back to Upload
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors duration-200"
        >
          <ChevronLeft className="h-6 w-6 text-slate-700" />
        </button>
        <div className="flex-1 text-center">
          <h1 className="text-xl font-bold text-slate-900">Prescription Details</h1>
          <p className="text-xs text-slate-600 mt-0.5">Review extracted information</p>
        </div>
        <div className="w-10"></div>
      </div>

      {/* Full Extracted Text */}
      <Card className="space-y-3 bg-gradient-to-br from-slate-50 to-white">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-slate-600" />
          <p className="text-sm font-bold text-slate-900">Extracted Text</p>
        </div>
        <div className="p-3 bg-white rounded-lg border border-slate-200 max-h-40 overflow-auto">
          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
            {prescription.rawText ?? prescription.extractedText}
          </p>
        </div>
      </Card>

      {/* Structured Summary */}
      <Card className="space-y-3 bg-gradient-to-br from-blue-50 to-white border-blue-200">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-blue-600" />
          <p className="text-sm font-bold text-blue-900">Prescription Summary</p>
        </div>
        <div className="space-y-2">
          {prescription.doctorName && (
            <div className="p-2.5 bg-white rounded-lg border border-blue-200">
              <p className="text-xs text-slate-600">Doctor</p>
              <p className="text-sm font-medium text-slate-900">{prescription.doctorName}</p>
            </div>
          )}
          {prescription.patientName && (
            <div className="p-2.5 bg-white rounded-lg border border-blue-200">
              <p className="text-xs text-slate-600">Patient</p>
              <p className="text-sm font-medium text-slate-900">{prescription.patientName}</p>
            </div>
          )}
          <div className="p-2.5 bg-white rounded-lg border border-blue-200">
            <p className="text-xs text-slate-600">Medicines Found</p>
            <p className="text-sm font-bold text-blue-700">{prescription.medicines.length} medicine{prescription.medicines.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
      </Card>

      {/* Selected Medicine Highlight */}
      {selectedMedicine && (
        <Card className="space-y-3 bg-gradient-to-br from-emerald-50 to-white border-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <p className="text-sm font-bold text-emerald-900">Selected Medicine</p>
          </div>
          <div className="space-y-2">
            <div className="p-2.5 bg-white rounded-lg border border-emerald-200">
              <p className="text-xs text-slate-600">Medicine</p>
              <p className="text-sm font-bold text-slate-900">{selectedMedicine.name}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 bg-white rounded-lg border border-emerald-200">
                <p className="text-xs text-slate-600">Dosage</p>
                <p className="text-sm font-medium text-slate-900">{selectedMedicine.dosage}</p>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-emerald-200">
                <p className="text-xs text-slate-600">Frequency</p>
                <p className="text-sm font-medium text-slate-900">{selectedMedicine.frequency}</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* All Medicines */}
      {prescription.medicines.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 px-1 flex items-center gap-2">
            <Pill className="h-5 w-5 text-blue-600" />
            All Medicines
          </h3>
          <div className="space-y-2">
            {prescription.medicines.map((medicine) => {
              const isSelected = selectedMedicine?.id === medicine.id
              return (
                <Card
                  key={medicine.id}
                  className={`space-y-2 cursor-pointer transition-all duration-200 ${
                    isSelected
                      ? "bg-blue-50 border-blue-300 ring-1 ring-blue-300"
                      : "hover:shadow-md hover:border-blue-200"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{medicine.name}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{medicine.dosage}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      medicine.verificationStatus === "verified"
                        ? "bg-emerald-100 text-emerald-700"
                        : medicine.verificationStatus === "uncertain"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-700"
                    }`}>
                      {medicine.verificationStatus === "verified" && "✅"}
                      {medicine.verificationStatus === "uncertain" && "⚠️"}
                      {medicine.verificationStatus === "not_found" && "❓"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <span className="font-medium">Schedule:</span> {medicine.frequency}
                  </p>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2 fixed bottom-20 left-0 right-0 px-4">
        <Button
          onClick={() => navigate("/schedule")}
          className="w-full"
        >
          Continue to Schedule
        </Button>
        <Button
          onClick={() => navigate("/results")}
          className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 from-slate-200 to-slate-200 hover:from-slate-300 hover:to-slate-300"
        >
          Back to Results
        </Button>
      </div>
    </div>
  )
}
