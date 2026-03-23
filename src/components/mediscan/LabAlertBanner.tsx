import { AlertTriangle, AlertCircle, XCircle } from "lucide-react"
import type { LabTest } from "../../lib/types"

interface LabAlertBannerProps {
  tests: LabTest[]
  dismissible?: boolean
  onDismiss?: () => void
}

export function LabAlertBanner({ 
  tests, 
  dismissible = false,
  onDismiss 
}: LabAlertBannerProps) {
  const highTests = tests.filter(t => t.status === "high")
  const lowTests = tests.filter(t => t.status === "low")

  if (highTests.length === 0 && lowTests.length === 0) {
    return null
  }

  const hasHigh = highTests.length > 0

  return (
    <div
      className={`rounded-lg border-l-4 p-4 space-y-3 ${
        hasHigh
          ? "bg-red-50 border-red-400 border-l-4"
          : "bg-amber-50 border-amber-400 border-l-4"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {hasHigh ? (
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          )}
          
          <div>
            <h3 className={`font-bold text-sm ${
              hasHigh ? "text-red-900" : "text-amber-900"
            }`}>
              {hasHigh 
                ? "⚠️ High Values Detected" 
                : "📌 Low Values"}
            </h3>
            <p className={`text-xs mt-1 ${
              hasHigh ? "text-red-700" : "text-amber-700"
            }`}>
              {hasHigh
                ? `${highTests.length} test${highTests.length !== 1 ? "s" : ""} with high values`
                : `${lowTests.length} test${lowTests.length !== 1 ? "s" : ""} with low values`}
            </p>
          </div>
        </div>

        {dismissible && onDismiss && (
          <button
            onClick={onDismiss}
            className={`flex-shrink-0 p-1 rounded hover:opacity-70 transition-opacity ${
              hasHigh ? "text-red-600" : "text-amber-600"
            }`}
            title="Dismiss alert"
          >
            <XCircle className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* High Tests */}
      {highTests.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-red-700">High:</div>
          <div className="space-y-1 bg-white/50 rounded p-2">
            {highTests.map((test, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs">
                <span className="text-red-900 font-medium">{test.testName}</span>
                <span className="text-red-700 font-bold">
                  {test.value} {test.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Low Tests */}
      {lowTests.length > 0 && (
        <div className="space-y-2">
          <div className={`text-xs font-semibold ${
            highTests.length > 0 ? "text-red-700" : "text-amber-700"
          }`}>
            {highTests.length > 0 ? "Additional" : ""} Low:
          </div>
          <div className="space-y-1 bg-white/50 rounded p-2">
            {lowTests.slice(0, 5).map((test, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs">
                <span className={`${
                  highTests.length > 0 ? "text-red-900" : "text-amber-900"
                } font-medium`}>
                  {test.testName}
                </span>
                <span className={`${
                  highTests.length > 0 ? "text-red-700" : "text-amber-700"
                } font-bold`}>
                  {test.value} {test.unit}
                </span>
              </div>
            ))}
            {lowTests.length > 5 && (
              <div className="text-xs text-amber-600 font-semibold pt-1">
                +{lowTests.length - 5} more low values
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Hint */}
      <div className={`text-xs pt-2 border-t ${
        hasHigh ? "border-red-200 text-red-700" : "border-amber-200 text-amber-700"
      }`}>
        💡 Review results with your healthcare provider
      </div>
    </div>
  )
}
