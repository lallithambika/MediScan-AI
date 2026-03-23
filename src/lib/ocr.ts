import type { OcrResult } from "./types"
import { extractPrescriptionText } from "./OCRProcessor"

const OCR_API_URL = import.meta.env.VITE_OCR_API_URL || "http://localhost:8000/ocr"

export interface OcrResponse {
  text?: string
  confidence?: number
  source?: string
  success?: boolean
  message?: string
  detail?: string
  error?: string
}

export async function extractTextFromFile(
  file: File,
  onProgress?: (value: number) => void,
): Promise<OcrResult & { source?: string }> {
  onProgress?.(0.15)
  try {
    const formData = new FormData()
    formData.append("file", file)
    
    const response = await fetch(OCR_API_URL, {
      method: "POST",
      body: formData,
    })
    
    const data = (await response.json()) as OcrResponse
    
    // Check if response indicates failure
    if (!response.ok || data.success === false) {
      throw new Error(data.detail || data.message || data.error || "Could not extract text clearly")
    }
    
    if (!data.text?.trim()) {
      throw new Error(data.message || "Backend OCR extracted no readable text")
    }
    
    onProgress?.(1)
    
    return {
      text: data.text,
      confidence: data.confidence ?? 0,
      source: data.source // "HuggingFace", "GoogleVision", "TextExtraction", etc.
    }
  } catch (backendErr) {
    // Fallback to local Tesseract.js OCR processing
    try {
      onProgress?.(0.3)
      const text = await extractPrescriptionText(file, (value) => {
        // Map 0-1 to 0.3-1.0 for progress
        onProgress?.(0.3 + value * 0.7)
      })
      
      if (!text.trim()) {
        throw new Error("Local OCR extraction produced no readable text. Image quality may be too low.")
      }
      
      return {
        text,
        source: "Local-Tesseract" // Fallback indicator
      }
    } catch (localErr) {
      const localMessage = localErr instanceof Error ? localErr.message : "Unknown OCR error"
      const backendMessage = backendErr instanceof Error ? backendErr.message : ""
      throw new Error(
        `${localMessage}${backendMessage ? ` and backend service not available` : ""}`
      )
    }
  }
}
