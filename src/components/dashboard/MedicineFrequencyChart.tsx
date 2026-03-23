import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { Card } from "../ui/card"
import type { Medicine } from "../../lib/types"

type FrequencyData = {
  name: string
  value: number
}

function getMedicineFrequencyData(medicines: Medicine[]): FrequencyData[] {
  const frequencyMap = new Map<string, number>()

  for (const med of medicines) {
    const freq = med.frequency?.toLowerCase() || "unknown"
    frequencyMap.set(freq, (frequencyMap.get(freq) || 0) + 1)
  }

  return Array.from(frequencyMap.entries()).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }))
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"]

export function MedicineFrequencyChart({ medicines }: { medicines: Medicine[] }) {
  const data = getMedicineFrequencyData(medicines)

  if (medicines.length === 0) {
    return (
      <Card className="text-center py-6 text-sm text-slate-500">
        No medicine data available
      </Card>
    )
  }

  return (
    <Card className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Medicine Frequency Distribution</h3>
        <p className="text-xs text-slate-600 mt-1">Breakdown by dosing schedule</p>
      </div>
      <div className="h-64 w-full flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={(entry) => `${entry.name} (${entry.value})`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => `${value} medicine${value !== 1 ? "s" : ""}`} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
