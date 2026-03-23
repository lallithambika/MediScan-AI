import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { Card } from "../ui/card"
import type { Medicine } from "../../lib/types"

type AdherenceData = {
  medicine: string
  adherence: number
}

function calculateAdherence(medicines: Medicine[]): AdherenceData[] {
  return medicines
    .filter((med) => med.adherencePercentage !== undefined)
    .map((med) => ({
      medicine: med.name.substring(0, 12), // Truncate for display
      adherence: med.adherencePercentage ?? 0,
    }))
    .sort((a, b) => b.adherence - a.adherence)
    .slice(0, 8) // Show top 8
}

const getColor = (value: number) => {
  if (value >= 90) return "#10b981" // green-500
  if (value >= 75) return "#f59e0b" // amber-500
  return "#ef4444" // red-500
}

export function AdherenceChart({ medicines }: { medicines: Medicine[] }) {
  const data = calculateAdherence(medicines)

  if (data.length === 0) {
    return (
      <Card className="text-center py-6 text-sm text-slate-500">
        No adherence data available yet
      </Card>
    )
  }

  return (
    <Card className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Medicine Adherence Rates</h3>
        <p className="text-xs text-slate-600 mt-1">Percentage of doses taken on time</p>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="medicine" fontSize={10} />
            <YAxis fontSize={10} domain={[0, 100]} />
            <Tooltip formatter={(value) => `${value}%`} />
            <Bar dataKey="adherence" radius={[4, 4, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getColor(entry.adherence)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded"></div>
          <span>≥90%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-amber-500 rounded"></div>
          <span>75-89%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded"></div>
          <span>&lt;75%</span>
        </div>
      </div>
    </Card>
  )
}
