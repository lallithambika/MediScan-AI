import { AlertCircle, CheckCircle2, TrendingUp } from "lucide-react"
import { Card } from "../ui/card"
import { LabTrendChart } from "./LabTrendChart"
import type { LabTest } from "../../lib/types"

function getStatusBadge(value: number | null | undefined, refMin: number | undefined, refMax: number | undefined) {
  if (value === undefined || value === null || refMin === undefined || refMax === undefined) {
    return { status: "unknown", color: "text-gray-600", icon: AlertCircle }
  }

  if (value >= refMin && value <= refMax) {
    return { status: "Normal", color: "text-green-600", icon: CheckCircle2 }
  }
  if (value < refMin) {
    return { status: "Low", color: "text-blue-600", icon: TrendingUp }
  }
  return { status: "High", color: "text-red-600", icon: AlertCircle }
}

interface LabRefRange {
  min: number
  max: number
  unit: string
}

const BASE_REF_RANGES: Record<string, LabRefRange> = {
  glucose: { min: 70, max: 110, unit: "mg/dL" },
  hemoglobin: { min: 13.5, max: 17.5, unit: "g/dL" },
  "blood pressure systolic": { min: 90, max: 120, unit: "mmHg" },
  "blood pressure diastolic": { min: 60, max: 80, unit: "mmHg" },
  cholesterol: { min: 0, max: 200, unit: "mg/dL" },
  triglycerides: { min: 0, max: 150, unit: "mg/dL" },
  potassium: { min: 3.5, max: 5.0, unit: "mEq/L" },
  sodium: { min: 135, max: 145, unit: "mEq/L" },
  "creatinine": { min: 0.6, max: 1.2, unit: "mg/dL" },
  "white blood cells": { min: 4.5, max: 11.0, unit: "K/µL" },
}

export function ComprehensiveLabDashboard({ tests }: { tests: LabTest[] }) {
  if (tests.length === 0) {
    return (
      <Card className="text-center py-6 text-sm text-slate-500">
        No lab test results available yet
      </Card>
    )
  }

  // Get latest test values by test name
  const latestTests = new Map<string, LabTest>()
  for (const test of tests) {
    const testName = test.testName.toLowerCase()
    if (!latestTests.has(testName) || new Date(test.observedAt || "") > new Date(latestTests.get(testName)!.observedAt || "")) {
      latestTests.set(testName, test)
    }
  }

  const testArray = Array.from(latestTests.values())

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Lab Results Summary</h3>
          <p className="text-xs text-slate-600 mt-1">Latest values from {testArray.length} test(s)</p>
        </div>

        <div className="space-y-2">
          {testArray.map((test) => {
            const refRange = BASE_REF_RANGES[test.testName.toLowerCase()] || {
              min: 0,
              max: 100,
              unit: test.unit || "",
            } as LabRefRange
            const badge = getStatusBadge(test.normalizedValue, refRange.min, refRange.max)
            const Icon = badge.icon

            return (
              <div key={test.id} className="border border-slate-200 rounded-lg p-3 hover:border-blue-300 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-medium text-slate-900">{test.testName}</p>
                    <p className="text-xs text-slate-600">
                      Ref: {refRange.min}-{refRange.max} {refRange.unit}
                    </p>
                  </div>
                  <div className={`flex items-center gap-1 ${badge.color}`}>
                    <Icon className="h-4 w-4" />
                    <span className="text-xs font-medium">{badge.status}</span>
                  </div>
                </div>

                <div className="bg-slate-50 rounded p-2 flex items-center justify-between">
                  <span className="text-lg font-bold text-slate-900">
                    {test.normalizedValue?.toFixed(1) || "N/A"} {refRange.unit}
                  </span>
                </div>

                {test.observedAt && (
                  <p className="text-xs text-slate-500 mt-2">
                    {new Date(test.observedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </Card>

      {/* Trend Charts */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Test Trends</h3>
          <p className="text-xs text-slate-600 mt-1">Historical progression of your lab values</p>
        </div>
        <div className="space-y-3 grid grid-cols-1 auto-rows-max">
          {Array.from(latestTests.keys())
            .slice(0, 4)
            .map((testName) => (
              <LabTrendChart key={testName} tests={tests} testName={testName} />
            ))}
        </div>
      </div>
    </div>
  )
}
