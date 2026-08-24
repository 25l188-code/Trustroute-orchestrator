import io
import re
import os
import json
import logging
from flask import Blueprint, request, jsonify
from PIL import Image
import pypdf
import docx
import pandas as pd
from backend.services.ollama_service import OllamaService
from backend.config.settings import Config

logger = logging.getLogger(__name__)

refiner_bp = Blueprint('refiner', __name__)
ollama_service = OllamaService()

# Regex patterns for PII redaction
PII_PATTERNS = {
    "credit_card": re.compile(r'\b(?:\d[ -]*?){13,16}\b'),
    "ssn": re.compile(r'\b\d{3}-\d{2}-\d{4}\b'),
    "email": re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'),
    "phone": re.compile(r'\b(?:\+?\d{1,3}[- ]?)?\(?\d{3}\)?[- ]?\d{3}[- ]?\d{4}\b')
}

def redact_pii(text: str) -> tuple[str, int]:
    """Redacts PII from text using regex and returns the redacted text and count of items removed."""
    redacted_text = text
    redacted_count = 0
    
    for label, pattern in PII_PATTERNS.items():
        matches = pattern.findall(redacted_text)
        redacted_count += len(matches)
        redacted_text = pattern.sub(f"[REDACTED_{label.upper()}]", redacted_text)
        
    return redacted_text, redacted_count

def remove_duplicates(text: str) -> str:
    """Removes duplicate lines from text while preserving order."""
    lines = text.splitlines()
    seen = set()
    unique_lines = []
    for line in lines:
        stripped = line.strip()
        if stripped not in seen:
            seen.add(stripped)
            unique_lines.append(line)
    return "\n".join(unique_lines)

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extracts text from PDF bytes."""
    pdf_file = io.BytesIO(file_bytes)
    reader = pypdf.PdfReader(pdf_file)
    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text

def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extracts text from DOCX bytes."""
    docx_file = io.BytesIO(file_bytes)
    doc = docx.Document(docx_file)
    return "\n".join([paragraph.text for paragraph in doc.paragraphs])

def extract_text_from_excel(file_bytes: bytes) -> str:
    """Extracts text/CSV representation from Excel bytes."""
    excel_file = io.BytesIO(file_bytes)
    # Read all sheets
    xls = pd.ExcelFile(excel_file)
    sheets_text = []
    for sheet_name in xls.sheet_names:
        df = xls.parse(sheet_name)
        sheets_text.append(f"Sheet: {sheet_name}\n" + df.to_csv(index=False))
    return "\n\n".join(sheets_text)

def compress_image(image_bytes: bytes) -> tuple[bytes, float, float]:
    """
    Strips image metadata, resizes to max 800x800, converts to grayscale,
    and returns (compressed_bytes, original_kb, refined_kb).
    """
    orig_kb = len(image_bytes) / 1024.0
    
    img = Image.open(io.BytesIO(image_bytes))
    
    # 1. Strip metadata & convert to grayscale (L mode)
    img_gray = img.convert("L")
    
    # 2. Resize maintaining aspect ratio
    img_gray.thumbnail((800, 800))
    
    # 3. Save as compressed JPEG
    out_io = io.BytesIO()
    img_gray.save(out_io, format="JPEG", quality=70, optimize=True)
    compressed_bytes = out_io.getvalue()
    
    refined_kb = len(compressed_bytes) / 1024.0
    return compressed_bytes, orig_kb, refined_kb

