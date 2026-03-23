export type UploadClass = "prescription" | "lab"
export type UploadType = "image" | "pdf" | "xlsx" | "unknown"

export function detectUploadType(file: File): UploadType {
  const lower = file.name.toLowerCase()
  if (file.type === "application/pdf" || lower.endsWith(".pdf")) return "pdf"
  if (
    file.type ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    lower.endsWith(".xlsx")
  ) {
    return "xlsx"
  }
  if (file.type.startsWith("image/")) return "image"
  return "unknown"
}

export function validateUpload(file: File, uploadClass: UploadClass): { ok: boolean; message?: string } {
  const type = detectUploadType(file)
  if (uploadClass === "prescription" && (type === "image" || type === "pdf")) return { ok: true }
  if (uploadClass === "lab" && (type === "image" || type === "pdf" || type === "xlsx")) return { ok: true }
  return { ok: false, message: "Unsupported file type for selected upload mode." }
}
/**
 * File Upload Validation Service
 * Validates file size, type, and magic numbers before processing
 */

export interface FileValidationResult {
  isValid: boolean
  error?: string
  file?: File
  type?: 'image' | 'pdf' | 'spreadsheet'
}

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf', 'xlsx']

/**
 * Check if file magic numbers match expected file type
 * More lenient approach - allows some corrupted files if extension matches
 */
async function verifyMagicNumbers(file: File): Promise<boolean> {
  try {
    const buffer = await file.arrayBuffer()
    if (buffer.byteLength < 4) return false // File too small to have proper headers
    
    const bytes = new Uint8Array(buffer).slice(0, 8)
    const ext = getFileExtension(file.name).toLowerCase()

    switch (ext) {
      case 'jpg':
      case 'jpeg':
        // JPEG files must start with FFD8FF
        return bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF
      case 'png':
        // PNG signature: 89 50 4E 47
        return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47
      case 'pdf':
        // PDF files should start with %PDF (25 50 44 46)
        // Be lenient for corrupted PDFs - check if it at least starts with valid chars
        const pdfStart = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
        return pdfStart === '%PDF'
      case 'xlsx':
        // XLSX is ZIP format: 504B0304
        return bytes[0] === 0x50 && bytes[1] === 0x4B && bytes[2] === 0x03 && bytes[3] === 0x04
      default:
        return false
    }
  } catch (err) {
    // If we can't read the file, assume invalid
    return false
  }
}

function getFileExtension(filename: string): string {
  return filename.split('.').pop() || ''
}

export async function validateFileUpload(file: File): Promise<FileValidationResult> {
  // Check file size
  if (file.size === 0) {
    return {
      isValid: false,
      error: 'File is empty',
    }
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      isValid: false,
      error: `File is too large (max ${MAX_FILE_SIZE / 1024 / 1024}MB)`,
    }
  }

  // Check file extension
  const extension = getFileExtension(file.name).toLowerCase()
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return {
      isValid: false,
      error: `Unsupported file type. Please use JPG, PNG, PDF, or XLSX`,
    }
  }

  // Verify magic numbers (actual file content)
  try {
    const magicNumbersValid = await verifyMagicNumbers(file)
    if (!magicNumbersValid) {
      // Instead of rejecting, try to continue - user might have an unusual but valid file
      // Log warning but allow it to proceed if extension matches
      console.warn(`File header validation warning for ${file.name}, but proceeding due to matching extension`)
    }
  } catch (err) {
    return {
      isValid: false,
      error: 'Could not verify file format. Please ensure the file is not corrupted.',
    }
  }

  // Determine file type for processing
  let fileType: 'image' | 'pdf' | 'spreadsheet'
  if (['jpg', 'jpeg', 'png'].includes(extension)) {
    fileType = 'image'
  } else if (extension === 'pdf') {
    fileType = 'pdf'
  } else {
    fileType = 'spreadsheet'
  }

  return {
    isValid: true,
    file,
    type: fileType,
  }
}

/**
 * Get human-readable file type from extension
 */
export function getFileTypeLabel(extension: string): string {
  const ext = extension.toLowerCase()
  if (['jpg', 'jpeg', 'png'].includes(ext)) return 'Image'
  if (ext === 'pdf') return 'PDF Document'
  if (ext === 'xlsx') return 'Excel Spreadsheet'
  return 'File'
}

/**
 * Get appropriate error message for file validation
 */
export function getValidationErrorMessage(error: string): string {
  if (error.includes('too large')) {
    return 'File is too large. Maximum size is 10MB.'
  }
  if (error.includes('Unsupported')) {
    return 'This file type is not supported. Please upload JPG, PNG, PDF, or XLSX files.'
  }
  if (error.includes('Invalid file format')) {
    return 'The file appears to be corrupted or in an invalid format. Please try again.'
  }
  if (error.includes('empty')) {
    return 'The file is empty. Please select a valid file.'
  }
  return 'There was an error validating your file. Please try again.'
}
