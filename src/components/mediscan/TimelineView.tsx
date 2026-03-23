import { useEffect, useState } from "react"
import { Card } from "../ui/card"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { useMediScanContext } from "../../context/MediScanContext"
import type { TimelineRecord } from "../../lib/types"
import { Pill, TestTubes, Calendar, Clock, AlertCircle, ChevronLeft, Home } from "lucide-react"
import { useNavigate } from "react-router-dom"

export function TimelineView() {
  const { loadTimeline } = useMediScanContext()
  const [records, setRecords] = useState<TimelineRecord[]>([])
  const [q, setQ] = useState("")
  const [type, setType] = useState<"all" | "prescription" | "lab_report" | "schedule">("all")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setIsLoading(true)
    void (async () => {
      try {
        const data = await loadTimeline(type === "all" ? { q } : { q, type })
        setRecords(data ?? [])
      } catch (error) {
        console.error("Failed to load timeline:", error)
        setRecords([])
      } finally {
        setIsLoading(false)
      }
    })()
  }, [loadTimeline, q, type])

  const getRecordIcon = (recordType: string) => {
    switch (recordType) {
      case "prescription":
        return <Pill className="h-4 w-4 text-blue-600" />
      case "lab_report":
        return <TestTubes className="h-4 w-4 text-purple-600" />
      case "schedule":
        return <Calendar className="h-4 w-4 text-green-600" />
      default:
        return <Clock className="h-4 w-4 text-slate-600" />
    }
  }

  const getRecordLabel = (recordType: string) => {
    switch (recordType) {
      case "prescription":
        return "Prescription"
      case "lab_report":
        return "Lab Report"
      case "schedule":
        return "Schedule Entry"
      default:
        return "Record"
    }
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffTime = Math.abs(now.getTime() - date.getTime())
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      
      if (diffDays === 0) {
        return `Today at ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
      } else if (diffDays === 1) {
        return "Yesterday"
      } else if (diffDays < 7) {
        return `${diffDays} days ago`
      } else {
        return date.toLocaleDateString([], { month: "short", day: "numeric", year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined })
      }
    } catch {
      return dateString
    }
  }

  const navigate = useNavigate()

  return (
    <div className="space-y-4 pb-20">
      {/* Page Header with navigation */}
      <div className="flex items-center justify-between gap-2 bg-slate-50/95 backdrop-blur py-2 -mx-1 px-1 rounded-xl sticky top-0 z-10">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors text-sm font-medium shadow-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        <div className="text-center">
          <h1 className="text-lg font-bold text-slate-900">Your Timeline</h1>
        </div>

        <button
          onClick={() => navigate("/dashboard")}
          className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors shadow-sm"
          title="Go Home"
        >
          <Home className="h-4 w-4" />
        </button>
      </div>
      {/* Filter Card */}
      <Card className="space-y-3">
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-2">Search Records</label>
          <Input 
            value={q} 
            onChange={(event) => setQ(event.target.value)} 
            placeholder="Search by date, type, or details..." 
          />
        </div>
        
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-2">Filter by Type</label>
          <div className="flex gap-2 flex-wrap">
            {(["all", "prescription", "lab_report", "schedule"] as const).map((value) => (
              <Button
                key={value}
                className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
                  type === value 
                    ? "bg-blue-600 text-white shadow-md" 
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
                onClick={() => setType(value)}
              >
                {value === "lab_report" ? "Lab Reports" : value === "prescription" ? "Prescriptions" : value === "schedule" ? "Schedule" : "All Records"}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <Card className="text-center py-8">
          <div className="inline-flex h-8 w-8 rounded-full border-4 border-blue-200 border-t-blue-500 animate-spin" />
          <p className="text-sm text-slate-600 mt-2">Loading timeline...</p>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && records.length === 0 && (
        <Card className="text-center space-y-3 py-8">
          <AlertCircle className="h-8 w-8 text-slate-400 mx-auto" />
          <div>
            <p className="text-sm font-semibold text-slate-700">No records found</p>
            <p className="text-xs text-slate-600 mt-1">
              {type === "all" 
                ? "Start by uploading a prescription or lab report"
                : `No ${type === "lab_report" ? "lab reports" : type === "schedule" ? "schedule entries" : "prescriptions"} yet`}
            </p>
          </div>
          {q && (
            <Button 
              className="bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs"
              onClick={() => setQ("")}
            >
              Clear Search
            </Button>
          )}
        </Card>
      )}

      {/* Records List */}
      {!isLoading && records.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 px-1">
            {records.length} record{records.length !== 1 ? "s" : ""} found
          </p>
          {records.map((record) => (
            <Card 
              key={record.id} 
              className="p-3 space-y-2 border-l-4 border-l-blue-500 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 flex-1 min-w-0">
                  <div className="mt-0.5 flex-shrink-0">
                    {getRecordIcon(record.recordType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {getRecordLabel(record.recordType)}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDate(record.occurredAt)}
                    </p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-700">
                    {record.recordType === "lab_report" ? "Test" : record.recordType === "prescription" ? "Rx" : "⏰"}
                  </span>
                </div>
              </div>

              {/* Meta Information */}
              {Object.keys(record.meta).length > 0 && (
                <div className="bg-slate-50 rounded p-2 text-xs text-slate-700 space-y-1">
                  {Object.entries(record.meta).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-2">
                      <span className="font-medium text-slate-600 capitalize">{key}:</span>
                      <span className="text-slate-900 font-semibold">
                        {typeof value === "string" || typeof value === "number" ? value : JSON.stringify(value)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Reference ID */}
              <div className="text-xs text-slate-500 truncate">
                ID: {record.referenceId}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
