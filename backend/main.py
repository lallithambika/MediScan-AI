import os
import logging
from io import BytesIO
from typing import Optional
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google.cloud import vision

try:
    from pypdf import PdfReader
except Exception:  # pragma: no cover - optional dependency fallback
    PdfReader = None

from ocr_hybrid import hybrid_ocr, get_ocr_status
from lab_test_extraction import extract_lab_tests_from_text, extract_lab_tests_strict


# ===== Pydantic Models =====
class LabOCRRequest(BaseModel):
    """Request model for lab OCR parsing endpoint"""
    ocr_text: str
    strict_mode: Optional[bool] = False


# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Ensure temp directory exists
os.makedirs("temp", exist_ok=True)

app = FastAPI(title="MediScan OCR Backend")

# Initialize OCR providers on startup
@app.on_event("startup")
async def startup_event():
    """Initialize OCR clients on startup"""
    logger.info("Initializing OCR backends...")
    status = get_ocr_status()
    logger.info(f"OCR Status: {status}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _load_credentials():
    """Load Google credentials (optional check)"""
    cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    if cred_path and not os.path.exists(cred_path):
        logger.warning("Google credentials file not found at configured path")


def _mime_kind(content_type: Optional[str], filename: str) -> str:
    """Detect file type from MIME type or extension"""
    ct = (content_type or "").lower()
    lower_name = filename.lower()
    if ct.startswith("image/") or lower_name.endswith((".jpg", ".jpeg", ".png", ".webp")):
        return "image"
    if ct == "application/pdf" or lower_name.endswith(".pdf"):
        return "pdf"
    return "unknown"


def _estimate_confidence(raw_text: str) -> int:
    """Estimate confidence based on extracted text length"""
    text_len = len(raw_text.strip())
    if text_len > 1000:
        return 90
    if text_len > 500:
        return 85
    if text_len > 200:
        return 80
    if text_len > 80:
        return 72
    return 60



@app.get("/health")
async def health():
    """Health check endpoint"""
    ocr_status = get_ocr_status()
    return {
        "status": "healthy",
        "ocr_providers": ocr_status
    }


@app.post("/ocr")
async def ocr(file: UploadFile = File(...)):
    """
    Hybrid OCR endpoint
    Primary: Hugging Face
    Fallback: Google Cloud Vision
    """
    kind = _mime_kind(file.content_type, file.filename or "")
    if kind == "unknown":
        raise HTTPException(status_code=400, detail="Invalid file format. Use image or PDF.")

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    extracted_text = ""
    confidence = 0
    source = None
    success = False

    if kind == "image":
        # Use hybrid OCR for images
        logger.info(f"Processing image: {file.filename}")
        result = hybrid_ocr(file_bytes, file.filename or "image.jpg")
        
        extracted_text = result.get("text", "")
        source = result.get("source")
        confidence = result.get("confidence", 0)
        success = result.get("success", False)
        
        if not success:
            error_msg = result.get("error", "Could not extract text clearly")
            return {
                "text": "",
                "confidence": 0,
                "source": None,
                "message": error_msg,
                "success": False
            }
    
    else:  # PDF
        # Try text extraction first (for text-based PDFs)
        logger.info(f"Processing PDF: {file.filename}")
        if PdfReader is not None:
            try:
                reader = PdfReader(BytesIO(file_bytes))
                pages = [(page.extract_text() or "").strip() for page in reader.pages]
                extracted_text = "\n".join([page for page in pages if page]).strip()
                
                if extracted_text and len(extracted_text.strip()) > 20:
                    confidence = _estimate_confidence(extracted_text)
                    source = "TextExtraction"
                    success = True
                    logger.info(f"PDF text extraction success: {len(extracted_text)} chars")
            
            except Exception as e:
                logger.warning(f"PDF text extraction failed: {e}")
                extracted_text = ""
        
        # If PDF is scanned (no text extracted), try OCR on all pages
        if not extracted_text:
            logger.info("PDF appears to be scanned, attempting OCR on all pages")
            try:
                from pdf2image import convert_from_bytes

                images = convert_from_bytes(file_bytes, dpi=300)
                page_texts = []
                page_confidences: list[int] = []

                for idx, image in enumerate(images):
                    img_bytes = BytesIO()
                    image.save(img_bytes, format="PNG")
                    img_bytes.seek(0)

                    result = hybrid_ocr(img_bytes.getvalue(), f"page_{idx + 1}.png")
                    page_result_text = str(result.get("text", "") or "").strip()
                    page_success = result.get("success", False)
                    page_confidence = result.get("confidence", 0)

                    if page_success and page_result_text:
                        page_texts.append(page_result_text)
                        page_confidences.append(page_confidence)
                        logger.info(f"Scanned PDF page {idx + 1} OCR success ({len(page_result_text)} chars)")
                    else:
                        logger.warning(f"Scanned PDF page {idx + 1} OCR failed or empty")

                if len(page_texts) > 0:
                    extracted_text = "\n\n".join(page_texts)
                    confidence = int(sum(page_confidences) / len(page_confidences)) if page_confidences else _estimate_confidence(extracted_text)
                    source = "PaddleOCR-VL"
                    success = True
                    logger.info(f"Scanned PDF OCR success across {len(page_texts)} pages via {source}")
                else:
                    logger.warning("Scanned PDF OCR did not extract text from any page")

            except ImportError:
                logger.error("pdf2image not installed. Cannot process scanned PDFs.")
                return {
                    "text": "",
                    "confidence": 0,
                    "source": None,
                    "message": "Scanned PDF processing requires additional setup",
                    "success": False
                }
            except Exception as e:
                logger.error(f"Scanned PDF OCR error: {e}")

    if not extracted_text.strip():
        return {
            "text": "",
            "confidence": 0,
            "source": source,
            "message": "Could not extract text clearly. Please try a clearer image or enter text manually.",
            "success": False
        }

    return {
        "text": extracted_text,
        "confidence": confidence,
        "source": source,
        "success": True
    }


@app.post("/lab-ocr")
async def parse_lab_ocr(request: LabOCRRequest):
    """
    Parse lab test data from OCR text
    Accepts: {"ocr_text": "Hemoglobin: 13.5 g/dL\nGlucose: 105 mg/dL", "strict_mode": false}
    Returns: {"tests": [...], "success": true}
    """
    ocr_text = request.ocr_text.strip()
    strict_mode = request.strict_mode
    
    if not ocr_text:
        raise HTTPException(status_code=400, detail="ocr_text is required")
    
    try:
        # Extract tests from OCR text
        if strict_mode:
            tests = extract_lab_tests_strict(ocr_text)
        else:
            tests = extract_lab_tests_from_text(ocr_text)
        
        # Convert to dict format for response
        tests_data = [
            {
                "testName": test.test_name,
                "value": test.value,
                "unit": test.unit,
                "date": test.date,
                "confidence": test.confidence
            }
            for test in tests
        ]
        
        logger.info(f"Extracted {len(tests_data)} lab tests from OCR text")
        
        return {
            "tests": tests_data,
            "count": len(tests_data),
            "success": True
        }
    
    except Exception as e:
        logger.error(f"Error parsing lab OCR: {e}")
        raise HTTPException(status_code=500, detail=f"Error parsing lab data: {str(e)}")

