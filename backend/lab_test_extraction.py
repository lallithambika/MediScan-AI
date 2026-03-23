"""
Lab Test Extraction Module
Robust extraction of lab test values from OCR text with confidence scoring
"""

import re
from datetime import datetime
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass


@dataclass
class ExtractedLabTest:
    """Represents an extracted lab test"""
    test_name: str
    value: float
    unit: str
    date: Optional[str] = None
    confidence: float = 0.0


def _extract_date(text: str) -> Optional[str]:
    """
    Extract date from text in multiple formats
    Returns ISO format date string or None
    """
    # ISO format: YYYY-MM-DD
    iso_match = re.search(r'(\d{4})-(\d{2})-(\d{2})', text)
    if iso_match:
        return iso_match.group(0)

    # DD/MM/YYYY format
    ddmmyyyy_match = re.search(r'(\d{1,2})/(\d{1,2})/(\d{4})', text)
    if ddmmyyyy_match:
        day, month, year = ddmmyyyy_match.groups()
        return f"{year}-{month.zfill(2)}-{day.zfill(2)}"

    # MM/DD/YYYY format
    mmddyyyy_match = re.search(r'(\d{1,2})/(\d{1,2})/(\d{4})', text)
    if mmddyyyy_match:
        month, day, year = mmddyyyy_match.groups()
        return f"{year}-{month.zfill(2)}-{day.zfill(2)}"

    # Month name format: "22 Mar 2026" or "March 22, 2026"
    month_match = re.search(
        r'(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[,\s]+(\d{4})',
        text,
        re.IGNORECASE
    )
    if month_match:
        day, month_name, year = month_match.groups()
        months = {
            'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04',
            'may': '05', 'jun': '06', 'jul': '07', 'aug': '08',
            'sep': '09', 'oct': '10', 'nov': '11', 'dec': '12'
        }
        month_num = months.get(month_name.lower()[:3], '01')
        return f"{year}-{month_num}-{day.zfill(2)}"

    return None


def _normalize_unit(unit: str) -> str:
    """Normalize unit variations to standard forms"""
    unit_lower = unit.lower().strip()
    
    # Normalize whitespace and special chars
    unit_lower = re.sub(r'\s+', '', unit_lower)
    
    # Handle variations
    if 'g/dl' in unit_lower or 'g/100ml' in unit_lower:
        return 'g/dL'
    if 'mg/dl' in unit_lower or 'mg/100ml' in unit_lower:
        return 'mg/dL'
    if 'mmol/l' in unit_lower or 'mmol/l' in unit_lower:
        return 'mmol/L'
    if 'meq/l' in unit_lower:
        return 'mEq/L'
    if 'iu/ml' in unit_lower:
        return 'IU/mL'
    if 'cells/ul' in unit_lower or 'cells/μl' in unit_lower or '/ul' in unit_lower:
        return 'cells/μL'
    if 'ng/ml' in unit_lower:
        return 'ng/mL'
    if '/mm3' in unit_lower:
        return '/mm³'
    
    return unit.strip()


def _calculate_confidence(test_name: str, value: float, unit: str) -> float:
    """
    Calculate confidence score (0-100) based on:
    - Value reasonableness
    - Unit validity
    - Test name recognition
    """
    score = 50.0  # Base score
    
    # Value reasonableness checks
    if 0 <= value <= 10000:
        score += 20
    else:
        score -= 30
    
    # Unit validity (known units get +15)
    known_units = {
        'g/dL', 'mg/dL', 'mmol/L', 'mEq/L', 'IU/mL',
        'cells/μL', 'ng/mL', '/mm³', 'U/L', 'mg/L',
        '%', 'mmol', 'mg', 'g', 'pg', 'fl', 'fL'
    }
    if unit in known_units or any(u in unit for u in known_units):
        score += 15
    
    # Test name recognition (common tests get +10)
    common_tests = {
        'hemoglobin', 'hgb', 'hb', 'glucose', 'creatinine',
        'urea', 'sodium', 'potassium', 'chloride', 'calcium',
        'phosphate', 'magnesium', 'albumin', 'protein',
        'tbili', 'ast', 'alt', 'alp', 'ldh', 'ck',
        'troponin', 'myoglobin', 'tsh', 't3', 't4',
        'cholesterol', 'triglycerides', 'ldl', 'hdl',
        'wbc', 'rbc', 'plt', 'mcv', 'mch', 'mchc'
    }
    if any(ct in test_name.lower() for ct in common_tests):
        score += 10
    
    return min(100.0, max(0.0, score))


