import re
import json
import logging
from flask import Blueprint, request, jsonify
from backend.services.ollama_service import OllamaService
from backend.config.settings import Config

logger = logging.getLogger(__name__)

verification_bp = Blueprint('verification', __name__)
ollama_service = OllamaService()

def calculate_word_overlap(source: str, output: str) -> float:
    """Computes Jaccard word overlap similarity between source and output."""
    def tokenize(text):
        return set(re.findall(r'\b\w+\b', text.lower()))
    
    src_words = tokenize(source)
    out_words = tokenize(output)
    
    if not src_words:
        return 100.0
        
    intersection = src_words.intersection(out_words)
    union = src_words.union(out_words)
    return (len(intersection) / len(union)) * 100.0

def verify_output(source: str, output: str, request_json: bool = False, run_second_model: bool = False) -> tuple[int, list[str], str]:
    """
    Verifies output against source.
    Returns: (trust_score, warnings_list, second_model_result)
    """
    score = 100
    warnings = []
    second_model_res = "Not Run"
    
    # 1. Source Document Comparison (Numerical & Term retention)
    # Extract numbers from source
    numbers = set(re.findall(r'\b\d+(?:\.\d+)?\b', source))
    # Exclude small single digits to reduce noise
    numbers = {n for n in numbers if len(n) > 1 or n in ['0', '3', '5']} 
    
    missing_numbers = []
    for num in numbers:
        if num not in output:
            missing_numbers.append(num)
            
    if missing_numbers:
        penalty = min(30, len(missing_numbers) * 10)
        score -= penalty
        warnings.append(f"Missing numerical values from source: {', '.join(missing_numbers)}")

    # Calculate general word overlap
    overlap = calculate_word_overlap(source, output)
    # Refined summaries might naturally have lower word overlap, so we calibrate
    if overlap < 10.0:
        score -= 20
        warnings.append(f"Low semantic word overlap with source document ({overlap:.1f}%).")

    # 2. Internal Consistency & Format check
    # Check for failure keywords in output
    failure_keywords = ["cannot answer", "don't know", "unable to", "apologize", "sorry", "insufficient information", "cannot find"]
    for kw in failure_keywords:
        if kw in output.lower():
            score -= 35
            warnings.append(f"Contradiction/Failure keyword detected: '{kw}'")
            
    # Check JSON validity if required
    if request_json:
        # Try to find json block
        try:
            # Strip markdown block if present
            json_str = output
            if "```json" in output:
                json_str = output.split("```json")[1].split("```")[0].strip()
            elif "```" in output:
                json_str = output.split("```")[1].split("```")[0].strip()
            json.loads(json_str)
        except Exception:
            score -= 40
            warnings.append("Output is not valid JSON format as requested.")

    # 3. Optional Second Lightweight Model Verification
    if run_second_model:
        # Use a different small local model if available (fallback to phi3 or gemma:2b)
        verifier_model = "gemma:2b" if Config.DEFAULT_LOCAL_MODEL == "llama3.2:1b" else "llama3.2:1b"
        
        verify_prompt = (
            f"You are a verification supervisor. Check if the AI Summary is accurate and has NO false information based on the Source Text.\n\n"
            f"Source Text: \"{source}\"\n\n"
            f"AI Summary: \"{output}\"\n\n"
            f"Is the AI Summary completely accurate? Answer with exactly YES or NO and a brief 1-sentence reason in JSON format with keys 'accurate' (boolean) and 'reason' (string)."
        )
        
        try:
            logger.info(f"Running second model verification using model: {verifier_model}")
            res_raw, elapsed = ollama_service.generate(
                model=verifier_model,
                prompt=verify_prompt,
                json_format=True
            )
            res_json = json.loads(res_raw)
            is_accurate = res_json.get("accurate", True)
            reason = res_json.get("reason", "")
            
            if not is_accurate:
                score -= 30
                warnings.append(f"Second model verification failed: {reason}")
                second_model_res = f"FAIL - {reason}"
            else:
                second_model_res = f"PASS - {reason}"
        except Exception as e:
            logger.warning(f"Second model verification failed to run: {e}")
            second_model_res = "Skipped (Verification model failed/unavailable)"
            
    # Clamp score
    trust_score = max(0, min(100, score))
    return trust_score, warnings, second_model_res

@verification_bp.route('/verify', methods=['POST'])
def run_verification():
    """
    POST /verify
    Expects JSON:
    {
      "source_text": str,
      "output_text": str,
      "request_json": bool (optional),
      "run_second_model": bool (optional)
    }
    """
    try:
        data = request.json or {}
        source = data.get("source_text", "")
        output = data.get("output_text", "")
        request_json = data.get("request_json", False)
        run_second_model = data.get("run_second_model", False)
        
        trust_score, warnings, second_model_res = verify_output(source, output, request_json, run_second_model)
        
        # Determine routing rule status
        if trust_score >= 90:
            status = "accepted"
        elif trust_score >= 60:
            status = "warning"
        else:
            status = "retry_needed"
            
        return jsonify({
            "status": "success",
            "trust_score": trust_score,
            "verification_status": status,
            "warnings": warnings,
            "second_model_result": second_model_res,
            "word_overlap_pct": round(calculate_word_overlap(source, output), 1)
        }), 200
        
    except Exception as e:
        logger.error(f"Verification route failed: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500
