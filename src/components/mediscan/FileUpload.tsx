import { FileText, Image, Upload, Check, AlertCircle } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Button } from "../ui/button"
import { Card } from "../ui/card"
import { Input } from "../ui/input"
import { detectUploadType, getValidationErrorMessage, validateFileUpload, validateUpload } from "../../lib/fileUploadValidator"

type FileUploadProps = {
  isLoading: boolean
  progress: number
  onClientError: (message: string) => void
  onScan: (file: File, shouldUploadImage: boolean) => Promise<void>
  onIngestLab?: (file: File) => Promise<void>
}

const supportedImageTypes = ["image/jpeg", "image/png"]
const supportedTypes = [...supportedImageTypes, "application/pdf"]

export function FileUpload({ isLoading, progress, onClientError, onScan, onIngestLab }: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null)
  const [shouldUpload, setShouldUpload] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [uploadClass, setUploadClass] = useState<"prescription" | "lab">("prescription")

  const imagePreview = useMemo(() => {
    if (!file || !supportedImageTypes.includes(file.type)) return null
    return URL.createObjectURL(file)
  }, [file])

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview)
    }
  }, [imagePreview])

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <Card className="space-y-4 text-center bg-gradient-to-br from-blue-50 to-white md:p-8">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-200 text-blue-600">
          <Upload className="h-10 w-10" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">Upload Document</p>
          <p className="text-xs text-slate-600 mt-1">Prescription: JPG/PNG/PDF | Lab: JPG/PNG/PDF/XLSX</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={`rounded-lg px-3 py-1 text-xs ${uploadClass === "prescription" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}
            onClick={() => setUploadClass("prescription")}
          >
            Prescription
          </button>
          <button
            type="button"
            className={`rounded-lg px-3 py-1 text-xs ${uploadClass === "lab" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}
            onClick={() => setUploadClass("lab")}
          >
            Lab Report
          </button>
        </div>

        <Input
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,.xlsx,image/jpeg,image/png,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={async (event) => {
            const nextFile = event.target.files?.[0] ?? null
            setValidationError(null)

            if (!nextFile) {
              setFile(null)
              return
            }

            // Validate file
            const validation = await validateFileUpload(nextFile)
            
            if (!validation.isValid) {
              const userMessage = getValidationErrorMessage(validation.error || '')
              setValidationError(userMessage)
              onClientError(userMessage)
              event.currentTarget.value = ""
              setFile(null)
              return
            }

            const scoped = validateUpload(nextFile, uploadClass)
            if (!scoped.ok) {
              const userMessage = scoped.message ?? getValidationErrorMessage("Unsupported")
              setValidationError(userMessage)
              onClientError(userMessage)
              event.currentTarget.value = ""
              setFile(null)
              return
            }

            const detected = detectUploadType(nextFile)
            if (!supportedTypes.includes(nextFile.type) && detected !== "xlsx") {
              const userMessage = getValidationErrorMessage("Unsupported")
              setValidationError(userMessage)
              onClientError(userMessage)
              event.currentTarget.value = ""
              setFile(null)
              return
            }
            setFile(nextFile)
          }}
          className="cursor-pointer hover:scale-105 transition-transform"
        />
      </Card>

      {validationError && (
        <Card className="space-y-2 border-red-200 bg-red-50">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-900">Upload Error</p>
              <p className="text-sm text-red-700 mt-1">{validationError}</p>
            </div>
          </div>
        </Card>
      )}

      {file && supportedImageTypes.includes(file.type) && imagePreview ? (
        <Card className="space-y-2 bg-white">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Image className="h-4 w-4 text-blue-600" />
            Image Preview
          </div>
          <img src={imagePreview} alt="Prescription preview" className="max-h-48 w-full rounded-xl object-contain" />
        </Card>
      ) : null}

      {file?.type === "application/pdf" ? (
        <Card className="space-y-2 bg-gradient-to-br from-green-50 to-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-xs font-semibold text-slate-700">PDF Selected</p>
                <p className="truncate text-xs text-slate-600">{file.name}</p>
              </div>
            </div>
            <Check className="h-5 w-5 text-green-600" />
          </div>
        </Card>
      ) : null}

      <Card className="space-y-3 bg-white">
        <label className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
          <input
            type="checkbox"
            checked={shouldUpload}
            onChange={(event) => setShouldUpload(event.target.checked)}
            className="w-4 h-4 cursor-pointer rounded"
          />
          <div>
            <p className="text-sm font-medium text-slate-900">Cloud Backup</p>
            <p className="text-xs text-slate-600">Save to cloud for recovery</p>
          </div>
        </label>
      </Card>

      {isLoading ? (
        <Card className="space-y-3 bg-gradient-to-br from-blue-50 to-white">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">{uploadClass === "lab" ? "Processing lab report..." : "Scanning prescription..."}</p>
              <p className="text-sm font-bold text-blue-600">{Math.round(progress * 100)}%</p>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        </Card>
      ) : null}

      <Button
        disabled={!file || isLoading}
        className={`w-full ${
          !file || isLoading ? "opacity-50 cursor-not-allowed" : ""
        }`}
        onClick={() => {
          if (!file) {
            onClientError("No file uploaded. Please select a prescription file.")
            return
          }
          if (uploadClass === "lab") {
            void onIngestLab?.(file)
            return
          }
          void onScan(file, shouldUpload)
        }}
      >
        {isLoading ? "Processing..." : uploadClass === "lab" ? "Process Lab Report" : "Scan Prescription"}
      </Button>
    </div>
  )
}

