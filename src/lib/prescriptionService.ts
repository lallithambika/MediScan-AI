import { supabase } from "./supabase"
import type { Prescription } from "./types"

type PrescriptionRow = {
  id: string
  created_at: string
  extracted_text: string
  medicines: Prescription["medicines"]
  image_url?: string | null
}

export async function savePrescription(input: {
  extractedText: string
  medicines: Prescription["medicines"]
  imageUrl?: string
}): Promise<Prescription> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  
  // Allow both authenticated and anonymous users
  // For authenticated users, set user_id; for anonymous users, leave it null
  const insertData: Record<string, unknown> = {
    extracted_text: input.extractedText,
    medicines: input.medicines,
    image_url: input.imageUrl,
  }
  
  // Only include user_id if user is authenticated
  if (user?.id) {
    insertData.user_id = user.id
  }

  const { data, error } = await supabase
    .from("prescriptions")
    .insert(insertData)
    .select("*")
    .single<PrescriptionRow>()

  if (error) throw new Error(`Failed to save prescription: ${error.message}`)
  return mapRowToPrescription(data)
}

export async function updatePrescriptionMedicines(
  prescriptionId: string,
  medicines: Prescription["medicines"],
): Promise<void> {
  const { error } = await supabase.from("prescriptions").update({ medicines }).eq("id", prescriptionId)
  if (error) throw new Error("Failed to save updated medicines.")
}

export async function fetchPrescriptionHistory(): Promise<Prescription[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let query = supabase.from("prescriptions").select("*").order("created_at", { ascending: false })

  // If user is authenticated, only fetch their own prescriptions
  // If not authenticated, anon RLS policy allows reading all (or you can restrict this)
  if (user?.id) {
    query = query.eq("user_id", user.id)
  }

  const { data, error } = await query.returns<PrescriptionRow[]>()

  if (error) throw new Error(`Failed to load history: ${error.message}`)
  return data.map(mapRowToPrescription)
}

export async function uploadPrescriptionImage(file: File): Promise<string> {
  const extension = file.name.split(".").pop() || "jpg"
  const filePath = `prescriptions/${Date.now()}.${extension}`

  const { error } = await supabase.storage.from("prescriptions").upload(filePath, file, {
    upsert: false,
  })
  if (error) throw new Error(`Image upload failed: ${error.message}`)

  const { data } = supabase.storage.from("prescriptions").getPublicUrl(filePath)
  return data.publicUrl
}

function mapRowToPrescription(row: PrescriptionRow): Prescription {
  return {
    id: row.id,
    createdAt: row.created_at,
    extractedText: row.extracted_text,
    medicines: row.medicines ?? [],
    imageUrl: row.image_url ?? undefined,
  }
}
