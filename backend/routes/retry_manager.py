import logging
from flask import Blueprint, request, jsonify
from backend.routes.local_executor import execute_local
from backend.routes.cloud_executor import execute_cloud
from backend.routes.verification import verify_output
from backend.config.settings import Config

logger = logging.getLogger(__name__)

retry_manager_bp = Blueprint('retry_manager', __name__)

def retry_task_execution(prompt: str, lane: str, current_model: str, attempt: int, simulate: bool = False) -> dict:
    """
    Executes a task retry with an altered strategy:
    - If edge: Switch model (e.g., from llama3.2:1b to llama3.2:3b or phi3).
    - If cloud: Switch provider (e.g., from openai to gemini/anthropic).
    - Adjust generation parameters (e.g., enforce temperature=0.0 for higher precision).
    """
    logger.info(f"Retrying task. Lane: {lane}, Previous Model: {current_model}, Attempt: {attempt}")
    
    new_model = current_model
    new_lane = lane
    
    if lane == "edge" or lane == "local":
        # Strategy: Switch to a larger local model if available, or try a different one
        if "1b" in current_model:
            new_model = "llama3.2:3b"
        elif "3b" in current_model:
            new_model = "mistral"
        else:
            new_model = "phi3"
            
        logger.info(f"Retry Strategy (Edge): Upgrading model to {new_model}")
        result = execute_local(prompt, model_name=new_model)
        
    else: # cloud lane
        # Strategy: Switch cloud providers
        current_provider = current_model.split('/')[0] if '/' in current_model else "openai"
        
        if current_provider == "openai":
            new_provider = "gemini"
            new_model = Config.DEFAULT_GEMINI_MODEL
        elif current_provider == "gemini":
            new_provider = "anthropic"
            new_model = Config.DEFAULT_ANTHROPIC_MODEL
        else:
            new_provider = "openai"
            new_model = Config.DEFAULT_OPENAI_MODEL
            
        logger.info(f"Retry Strategy (Cloud): Switching provider to {new_provider} ({new_model})")
        result = execute_cloud(prompt, provider=new_provider, model_name=new_model, simulate=simulate)
        
    return result

@retry_manager_bp.route('/retry', methods=['POST'])
def run_retry():
    """
    POST /retry
    Expects JSON:
    {
      "prompt": str,
      "lane": str ("edge" or "cloud"),
      "current_model": str,
      "attempt": int,
      "source_text": str,
      "request_json": bool (optional),
      "simulate": bool (optional)
    }
    """
    try:
        data = request.json or {}
        prompt = data.get("prompt", "")
        lane = data.get("lane", "edge")
        current_model = data.get("current_model", "")
        attempt = data.get("attempt", 1)
        source_text = data.get("source_text", "")
        request_json = data.get("request_json", False)
        simulate = data.get("simulate", False)
        
        # 1. Run execution with new strategy
        exec_result = retry_task_execution(prompt, lane, current_model, attempt, simulate)
        
        # 2. Run verification
        trust_score, warnings, second_model_res = verify_output(
            source=source_text,
            output=exec_result["output"],
            request_json=request_json,
            run_second_model=False # Don't run second model on retry to save time
        )
        
        # 3. Determine status
        if trust_score >= 60:
            status = "completed" if trust_score >= 90 else "warning"
        else:
            status = "failed_retry" # Will lead to human escalation
            
        return jsonify({
            "status": "success",
            "retry_status": status,
            "output": exec_result["output"],
            "execution_time_sec": exec_result["execution_time_sec"],
            "selected_model": exec_result["selected_model"],
            "trust_score": trust_score,
            "warnings": warnings
        }), 200
        
    except Exception as e:
        logger.error(f"Retry route failed: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500
