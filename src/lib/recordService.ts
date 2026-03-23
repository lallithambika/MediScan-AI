import { supabase } from "./supabase"
import type { TimelineRecord } from "./types"

type TimelineRow = {
  id: string
  user_id: string
  record_type: "prescription" | "lab_report" | "schedule"
  reference_id: string
  occurred_at: string
  meta: Record<string, unknown>
}

export async function addTimelineRecord(input: {
  userId: string
  recordType: "prescription" | "lab_report" | "schedule"
  referenceId: string
  occurredAt?: string
  meta?: Record<string, unknown>
}) {
  const { error } = await supabase.from("records_timeline").insert({
    user_id: input.userId,
    record_type: input.recordType,
    reference_id: input.referenceId,
    occurred_at: input.occurredAt ?? new Date().toISOString(),
    meta: input.meta ?? {},
  })
  if (error) throw new Error("Failed to save timeline record.")
}

export async function fetchTimelineRecords(
  userId: string,
  filters?: { type?: "prescription" | "lab_report" | "schedule"; startDate?: string; endDate?: string; q?: string },
): Promise<TimelineRecord[]> {
  let query = supabase.from("records_timeline").select("*").eq("user_id", userId).order("occurred_at", { ascending: false })
  if (filters?.type) query = query.eq("record_type", filters.type)
  if (filters?.startDate) query = query.gte("occurred_at", filters.startDate)
  if (filters?.endDate) query = query.lte("occurred_at", filters.endDate)
  const { data, error } = await query.returns<TimelineRow[]>()
  if (error) throw new Error("Failed to load timeline.")
  const records = (data ?? []).map(mapTimeline)
  if (!filters?.q) return records
  const q = filters.q.toLowerCase()
  return records.filter((record) => JSON.stringify(record.meta).toLowerCase().includes(q))
}

function mapTimeline(row: TimelineRow): TimelineRecord {
  return {
    id: row.id,
    userId: row.user_id,
    recordType: row.record_type,
    referenceId: row.reference_id,
    occurredAt: row.occurred_at,
    meta: row.meta ?? {},
  }
}
