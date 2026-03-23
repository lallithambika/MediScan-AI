"""
Hybrid OCR System for MediScan
Primary: PaddleOCR-VL (PaddlePaddle)
Fallbacks: HF Multilingual & Google Cloud Vision
"""

import os
import logging
import base64
from typing import Optional, Tuple
from io import BytesIO
import tempfile

from dotenv import load_dotenv
from google.cloud import vision
from gradio_client import Client, handle_file
import easyocr

# Load environment variables
load_dotenv()

logger = logging.getLogger(__name__)

# Initialize clients
HF_PADDLE_CLIENT = None
HF_SECONDARY_CLIENT = None
GOOGLE_CLIENT = None
EASYOCR_READER = None


def _init_paddle_client():
    """Initialize PaddleOCR-VL client lazily"""
    global HF_PADDLE_CLIENT
    if HF_PADDLE_CLIENT is None:
        try:
            # High-speed OCR Space requested by user
            HF_PADDLE_CLIENT = Client("PaddlePaddle/PaddleOCR-VL_Online_Demo")
            logger.info("PaddleOCR-VL client initialized")
        except Exception as e:
            logger.warning(f"Failed to initialize Paddle client: {e}")
            HF_PADDLE_CLIENT = False
    return HF_PADDLE_CLIENT if HF_PADDLE_CLIENT is not False else None


def _init_hf_secondary_client():
    """Initialize Secondary Hugging Face client (Fallback) - Disabled"""
    # Secondary HF client disabled due to space availability issues
    # We now rely on EasyOCR as the local fallback
    return None


def _init_google_client():
    """Initialize Google Vision client"""
    global GOOGLE_CLIENT
    if GOOGLE_CLIENT is None:
        cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
        if not cred_path or not os.path.exists(cred_path):
            logger.warning("Google credentials not configured")
            GOOGLE_CLIENT = False
            return None
        
        try:
            os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = cred_path
            GOOGLE_CLIENT = vision.ImageAnnotatorClient()
            logger.info("Google Vision client initialized")
        except Exception as e:
            logger.warning(f"Failed to initialize Google client: {e}")
            GOOGLE_CLIENT = False
    
    return GOOGLE_CLIENT if GOOGLE_CLIENT is not False else None


def _init_easyocr_reader():
    """Initialize EasyOCR reader lazily with timeout"""
    global EASYOCR_READER
    if EASYOCR_READER is None:
        try:
            # Initialize EasyOCR with English (can add more languages if needed)
            # Use CPU only to avoid GPU issues
            import torch
            torch.set_num_threads(1)  # Limit CPU threads for faster init
            
            EASYOCR_READER = easyocr.Reader(['en'], gpu=False)  # Force CPU
            logger.info("EasyOCR reader initialized (CPU mode)")
        except Exception as e:
            logger.warning(f"Failed to initialize EasyOCR: {e}")
            EASYOCR_READER = False
    return EASYOCR_READER if EASYOCR_READER is not False else None


def _is_empty_or_low_quality(text: str, min_length: int = 20) -> bool:
    """Check if extracted text is empty or too short"""
    return not text or len(text.strip()) < min_length


def _estimate_confidence(text: str, source: str = "generic") -> int:
    """Estimate OCR confidence based on text quality"""
    text_len = len(text.strip())
    
    # Different baselines per source
    if source == "PaddleOCR-VL":
        if text_len > 1000:
            return 98
        if text_len > 500:
            return 95
        if text_len > 200:
            return 90
        if text_len > 80:
            return 85
        return 70
    
    if source == "huggingface":
        if text_len > 1000:
            return 95
        if text_len > 500:
            return 90
        if text_len > 200:
            return 85
        if text_len > 80:
            return 75
        return 60
    
    elif source == "google":
        if text_len > 1000:
            return 92
        if text_len > 500:
            return 88
        if text_len > 200:
            return 82
        if text_len > 80:
            return 72
        return 55
    
    # Generic fallback
    if text_len > 1000:
        return 85
    if text_len > 500:
        return 80
    if text_len > 200:
        return 75
    if text_len > 80:
        return 70
    return 50