@refiner_bp.route('/refine', methods=['POST'])
def refine_payload():
    """
    POST /refine
    Expects either raw JSON payload or files.
    """
    try:
        original_size_kb = 0.0
        refined_size_kb = 0.0
        extracted_content = ""
        pii_removed_count = 0
        file_name = "text_input"
        file_type = "text"
        
        # 1. Handle File Uploads (multipart/form-data)
        if request.files:
            uploaded_file = next(iter(request.files.values()))
            file_name = uploaded_file.filename
            file_bytes = uploaded_file.read()
            original_size_kb = len(file_bytes) / 1024.0
            
            ext = os.path.splitext(file_name)[1].lower()
            if ext == '.pdf':
                file_type = "pdf"
                extracted_content = extract_text_from_pdf(file_bytes)
            elif ext in ['.docx', '.doc']:
                file_type = "docx"
                extracted_content = extract_text_from_docx(file_bytes)
            elif ext in ['.xlsx', '.xls']:
                file_type = "xlsx"
                extracted_content = extract_text_from_excel(file_bytes)
            elif ext == '.csv':
                file_type = "csv"
                extracted_content = file_bytes.decode('utf-8', errors='ignore')
            elif ext in ['.png', '.jpg', '.jpeg', '.webp']:
                file_type = "image"
                # Process image size reduction
                comp_bytes, orig_kb, ref_kb = compress_image(file_bytes)
                original_size_kb = orig_kb
                refined_size_kb = ref_kb
                
                # For images, we simulate content extraction (e.g. metadata summary or simple OCR)
                # In production, we'd pass to a local vision model, but since we are edge,
                # we summarize that an image was received and compressed.
                extracted_content = f"IMAGE_METRICS: name={file_name}, compressed_grayscale=true, original_size={orig_kb:.2f}KB, refined_size={ref_kb:.2f}KB. Processing instruction: Extract text features."
            else:
                file_type = "text"
                extracted_content = file_bytes.decode('utf-8', errors='ignore')
        
        # 2. Handle raw JSON string inputs
        elif request.json:
            data = request.json
            prompt = data.get("prompt", "")
            file_name = data.get("name", "text_goal")
            file_type = "text"
            extracted_content = prompt
            original_size_kb = len(prompt.encode('utf-8')) / 1024.0
            
        else:
            return jsonify({"status": "error", "message": "No input provided. Send files or JSON prompt."}), 400

        # -- REFINEMENT PIPELINE --
        
        # Redact PII
        redacted_content, pii_count = redact_pii(extracted_content)
        pii_removed_count += pii_count
        
        # Remove duplicate data
        deduplicated = remove_duplicates(redacted_content)
        
        # Strip metadata from string
        cleaned_text = deduplicated.strip()
        
        # Calculate intermediate size for strings
        if file_type != "image":
            refined_size_kb = len(cleaned_text.encode('utf-8')) / 1024.0
            
        # Local LLM Summarization using Ollama
        # Use small local model configurable in settings
        model_name = request.args.get("model", Config.DEFAULT_LOCAL_MODEL)
        
        # Let's perform a fast summarization to reduce payload even further
        system_prompt = "You are a local edge refinement engine. Summarize the user text into essential information only. Strip any conversational fluff. Return output in JSON format if requested."
        
        # Summarize using local Ollama model
        # To avoid infinite loop or heavy load, we check if it is already compressed.
        # If the input is extremely small, we don't need Ollama summarization.
        if len(cleaned_text) > 100:
            summary_prompt = f"Please extract the core intent, entities, and numeric parameters from the following text as a brief summary: {cleaned_text}"
            summary, inf_time = ollama_service.generate(model_name, summary_prompt, system_prompt=system_prompt)
            final_payload = summary
            if file_type != "image":
                refined_size_kb = len(final_payload.encode('utf-8')) / 1024.0
        else:
            final_payload = cleaned_text
            inf_time = 0.0

        compression_pct = 0.0
        if original_size_kb > 0:
            compression_pct = ((original_size_kb - refined_size_kb) / original_size_kb) * 100.0
            # Clamp between 0 and 100
            compression_pct = max(0.0, min(100.0, compression_pct))
            
        return jsonify({
            "status": "success",
            "file_name": file_name,
            "file_type": file_type,
            "original_size_kb": round(original_size_kb, 2),
            "refined_size_kb": round(refined_size_kb, 2),
            "compression_pct": round(compression_pct, 1),
            "pii_removed_count": pii_removed_count,
            "refined_payload": final_payload,
            "inference_time_sec": round(inf_time, 3)
        }), 200
        
    except Exception as e:
        logger.error(f"Refiner route failed: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500
