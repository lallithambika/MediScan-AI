import Tesseract from "tesseract.js"
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist"
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.mjs?url"
import { extractExpiryDatesFromOCR } from "./expiryUtils"

GlobalWorkerOptions.workerSrc = pdfWorkerUrl

function isPdf(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
}

/**
 * Extract both OCR text and expiry dates from a prescription file
 * @param file - The prescription image or PDF
 * @param onProgress - Progress callback for image OCR
 * @returns Object with extracted text and found expiry dates
 */
export async function extractPrescriptionWithExpiry(
  file: File,
  onProgress?: (value: number) => void,
): Promise<{ text: string; expiryDates: string[] }> {
  const text = await extractPrescriptionText(file, onProgress)
  const expiryDates = extractExpiryDatesFromOCR(text)
  return { text, expiryDates }
}

export async function extractPrescriptionText(
  file: File,
  onProgress?: (value: number) => void,
): Promise<string> {
  if (isPdf(file)) {
    return extractPdfText(file)
  }
  return extractImageText(file, onProgress)
}

async function extractImageText(file: File, onProgress?: (value: number) => void): Promise<string> {
  try {
    // Use English language model with custom settings
    const result = await Tesseract.recognize(file, "eng", {
      logger(message: { status: string; progress?: number }) {
        if (message.status === "recognizing text" && onProgress) {
          onProgress(message.progress ?? 0)
        }
      },
    })
    
    const text = result.data.text ?? ""
    
    // If text is very short or mostly junk, return empty
    if (!text.trim() || text.length < 5) {
      throw new Error("OCR extracted no readable text. Image may be too low quality.")
    }
    
    return text
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown OCR error"
    throw new Error(`OCR processing failed: ${message}. Please try a clearer image or enter medicines manually.`)
  }
}

async function extractPdfText(file: File): Promise<string> {
  try {
    const bytes = await file.arrayBuffer()
    const doc = await getDocument({ data: bytes }).promise
    const pages: string[] = []
    
    // Try to extract text from each page
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
      try {
        const page = await doc.getPage(pageNum)
        const textContent = await page.getTextContent()
        const pageText = textContent.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .trim()
        if (pageText) pages.push(pageText)
      } catch (pageErr) {
        // If extracting text from a page fails, continue with other pages
        console.warn(`Could not extract text from page ${pageNum}`)
      }
    }
    
    const fullText = pages.join("\n")
    
    // If no text extracted, PDF might be scanned
    if (!fullText.trim()) {
      throw new Error("No text found. This appears to be a scanned PDF. Please upload a clearer image for OCR processing.")
    }
    
    return fullText
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown PDF parse error"
    throw new Error(`PDF text extraction failed: ${message}`)
  }
}
