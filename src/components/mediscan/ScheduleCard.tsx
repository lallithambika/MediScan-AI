import { Card } from "../ui/card"
import type { Medicine, TimeSlot } from "../../lib/types"

const slotTitle: Record<TimeSlot, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  night: "Night",
}

export function ScheduleCard({ slot, medicines }: { slot: TimeSlot; medicines: Medicine[] }) {
  return (
    <Card>
      <h3 className="mb-2 text-sm font-semibold text-slate-800">{slotTitle[slot]}</h3>
      {medicines.length ? (
        <ul className="space-y-1 text-sm text-slate-600">
          {medicines.map((medicine) => (
            <li key={`${slot}-${medicine.id}`}>• {medicine.name}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">No medicines scheduled.</p>
      )}
    </Card>
  )
}