def extract_lab_tests_from_text(text: str) -> List[ExtractedLabTest]:
    """
    Extract lab test values from OCR text using multiple regex patterns
    
    Args:
        text: Raw OCR text containing lab test information
    
    Returns:
        List of ExtractedLabTest objects with confidence scores
    """
    if not text or not text.strip():
        return []
    
    tests = []
    seen_tests = set()
    
    # Pattern 1: "Test Name: value unit" (common in structured reports)
    pattern1 = r'([A-Za-z\s\-/\(\)]+?):\s*([\d.]+)\s*([a-zA-Z/%°\-]+)'
    
    # Pattern 2: "Test Name - value unit" (dash separator)
    pattern2 = r'([A-Za-z\s\-/\(\)]+?)\s*-\s*([\d.]+)\s*([a-zA-Z/%°\-]+)'
    
    # Pattern 3: "Test Name\tvalue\tunit" (tab-separated)
    pattern3 = r'([A-Za-z\s\-/\(\)]+?)\t+([\d.]+)\t+([a-zA-Z/%°\-]+)'
    
    # Pattern 4: "Test Name value unit" (space-separated, but with word boundary)
    pattern4 = r'\b([A-Za-z\s\-/\(\)]{3,30})\s+([\d.]+)\s*([a-zA-Z/%°\-]{1,10})\b'
    
    # Pattern 5: "Test Name (unit): value"
    pattern5 = r'([A-Za-z\s\-/\(\)]+?)\s*\(([a-zA-Z/%°\-]+)\):\s*([\d.]+)'
    
    patterns = [
        (pattern1, (1, 2, 3)),  # (name_group, value_group, unit_group)
        (pattern2, (1, 2, 3)),
        (pattern3, (1, 2, 3)),
        (pattern4, (1, 2, 3)),
        (pattern5, (1, 3, 2)),  # Note: unit and value swapped
    ]
    
    # Extract date if present
    extracted_date = _extract_date(text)
    
    # Try each pattern
    for pattern, (name_idx, value_idx, unit_idx) in patterns:
        matches = re.finditer(pattern, text)
        
        for match in matches:
            try:
                groups = match.groups()
                test_name = groups[name_idx - 1].strip()
                value_str = groups[value_idx - 1].strip()
                unit = groups[unit_idx - 1].strip()
                
                # Skip invalid cases
                if not test_name or len(test_name) < 2:
                    continue
                
                # Parse value
                try:
                    value = float(value_str)
                except (ValueError, IndexError):
                    continue
                
                # Normalize unit
                normalized_unit = _normalize_unit(unit)
                
                # Create test key to avoid duplicates
                test_key = f"{test_name.lower().strip()}_{value}_{normalized_unit}"
                if test_key in seen_tests:
                    continue
                seen_tests.add(test_key)
                
                # Calculate confidence
                confidence = _calculate_confidence(test_name, value, normalized_unit)
                
                tests.append(ExtractedLabTest(
                    test_name=test_name,
                    value=value,
                    unit=normalized_unit,
                    date=extracted_date,
                    confidence=confidence
                ))
            
            except (IndexError, ValueError):
                continue
    
    # Sort by confidence descending
    tests.sort(key=lambda t: t.confidence, reverse=True)
    
    return tests


def extract_lab_tests_strict(text: str, min_confidence: float = 0.60) -> List[ExtractedLabTest]:
    """
    Extract lab tests with strict filtering (high confidence only)
    
    Args:
        text: Raw OCR text
        min_confidence: Minimum confidence threshold (0-1)
    
    Returns:
        List of high-confidence ExtractedLabTest objects
    """
    all_tests = extract_lab_tests_from_text(text)
    return [t for t in all_tests if t.confidence / 100.0 >= min_confidence]


def extract_lab_tests_multi_pass(text: str) -> List[ExtractedLabTest]:
    """
    Extract lab tests using multi-pass strategy for maximum coverage
    
    Args:
        text: Raw OCR text
    
    Returns:
        List of all extracted tests, combined from multiple strategies
    """
    # First pass: strict extraction (high confidence only)
    primary_tests = extract_lab_tests_strict(text, min_confidence=0.60)
    
    if primary_tests:
        return primary_tests
    
    # Fallback: all extractions if strict mode yields nothing
    return extract_lab_tests_from_text(text)