def hf_ocr(file_path: str) -> Optional[Tuple[str, int]]:
    """
    Extract text using Primary Hugging Face OCR pipeline (PaddleOCR-VL)
    Supports multiple API endpoints in the Space and applies fallback logic.
    """
    try:
        client = _init_paddle_client()
        if not client:
            return None

        logger.info(f"Calling PaddleOCR-VL for {file_path}")

        api_candidates = ["/parse_doc_router", "/parse_vl_router", "/parse_vl_router_1"]
        extracted_text = ""

        for api_name in api_candidates:
            try:
                result = client.predict(
                    fp=handle_file(file_path),
                    use_chart=False,
                    use_unwarping=False,
                    use_orientation=False,
                    api_name=api_name
                )

                # result may be str or tuple/list
                if isinstance(result, (list, tuple)) and len(result) > 0:
                    candidate = result[0]
                elif isinstance(result, str):
                    candidate = result
                else:
                    candidate = ""

                if isinstance(candidate, str):
                    candidate = candidate.strip()
                else:
                    candidate = ""

                logger.info(f"PaddleOCR returned {api_name}: length={len(candidate)}")

                if not _is_empty_or_low_quality(candidate):
                    extracted_text = candidate
                    logger.info(f"PaddleOCR success using {api_name}")
                    break
                else:
                    logger.warning(f"PaddleOCR candidate from {api_name} is low-quality or empty")

            except Exception as e:
                logger.warning(f"PaddleOCR endpoint {api_name} failed for {file_path}: {e}")
                continue

        if not extracted_text:
            return None

        confidence = _estimate_confidence(extracted_text, "huggingface")
        return (extracted_text, confidence)

    except Exception as e:
        logger.error(f"Primary HF OCR error: {e}")
        return None


def secondary_hf_ocr(file_path: str) -> Optional[Tuple[str, int]]:
    """
    Extract text using Secondary Hugging Face Fallback (tom_doerr/ocr_multilingual)
    """
    try:
        client = _init_hf_secondary_client()
        if not client:
            return None
        
        logger.info(f"Calling Secondary HF OCR for {file_path}")
        
        # This space usually takes a file directly or path
        result = client.predict(
            image=handle_file(file_path),
            api_name="/predict"
        )
        
        extracted_text = result if isinstance(result, str) else (result[0] if result else "")
        
        if _is_empty_or_low_quality(extracted_text, min_length=10):
            return None
        
        confidence = _estimate_confidence(extracted_text, "huggingface") - 10 # Slightly lower confidence
        return (extracted_text, confidence)
    
    except Exception as e:
        logger.error(f"Secondary HF OCR error: {e}")
        return None


def google_ocr(file_bytes: bytes) -> Optional[Tuple[str, int]]:
    """
    Extract text using Google Cloud Vision API
    
    Args:
        file_bytes: Image file content as bytes
    
    Returns:
        Tuple of (extracted_text, confidence) or None if failed
    """
    try:
        client = _init_google_client()
        if not client:
            logger.warning("Google client not available")
            return None
        
        logger.info("Calling Google Vision OCR")
        
        image = vision.Image(content=file_bytes)
        response = client.text_detection(image=image)
        
        if response.error.message:
            logger.error(f"Google API error: {response.error.message}")
            return None
        
        annotations = response.text_annotations
        if not annotations:
            logger.warning("Google Vision returned no annotations")
            return None
        
        extracted_text = annotations[0].description or ""
        
        if _is_empty_or_low_quality(extracted_text):
            logger.warning("Google OCR returned low-quality text")
            return None
        
        confidence = _estimate_confidence(extracted_text, "google")
        logger.info(f"Google OCR success: {len(extracted_text)} chars, confidence {confidence}")
        
        return (extracted_text, confidence)
    
    except Exception as e:
        logger.error(f"Google OCR error: {e}")
        return None


