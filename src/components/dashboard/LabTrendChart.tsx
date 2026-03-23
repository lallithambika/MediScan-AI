import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card } from "../ui/card"
import type { LabTest } from "../../lib/types"

type TrendPoint = {
  date: string
  value: number
}

function toTrendPoints(tests: LabTest[], testName: string): TrendPoint[] {
  return tests
    .filter((item) => item.testName.toLowerCase() === testName.toLowerCase() && typeof item.normalizedValue === "number")
    .map((item) => ({
      date: (item.observedAt ?? item.id).slice(0, 10),
      value: item.normalizedValue as number,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function LabTrendChart({ tests, testName }: { tests: LabTest[]; testName: string }) {
  const data = toTrendPoints(tests, testName)
  if (data.length === 0) {
    return <Card className="text-xs text-slate-500">No trend data for {testName} yet.</Card>
  }

  return (
    <Card className="space-y-2">
      <p className="text-sm font-semibold text-slate-900">{testName} Trend</p>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <XAxis dataKey="date" fontSize={10} />
            <YAxis fontSize={10} />
            <Tooltip />
            <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
