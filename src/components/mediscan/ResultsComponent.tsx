import { ChevronLeft, Download, Upload, Home, Loader2 } from "lucide-react"
import { ResultsDisplay } from "./ResultsDisplay"
import type { Prescription } from "../../lib/types"
import { useNavigate } from "react-router-dom"
import { Button } from "../ui/button"
import { useState } from "react"
import { exportPrescriptionAsPDF } from "../../lib/pdfExportService"

type ResultsComponentProps = {
  prescription: Prescription | null
  allergies: string[]
  onSetAllergies: (allergies: string[]) => void
  onSetExpiry: (medicineId: string, expiryDate: string | null) => void
}

export function ResultsComponent({
  prescription,
  allergies: _allergies,
  onSetAllergies: _onSetAllergies,
  onSetExpiry,
}: ResultsComponentProps) {
  const navigate = useNavigate()
  const [exportingPDF, setExportingPDF] = useState(false)

  const handleExportPDF = async () => {
    if (!prescription) return
    setExportingPDF(true)
    try {
      await exportPrescriptionAsPDF(prescription, undefined, {
        includeAnalytics: false,
        includeSchedule: true,
        includeWarnings: true,
        includeInteractions: false,
        includeTips: true,
        filename: `mediscan-prescription-${new Date().toISOString().split("T")[0]}.pdf`,
      })
    } finally {
      setExportingPDF(false)
    }
  }

  return (
    <div className="space-y-4 pb-24 md:pb-6">
      {/* Page Header with navigation */}
      <div className="flex items-center justify-between gap-2 sticky top-0 z-10 bg-slate-50/95 backdrop-blur py-2 -mx-1 px-1 rounded-xl">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors text-sm font-medium shadow-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        <div className="text-center">
          <h1 className="text-lg font-bold text-slate-900">Prescription Results</h1>
          <p className="text-xs text-slate-500 hidden sm:block">Review and export your results</p>
        </div>

        <button
          onClick={handleExportPDF}
          disabled={!prescription || exportingPDF}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium shadow-sm"
        >
          {exportingPDF
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <Download className="h-4 w-4" />}
          PDF
        </button>
      </div>

      {/* Results Display */}
      <ResultsDisplay
        prescription={prescription}
        onSelectMedicine={(medicine) => {
          navigate("/transcribed", { state: { prescription, selectedMedicine: medicine } })
        }}
        onSetExpiry={onSetExpiry}
      />

      {/* Bottom Action Buttons */}
      <div className="fixed bottom-20 md:bottom-6 left-0 right-0 px-4 md:px-8 max-w-4xl mx-auto space-y-2 pointer-events-none">
        <div className="pointer-events-auto space-y-2">
          <Button
            onClick={handleExportPDF}
            disabled={!prescription || exportingPDF}
            className="w-full gap-2 justify-center bg-blue-600 hover:bg-blue-700 text-white from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
          >
            {exportingPDF ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exportingPDF ? "Generating PDF…" : "Export Full Report as PDF"}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => navigate("/upload")}
              className="gap-2 justify-center bg-slate-200 hover:bg-slate-300 text-slate-700 from-slate-200 to-slate-200 hover:from-slate-300 hover:to-slate-300"
            >
              <Upload className="h-4 w-4" />
              Scan Another
            </Button>
            <Button
              onClick={() => navigate("/dashboard")}
              className="gap-2 justify-center bg-slate-200 hover:bg-slate-300 text-slate-700 from-slate-200 to-slate-200 hover:from-slate-300 hover:to-slate-300"
            >
              <Home className="h-4 w-4" />
              Dashboard
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
