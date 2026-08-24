import logging
from flask import Blueprint, request, jsonify
from backend.services.db_service import DbService
from backend.config.settings import Config

logger = logging.getLogger(__name__)

trust_engine_bp = Blueprint('trust_engine', __name__)
db_service = DbService()

# Critical keyword lists for scoring
SENSITIVE_KEYWORDS = ["ssn", "credit card", "passport", "password", "secret", "private key", "confidential", "salary", "medical record"]
PII_INDICATORS = ["[redacted", "redacted_"]
COMPLEX_KEYWORDS = ["algorithm", "memoization", "recursion", "dynamic programming", "optimize", "refactor", "regression", "matrix", "derivative", "complexity", "stack overflow"]
CRITICAL_KEYWORDS = ["clinical", "pathology", "medical", "diagnose", "treatment", "production", "financial", "payment", "transaction", "critical", "nuclear", "safety"]

def calculate_sensitivity(text: str) -> int:
    """Calculates sensitivity score (0-100) based on keyword matching and redaction tags."""
    score = 10
    text_lower = text.lower()
    
    # Check for direct sensitive keywords
    for keyword in SENSITIVE_KEYWORDS:
        if keyword in text_lower:
            score += 25
            
    # Check if PII redaction happened
    for indicator in PII_INDICATORS:
        if indicator in text_lower:
            score += 45
            
    # Check for general personal identifiers
    if "address" in text_lower or "phone" in text_lower or "email" in text_lower:
        score += 15
        
    return max(0, min(100, score))

def calculate_complexity(text: str) -> int:
    """Calculates complexity score (0-100) based on length, code markers, and logical terms."""
    score = 15
    text_lower = text.lower()
    
    # Length factor (longer prompt means more complexity)
    char_len = len(text)
    score += min(35, int(char_len / 150))
    
    # Logic indicators
    for kw in COMPLEX_KEYWORDS:
        if kw in text_lower:
            score += 20
            
    # Real-time / Factual current events indicators (Ollama cutoff fails, requires cloud)
    realtime_keywords = [
        "chief minister", "prime minister", "president", "governor", "mayor", 
        "latest", "news", "weather", "current events", "who is the", 
        "who currently", "who is currently", "current chief", "current price", 
        "stock price", "temperature today", "tamil nadu", "tamilnadu"
    ]
    for kw in realtime_keywords:
        if kw in text_lower:
            score += 50  # Boost to route to cloud
            break
            
    # Check for code blocks or coding syntax
    code_markers = ["def ", "class ", "function", "import ", "const ", "let ", "var ", "void ", "#include"]
    for marker in code_markers:
        if marker in text:
            score += 15
            
    return max(0, min(100, score))

def calculate_confidence(text: str, prompt: str = "") -> int:
    """Calculates required confidence score (0-100) adapting dynamically based on domain and ChromaDB history."""
    score = 50
    text_lower = text.lower()
    
    # High-criticality domains
    for kw in CRITICAL_KEYWORDS:
        if kw in text_lower:
            score += 25
            
    # Dynamic learning factor: query ChromaDB for similar tasks
    if prompt:
        similar_tasks = db_service.query_similar(prompt, n_results=3)
        if similar_tasks:
            # Calculate average verification score of past similar tasks
            past_scores = [t["verification_score"] for t in similar_tasks if "verification_score" in t]
            if past_scores:
                avg_score = sum(past_scores) / len(past_scores)
                # If historical success is poor, increase the required confidence to trigger cloud or double check!
                if avg_score < 75:
                    score += 15
                    logger.info(f"Trust Engine: Historical verification score for similar tasks was low ({avg_score:.1f}). Elevating confidence requirement by +15.")
                    
    return max(0, min(100, score))

def estimate_cloud_cost(text: str) -> float:
    """Estimates the potential cloud cost of the task in USD based on input size."""
    # Assuming standard rates for gpt-4o-mini ($0.15 / 1M input tokens)
    # 1 token ≈ 4 characters
    approx_tokens = len(text) / 4.0
    input_cost = (approx_tokens / 1000.0) * 0.00015
    # Assume 250 output tokens average
    output_cost = 0.0006 * (250 / 1000.0)
    return round(input_cost + output_cost, 6)

@trust_engine_bp.route('/score', methods=['POST'])
def score_task():
    """
    POST /score
    Expects JSON containing 'prompt' (refined payload) and optional 'original_prompt'.
    """
    try:
        data = request.json or {}
        prompt = data.get("prompt", "")
        original_prompt = data.get("original_prompt", prompt)
        
        sensitivity = calculate_sensitivity(prompt)
        complexity = calculate_complexity(prompt)
        confidence = calculate_confidence(prompt, original_prompt)
        estimated_cost = estimate_cloud_cost(prompt)
        
        return jsonify({
            "status": "success",
            "sensitivity_score": sensitivity,
            "complexity_score": complexity,
            "confidence_requirement": confidence,
            "estimated_cloud_cost": estimated_cost
        }), 200
        
    except Exception as e:
        logger.error(f"Trust scoring failed: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500
