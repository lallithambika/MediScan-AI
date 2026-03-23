import { AlertTriangle, User, Stethoscope, Pill, CheckCircle, AlertCircle, XCircle, Eye, EyeOff, Info } from "lucide-react"
import { MedicineCard } from "./MedicineCard"
import { Alert } from "../ui/alert"
import { Card } from "../ui/card"
import type { Medicine, Prescription } from "../../lib/types"
import { useState } from "react"
import { ExpiryDatePicker } from "./ExpiryDatePicker"
import { ConfidenceBreakdown } from "./ConfidenceBreakdown"

type ResultsDisplayProps = {
  prescription: Prescription | null
  onSelectMedicine?: (medicine: Medicine) => void
  onSetExpiry?: (medicineId: string, expiryDate: string | null) => void
}

export function ResultsDisplay({ 
  prescription, 
  onSelectMedicine,
  onSetExpiry 
}: ResultsDisplayProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>('')
  const [showRawText, setShowRawText] = useState(false)
  const [showValidationDetails, setShowValidationDetails] = useState(true)
  
  // Debug logging
  console.info("ResultsDisplay received prescription:", {
    hasPrescription: !!prescription,
    medicinesCount: prescription?.medicines?.length || 0,
    medicines: prescription?.medicines?.map(m => ({ name: m.name, status: m.verificationStatus })) || []
  })
  
  if (!prescription) {
    return (
      <Card className="text-center space-y-3 py-8">
        <div className="text-4xl">📸</div>
        <p className="text-sm font-medium text-slate-700">No prescription scanned yet</p>
        <p className="text-xs text-slate-600">Upload a prescription image or PDF to begin</p>
      </Card>
    )
  }

  const medicines = prescription.medicines ?? []
  const hasAllergyRisk = medicines.some((medicine) => medicine.riskLevel === "allergy_risk")
  
  // Calculate validation statistics
  const verifiedCount = medicines.filter(m => m.verificationStatus === "verified").length
  const uncertainCount = medicines.filter(m => m.verificationStatus === "uncertain").length
  const notFoundCount = medicines.filter(m => m.verificationStatus === "not_found").length

  return (
    <div className="space-y-4">
      {/* Debug info */}
      <div className="p-2 bg-yellow-100 border border-yellow-300 rounded text-xs">
        <strong>Debug:</strong> Prescription ID: {prescription?.id || 'none'}, 
        Medicines: {medicines.length}, 
        Names: {medicines.map(m => m.name).join(', ') || 'none'}
      </div>
      
      {/* Prescription Summary Card */}
      <Card className="space-y-3 bg-gradient-to-br from-blue-50 to-white">
        <p className="text-sm font-bold text-slate-900">Prescription Details</p>
        
        <div className="space-y-2">
          {prescription.doctorName && (
            <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200">
              <Stethoscope className="h-4 w-4 text-slate-600" />
              <div>
                <p className="text-xs text-slate-600">Doctor</p>
                <p className="text-sm font-medium text-slate-900">{prescription.doctorName}</p>
              </div>
            </div>
          )}
          
          {prescription.patientName && (
            <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200">
              <User className="h-4 w-4 text-slate-600" />
              <div>
                <p className="text-xs text-slate-600">Patient</p>
                <p className="text-sm font-medium text-slate-900">{prescription.patientName}</p>
              </div>
            </div>
          )}
          
          <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200">
            <Pill className="h-4 w-4 text-blue-600" />
            <div>
              <p className="text-xs text-slate-600">Medicines</p>
              <p className="text-sm font-bold text-slate-900">{medicines.length} found</p>
            </div>
          </div>
          <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-200">
            <div>
              <p className="text-xs text-slate-600">Confidence & Source</p>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-sm font-bold text-slate-900">{prescription.confidenceScore ?? 0}%</p>
                {prescription.ocrSource && (
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-medium">
                    {prescription.ocrSource === "HuggingFace" && "🤖 HF-OCR"}
                    {prescription.ocrSource === "GoogleVision" && "🔍 Google Vision"}
                    {prescription.ocrSource === "TextExtraction" && "📄 PDF Text"}
                    {prescription.ocrSource === "Local-Tesseract" && "💻 Local"}
                    {!["HuggingFace", "GoogleVision", "TextExtraction", "Local-Tesseract"].includes(prescription.ocrSource) && prescription.ocrSource}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Validation Summary */}
      {medicines.length > 0 && (
        <Card className="space-y-2 bg-gradient-to-br from-indigo-50 to-transparent border-indigo-200">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-900">Medicine Validation Summary</p>
            <button
              onClick={() => setShowValidationDetails(!showValidationDetails)}
              className="text-xs text-indigo-600 hover:text-indigo-900 flex items-center gap-1"
            >
              {showValidationDetails ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            </button>
          </div>
          
          {showValidationDetails && (
            <div className="grid grid-cols-3 gap-2 mt-2">
              <div className="flex items-center gap-2 p-2 bg-green-50 rounded-lg border border-green-200">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <div>
                  <p className="text-xs text-green-700 font-semibold">{verifiedCount}</p>
                  <p className="text-xs text-green-600">Verified</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 p-2 bg-amber-50 rounded-lg border border-amber-200">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <div>
                  <p className="text-xs text-amber-700 font-semibold">{uncertainCount}</p>
                  <p className="text-xs text-amber-600">Uncertain</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 p-2 bg-red-50 rounded-lg border border-red-200">
                <XCircle className="h-4 w-4 text-red-600" />
                <div>
                  <p className="text-xs text-red-700 font-semibold">{notFoundCount}</p>
                  <p className="text-xs text-red-600">Not Found</p>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Medicines List */}
      {medicines.length === 0 ? (
        <Alert className="border-amber-200 bg-amber-50">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-amber-900">No medicines detected</p>
            <p className="text-xs text-amber-800">Try uploading a clearer image or PDF</p>
            <p className="text-xs text-amber-800">➕ Add Medicine Manually from Schedule screen</p>
          </div>
        </Alert>
      ) : (
        <div className="space-y-3">
          <div className="px-1">
            <p className="text-sm font-semibold text-slate-900">Found Medicines</p>
            <p className="text-xs text-slate-600 mt-0.5">
              <span className="text-emerald-600 font-medium">● Green = Verified</span> &nbsp;
              <span className="text-amber-600 font-medium">● Yellow = Uncertain</span> &nbsp;
              <span className="text-red-600 font-medium">● Red = Not Found</span>
            </p>
            {medicines.some(m => m.dosage === "Not specified" && m.frequency === "Not specified") && (
              <p className="text-xs text-blue-600 mt-1 bg-blue-50 px-2 py-1 rounded">
                💡 Some medicines detected from text - tap to edit dosage/frequency
              </p>
            )}
          </div>
          {medicines.map((medicine) => (
            <div key={medicine.id}>
              <MedicineCard
                medicine={medicine}
                onClick={onSelectMedicine ? () => onSelectMedicine(medicine) : undefined}
                onEditExpiry={(medicineId) => {
                  setSelectedMedicineId(medicineId)
                  setPickerOpen(true)
                }}
              />
              {medicine.verificationStatus !== "verified" && medicine.notes && (
                <p className="text-xs text-slate-600 mt-1 px-1 italic">{medicine.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Confidence Breakdown (Per-Medicine) */}
      {medicines.length > 0 && <ConfidenceBreakdown medicines={medicines} />}

      {/* Allergy Detection Alert */}
      <Card
        className={`space-y-2 ${
          hasAllergyRisk ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"
        }`}
      >
        <div className="flex items-start gap-2">
          <AlertTriangle
            className={`h-5 w-5 flex-shrink-0 mt-0.5 ${hasAllergyRisk ? "text-rose-600" : "text-emerald-600"}`}
          />
          <div>
            <p className={`text-sm font-semibold ${hasAllergyRisk ? "text-rose-900" : "text-emerald-900"}`}>
              {hasAllergyRisk ? "⚠️ Allergy Risk Detected" : "✅ No allergy risk detected"}
            </p>
            <p className={`text-xs mt-1 ${hasAllergyRisk ? "text-rose-800" : "text-emerald-800"}`}>
              {hasAllergyRisk ? "This medicine may trigger a reaction." : "All scanned medicines are safe for your profile."}
            </p>
          </div>
        </div>
      </Card>

      <Card className="space-y-2">
        <button
          onClick={() => setShowRawText((prev) => !prev)}
          className="text-left text-sm font-semibold text-blue-700 flex items-center gap-1"
        >
          {showRawText ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          📄 {showRawText ? 'Hide' : 'View'} Extracted Text
        </button>
        {showRawText ? (
          <div className="space-y-2">
            <p className="max-h-36 overflow-auto whitespace-pre-wrap text-xs text-slate-700 bg-slate-50 p-2 rounded border border-slate-200">
              {prescription.rawText || prescription.extractedText}
            </p>
            {medicines.length === 0 && (
              <div className="flex items-center gap-2 p-2 bg-blue-50 rounded border border-blue-200">
                <Info className="h-4 w-4 text-blue-600" />
                <p className="text-xs text-blue-800">
                  No medicines were automatically detected. The extracted text above contains the prescription content.
                  You can manually add medicines from the Schedule screen.
                </p>
              </div>
            )}
          </div>
        ) : null}
      </Card>

      {/* Disclaimer Banner */}
      <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/60 flex items-start gap-2">
        <Info className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
        <p className="text-xs text-blue-800">
          <span className="font-semibold">Data validated</span> using simulated dataset based on{" "}
          <span className="font-medium">CDSCO, PMBJP, and 1mg</span> references.
          Results are indicative — always confirm with your doctor or pharmacist.
        </p>
      </div>

      {/* Expiry Date Picker Modal */}
      {selectedMedicineId && (
        <ExpiryDatePicker
          medicineId={selectedMedicineId}
          medicineName={medicines.find(m => m.id === selectedMedicineId)?.name || ''}
          currentExpiryDate={medicines.find(m => m.id === selectedMedicineId)?.expiryDate}
          onExpiryDateChange={(id, date) => {
            if (onSetExpiry) {
              onSetExpiry(id, date)
            }
            setPickerOpen(false)
          }}
          isOpen={pickerOpen}
        />
      )}
    </div>
  )
}
