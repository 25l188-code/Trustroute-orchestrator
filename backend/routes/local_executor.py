import logging
from flask import Blueprint, request, jsonify
from backend.services.ollama_service import OllamaService
from backend.config.settings import Config

logger = logging.getLogger(__name__)

local_executor_bp = Blueprint('local_executor', __name__)
ollama_service = OllamaService()

def execute_local(prompt: str, model_name: str = None) -> dict:
    """Helper function to execute task on local Ollama."""
    import time
    model = model_name or Config.DEFAULT_LOCAL_MODEL
    logger.info(f"Executing task locally on Ollama using model: {model}")
    
    system_prompt = f"The current system date is {time.strftime('%B %d, %Y')}. You are running locally on a Raspberry Pi 5."
    response_text, elapsed = ollama_service.generate(
        model=model,
        prompt=prompt,
        system_prompt=system_prompt
    )
    
    return {
        "status": "completed",
        "output": response_text,
        "execution_time_sec": round(elapsed, 3),
        "selected_model": model,
        "lane": "edge"
    }

@local_executor_bp.route('/execute/local', methods=['POST'])
def run_local():
    """
    POST /execute/local
    Expects JSON: { "prompt": str, "model": str (optional) }
    """
    try:
        data = request.json or {}
        prompt = data.get("prompt", "")
        model = data.get("model", None)
        
        result = execute_local(prompt, model)
        return jsonify(result), 200
    except Exception as e:
        logger.error(f"Local execution route failed: {e}")
        return jsonify({
            "status": "failed",
            "message": str(e)
        }), 500
