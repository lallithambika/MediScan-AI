import { AlertCircle, Calendar, FileText, Download, ChevronRight } from "lucide-react"
import { Badge } from "../ui/badge"
import { Card } from "../ui/card"
import type { LabReport, LabTest } from "../../lib/types"

interface LabReportCardProps {
  report: LabReport
  tests: LabTest[]
  onClick?: () => void
  onDownload?: () => void
}

export function LabReportCard({ 
  report, 
  tests,
  onClick,
  onDownload
}: LabReportCardProps) {
  // Categorize tests by status
  const abnormalTests = tests.filter(t => t.status === "low" || t.status === "high")
  const highTests = tests.filter(t => t.status === "high")

  // Get source icon
  const getSourceLabel = (sourceType: string) => {
    const labels: Record<string, string> = {
      pdf: "📄 PDF",
      image: "🖼️ Image",
      xlsx: "📊 XLSX",
      manual: "✍️ Manual"
    }
    return labels[sourceType] || sourceType
  }

  // Format date
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr)
      return date.toLocaleDateString("en-US", { 
        year: "numeric", 
        month: "short", 
        day: "numeric" 
      })
    } catch {
      return dateStr
    }
  }

  // Get status color for report
  const getStatusColor = () => {
    if (highTests.length > 0) return "bg-red-50 border-red-200"
    if (abnormalTests.length > 0) return "bg-amber-50 border-amber-200"
    return "bg-emerald-50 border-emerald-200"
  }

  return (
    <Card
      className={`space-y-3 border-2 transition-all duration-300 ${getStatusColor()} ${
        onClick ? "cursor-pointer hover:shadow-lg hover:scale-102" : ""
      }`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") onClick()
            }
          : undefined
      }
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900">Lab Report</h3>
            <Badge className="ml-auto">
              {getSourceLabel(report.sourceType)}
            </Badge>
          </div>
          <div className="flex items-center gap-1 text-sm text-slate-600">
            <Calendar className="w-4 h-4" />
            <span>{formatDate(report.reportDate || new Date().toISOString())}</span>
          </div>
        </div>
        {onDownload && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDownload()
            }}
            className="p-2 rounded hover:bg-white/50 transition-colors"
            title="Download report"
          >
            <Download className="w-5 h-5 text-slate-600" />
          </button>
        )}
      </div>

      {/* Test Summary */}
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        {/* Total Tests */}
        <div className="bg-white/50 rounded p-2">
          <div className="font-bold text-slate-900">{tests.length}</div>
          <div className="text-xs text-slate-600">Tests</div>
        </div>

        {/* Abnormal Tests */}
        <div className={`rounded p-2 ${
          abnormalTests.length > 0 
            ? "bg-amber-100/50 text-amber-700" 
            : "bg-white/50 text-slate-600"
        }`}>
          <div className="font-bold">{abnormalTests.filter(t => t.status === "low").length}</div>
          <div className="text-xs">Low</div>
        </div>

        {/* High Tests */}
        <div className={`rounded p-2 ${
          highTests.length > 0 
            ? "bg-red-100/50 text-red-700" 
            : "bg-white/50 text-slate-600"
        }`}>
          <div className="font-bold">{highTests.length}</div>
          <div className="text-xs">High</div>
        </div>
      </div>

      {/* Quick Test Preview (top 3) */}
      {tests.length > 0 && (
        <div className="space-y-1 border-t pt-2">
          <div className="text-xs font-semibold text-slate-700">Recent Tests:</div>
          <div className="space-y-1">
            {tests.slice(0, 3).map((test, idx) => {
              const statusColor = 
                test.status === "high" ? "text-red-700" :
                test.status === "low" ? "text-amber-700" :
                "text-emerald-700"
              
              return (
                <div key={idx} className="flex justify-between text-xs">
                  <span className="text-slate-700">{test.testName}:</span>
                  <span className={`font-semibold ${statusColor}`}>
                    {test.value} {test.unit}
                  </span>
                </div>
              )
            })}
            {tests.length > 3 && (
              <div className="text-xs text-slate-500 pt-1">
                +{tests.length - 3} more tests
              </div>
            )}
          </div>
        </div>
      )}

      {/* Critical Alert */}
      {highTests.length > 0 && (
        <div className="flex items-start gap-2 bg-red-100/50 rounded p-2 border border-red-200">
          <AlertCircle className="w-4 h-4 text-red-700 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-red-700">
            <span className="font-semibold">{highTests.length} high value{highTests.length !== 1 ? "s" : ""} detected</span>
            <p className="text-xs mt-1">
              {highTests.map(t => t.testName).join(", ")}
            </p>
          </div>
        </div>
      )}

      {/* Click hint */}
      {onClick && (
        <div className="flex items-center justify-end text-xs text-slate-500 pt-1">
          <span>View details</span>
          <ChevronRight className="w-3 h-3 ml-1" />
        </div>
      )}
    </Card>
  )
}
