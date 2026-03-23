import { AlertTriangle, TrendingDown, Circle } from "lucide-react"
import { Card } from "../ui/card"
import type { LabTest } from "../../lib/types"

interface LabTestsGridProps {
  tests: LabTest[]
  onTestClick?: (test: LabTest) => void
}

export function LabTestsGrid({ tests, onTestClick }: LabTestsGridProps) {
  if (tests.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        <p>No lab tests available</p>
      </div>
    )
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "high":
        return {
          bg: "bg-red-50 border-red-300",
          icon: AlertTriangle,
          label: "High",
          textColor: "text-red-700"
        }
      case "low":
        return {
          bg: "bg-amber-50 border-amber-300",
          icon: TrendingDown,
          label: "Low",
          textColor: "text-amber-700"
        }
      case "normal":
        return {
          bg: "bg-emerald-50 border-emerald-300",
          icon: Circle,
          label: "Normal",
          textColor: "text-emerald-700"
        }
      default:
        return {
          bg: "bg-slate-50 border-slate-300",
          icon: Circle,
          label: "Unknown",
          textColor: "text-slate-700"
        }
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-lg text-slate-900">Lab Test Results</h3>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {tests.map((test) => {
          const statusInfo = getStatusBadge(test.status)
          const Icon = statusInfo.icon
          
          return (
            <Card
              key={test.id}
              className={`border-2 space-y-2 ${statusInfo.bg} ${
                onTestClick ? "cursor-pointer hover:shadow-lg transition-all" : ""
              }`}
              onClick={() => onTestClick?.(test)}
              role={onTestClick ? "button" : undefined}
              tabIndex={onTestClick ? 0 : undefined}
              onKeyDown={
                onTestClick
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") onTestClick(test)
                    }
                  : undefined
              }
            >
              {/* Header: Test Name & Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <h4 className="font-bold text-slate-900 text-sm">
                    {test.testName}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    {test.panel && `${test.panel.replace(/_/g, " ")}`}
                  </p>
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold ${statusInfo.textColor}`}>
                  <Icon className="w-3 h-3" />
                  <span>{statusInfo.label}</span>
                </div>
              </div>

              {/* Value & Unit */}
              <div className="bg-white/50 rounded p-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-lg font-bold text-slate-900">
                    {test.value}
                  </span>
                  <span className="text-xs text-slate-600 ml-1">
                    {test.unit}
                  </span>
                </div>
              </div>

              {/* Normalized Value if different */}
              {test.normalizedValue !== test.value && test.normalizedValue !== null && (
                <div className="text-xs text-slate-600 px-2">
                  <span className="text-xs">Normalized:</span>
                  <span className="font-semibold ml-2">
                    {test.normalizedValue} {test.normalizedUnit}
                  </span>
                </div>
              )}

              {/* Date Observed */}
              {test.observedAt && (
                <div className="text-xs text-slate-500 px-2">
                  <span className="text-xs">
                    {new Date(test.observedAt).toLocaleDateString()}
                  </span>
                </div>
              )}

              {/* Trend Indicator */}
              <div className="flex items-center gap-1 text-xs text-slate-600 px-2 pb-2">
                {test.value !== null && Math.abs(test.value) < 50 && (
                  <span className="text-emerald-600">✓ Within expected range</span>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      {/* Statistics Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-4 border-t">
        <div className="text-center">
          <div className="text-2xl font-bold text-slate-900">{tests.length}</div>
          <div className="text-xs text-slate-600">Total Tests</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-emerald-700">
            {tests.filter(t => t.status === "normal").length}
          </div>
          <div className="text-xs text-slate-600">Normal</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-amber-700">
            {tests.filter(t => t.status === "low").length}
          </div>
          <div className="text-xs text-slate-600">Low</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-red-700">
            {tests.filter(t => t.status === "high").length}
          </div>
          <div className="text-xs text-slate-600">High</div>
        </div>
      </div>
    </div>
  )
}
