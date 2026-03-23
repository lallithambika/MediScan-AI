import { supabase } from "./supabase"
import type { AllergyProfile, AllergySeverity } from "./types"

type AllergyRow = {
  id: string
  user_id: string
  allergy: string
  severity: AllergySeverity
  created_at: string
}

export async function fetchUserAllergies(userId: string): Promise<AllergyProfile[]> {
  const data = await runAllergyQuery<AllergyRow[]>((table) =>
    supabase.from(table).select("*").eq("user_id", userId).order("created_at", { ascending: false }).returns<AllergyRow[]>(),
  )
  return (data ?? []).map(mapAllergyRow)
}

export async function addUserAllergy(userId: string, allergy: string, severity: AllergySeverity): Promise<AllergyProfile> {
  const data = await runAllergyQuery<AllergyRow>((table) =>
    supabase.from(table).insert({ user_id: userId, allergy, severity }).select("*").single<AllergyRow>(),
  )
  return mapAllergyRow(data)
}

export async function updateUserAllergy(id: string, allergy: string, severity: AllergySeverity): Promise<AllergyProfile> {
  const data = await runAllergyQuery<AllergyRow>((table) =>
    supabase.from(table).update({ allergy, severity }).eq("id", id).select("*").single<AllergyRow>(),
  )
  return mapAllergyRow(data)
}

export async function deleteUserAllergy(id: string): Promise<void> {
  await runAllergyQuery((table) => supabase.from(table).delete().eq("id", id))
}

function mapAllergyRow(row: AllergyRow): AllergyProfile {
  return {
    id: row.id,
    userId: row.user_id,
    allergy: row.allergy,
    severity: row.severity,
    category: "drug", // default for backward compatibility
    createdAt: row.created_at,
  }
}

function mapAllergyError(message: string): Error {
  const lower = message.toLowerCase()
  if (
    lower.includes("schema cache") ||
    lower.includes("allergies") ||
    lower.includes("user_allergies") ||
    lower.includes("does not exist") ||
    lower.includes("relation")
  ) {
    return new Error("⚠️ Allergy service unavailable")
  }
  return new Error("⚠️ Allergy service unavailable")
}

async function runAllergyQuery<T>(
  builder: (tableName: "allergies" | "user_allergies") => any,
): Promise<T> {
  const first = await builder("allergies")
  if (!first.error) return first.data as T

  const firstMsg = first.error.message.toLowerCase()
  const canFallback =
    firstMsg.includes("allergies") || firstMsg.includes("schema cache") || firstMsg.includes("does not exist")
  if (!canFallback) throw mapAllergyError(first.error.message)

  const second = await builder("user_allergies")
  if (!second.error) return second.data as T
  throw mapAllergyError(second.error.message)
}