def easyocr_local(file_path: str) -> Optional[Tuple[str, int]]:
    """
    Extract text using local EasyOCR (offline fallback)
    
    Args:
        file_path: Path to image file
    
    Returns:
        Tuple of (extracted_text, confidence) or None if failed
    """
    try:
        reader = _init_easyocr_reader()
        if not reader:
            logger.warning("EasyOCR reader not available")
            return None
        
        logger.info(f"Calling EasyOCR for {file_path}")
        
        # EasyOCR returns list of tuples: [(bbox, text, confidence), ...]
        results = reader.readtext(file_path)
        
        if not results:
            logger.warning("EasyOCR returned no results")
            return None
        
        # Combine all detected text
        extracted_text = " ".join([result[1] for result in results if result[1]])
        
        if _is_empty_or_low_quality(extracted_text):
            logger.warning("EasyOCR returned low-quality text")
            return None
        
        # Calculate average confidence
        confidences = [result[2] for result in results if result[2]]
        avg_confidence = sum(confidences) / len(confidences) if confidences else 0.5
        
        # Convert to percentage and adjust for our system
        confidence = int(avg_confidence * 100)
        confidence = min(confidence, 85)  # Cap at 85% for local OCR
        
        logger.info(f"EasyOCR success: {len(extracted_text)} chars, confidence {confidence}")
        
        return (extracted_text, confidence)
    
    except Exception as e:
        logger.error(f"EasyOCR error: {e}")
        return None


def hybrid_ocr(file_bytes: bytes, filename: str) -> dict:
    """
    Hybrid OCR pipeline: Primary HF -> Secondary HF -> Google Vision
    """
    temp_file_path = None
    try:
        # Create temporary file for HF
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=os.path.splitext(filename)[-1],
            dir="temp"
        ) as tmp_file:
            tmp_file.write(file_bytes)
            temp_file_path = tmp_file.name
        
        # 1. PaddleOCR-VL (User Requested - Primary)
        hf_result = hf_ocr(temp_file_path)
        if hf_result:
            text, confidence = hf_result
            return {
                "text": text,
                "source": "PaddleOCR-VL",
                "confidence": confidence,
                "success": True,
                "error": None
            }
        
        # 2. Secondary HF Fallback - Disabled
        logger.info("Primary HF failed, trying Google Vision")
    
    except Exception as e:
        logger.error(f"HF processing error: {e}")
    
    finally:
        if temp_file_path and os.path.exists(temp_file_path):
            try: os.remove(temp_file_path)
            except: pass
    
    # 3. Fallback to Google Vision
    google_result = google_ocr(file_bytes)
    if google_result:
        text, confidence = google_result
        return {
            "text": text,
            "source": "GoogleVision",
            "confidence": confidence,
            "success": True,
            "error": None
        }
    
    # 4. Final fallback to local EasyOCR
    logger.info("Google Vision failed, trying local EasyOCR")
    if temp_file_path and os.path.exists(temp_file_path):
        easy_result = easyocr_local(temp_file_path)
        if easy_result:
            text, confidence = easy_result
            return {
                "text": text,
                "source": "EasyOCR-Local",
                "confidence": confidence,
                "success": True,
                "error": None
            }
    
    # All failed
    logger.error("All OCR methods failed")
    
    # Special message for Google Vision billing issue if detected
    error_msg = "Could not extract text. "
    if os.getenv("GOOGLE_APPLICATION_CREDENTIALS"):
        error_msg += "Your Google Vision API requires billing to be enabled. "
    error_msg += "Please try a clearer image or enter text manually."

    return {
        "text": "",
        "source": None,
        "confidence": 0,
        "success": False,
        "error": error_msg
    }


def get_ocr_status() -> dict:
    """Get status of OCR providers"""
    paddle_available = _init_paddle_client() is not None
    hf_s_available = _init_hf_secondary_client() is not None
    google_available = _init_google_client() is not None
    easyocr_available = _init_easyocr_reader() is not None
    
    return {
        "paddle_ocr": paddle_available,
        "huggingface_fallback": hf_s_available,
        "google_vision": google_available,
        "easyocr_local": easyocr_available,
        "ready": paddle_available or hf_s_available or google_available or easyocr_available
    }
