import { useMemo } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from "recharts"
import type { LabTest } from "../../lib/types"

interface LabTrendChartProps {
  tests: LabTest[]
  testName?: string
  height?: number
}

export function LabTrendChart({ 
  tests, 
  testName, 
  height = 300 
}: LabTrendChartProps) {
  type ChartPoint = {
    date: string
    value: number
    min: number
    max: number
    rawDate: string
  }

  // Prepare data for chart
  const chartData = useMemo<ChartPoint[]>(() => {
    // If testName is specified, filter tests
    const filteredTests = testName 
      ? tests.filter(t => t.testName.toLowerCase().includes(testName.toLowerCase()))
      : tests

    if (filteredTests.length === 0) return []

    // Group by date and get max/min for each date
    const groupedByDate = new Map<string, LabTest[]>()
    
    filteredTests.forEach(test => {
      const date = test.observedAt
        ? new Date(test.observedAt).toLocaleDateString("en-US", { 
            month: "short", 
            day: "numeric" 
          })
        : "Unknown"
      
      if (!groupedByDate.has(date)) {
        groupedByDate.set(date, [])
      }
      groupedByDate.get(date)!.push(test)
    })

    // Convert to array of chart data points
    const chartDataArray = Array.from(groupedByDate.entries())
      .map(([date, groupedTests]) => {
        const values = groupedTests
          .filter((t): t is LabTest & { value: number } => t.value !== null)
          .map(t => t.value)

        if (values.length === 0) return null

        const avg = values.reduce((a, b) => a + b, 0) / values.length

        return {
          date,
          value: Math.round(avg * 100) / 100,
          min: Math.min(...values),
          max: Math.max(...values),
          rawDate: groupedTests[0]?.observedAt ?? ""
        }
      })
      .filter((item): item is ChartPoint => item !== null)
      .sort((a, b) => {
        if (!a.rawDate || !b.rawDate) return 0
        return new Date(a.rawDate).getTime() - new Date(b.rawDate).getTime()
      })

    return chartDataArray
  }, [tests, testName])

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 bg-slate-50 rounded border-2 border-slate-200">
        <p className="text-slate-500">No trend data available</p>
      </div>
    )
  }

  // Calculate reference line value (average)
  const avgValue = chartData.reduce((sum, point) => sum + point.value, 0) / chartData.length

  return (
    <div className="space-y-3 p-2 bg-white rounded-xl border border-slate-200 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between px-1">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500" />
          {testName ? `${testName.charAt(0).toUpperCase() + testName.slice(1)} Trend` : "Test Trends"}
        </h3>
        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
          {chartData.length} entries
        </span>
      </div>

      <div style={{ height: `${height}px` }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
          >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            stroke="#64748b"
          />
          <YAxis
            tick={{ fontSize: 12 }}
            stroke="#64748b"
            label={{ value: "Value", angle: -90, position: "insideLeft" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "0.5rem",
              padding: "0.5rem"
            }}
            formatter={(value) => {
              if (typeof value === "number") return value.toFixed(2)
              return value
            }}
            labelStyle={{ color: "#334155" }}
          />
          
          {/* Reference line for average */}
          <ReferenceLine
            y={avgValue}
            stroke="#94a3b8"
            strokeDasharray="5 5"
            label={{
              value: `Avg: ${avgValue.toFixed(2)}`,
              position: "right",
              fill: "#64748b",
              fontSize: 12
            }}
          />

          {/* Main value line */}
          <Line
            type="monotone"
            dataKey="value"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ fill: "#3b82f6", r: 4 }}
            activeDot={{ r: 6 }}
            name="Value"
            isAnimationActive={true}
          />

          {/* Min/Max range if multiple tests per date */}
          {chartData.some(d => d.min < d.max) && (
            <>
              <Line
                type="monotone"
                dataKey="max"
                stroke="#e5e7eb"
                strokeWidth={1}
                dot={false}
                name="Max"
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="min"
                stroke="#e5e7eb"
                strokeWidth={1}
                dot={false}
                name="Min"
                isAnimationActive={false}
              />
            </>
          )}

          <Legend
            wrapperStyle={{ fontSize: 12 }}
            iconType="line"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>

      {/* Statistics Footer */}
      <div className="grid grid-cols-3 gap-3 text-center text-sm bg-slate-50 rounded p-3">
        <div>
          <div className="font-bold text-slate-900">
            {Math.max(...chartData.map(d => d.value)).toFixed(2)}
          </div>
          <div className="text-xs text-slate-600">Highest</div>
        </div>
        <div>
          <div className="font-bold text-slate-900">
            {avgValue.toFixed(2)}
          </div>
          <div className="text-xs text-slate-600">Average</div>
        </div>
        <div>
          <div className="font-bold text-slate-900">
            {Math.min(...chartData.map(d => d.value)).toFixed(2)}
          </div>
          <div className="text-xs text-slate-600">Lowest</div>
        </div>
      </div>
    </div>
  )
}
