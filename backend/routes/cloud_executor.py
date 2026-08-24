import logging
from flask import Blueprint, request, jsonify
from backend.services.cloud_service import CloudService
from backend.config.settings import Config

logger = logging.getLogger(__name__)

cloud_executor_bp = Blueprint('cloud_executor', __name__)
cloud_service = CloudService()

def execute_cloud(prompt: str, provider: str = "openai", model_name: str = None, simulate: bool = False) -> dict:
    """Helper function to execute task on cloud models."""
    prov = provider.lower()
    
    # Select appropriate default model for provider
    if not model_name:
        if prov == "openai":
            model = Config.DEFAULT_OPENAI_MODEL
        elif prov == "gemini":
            model = Config.DEFAULT_GEMINI_MODEL
        elif prov == "anthropic":
            model = Config.DEFAULT_ANTHROPIC_MODEL
        else:
            model = "default"
    else:
        model = model_name
        
    import time
    logger.info(f"Executing task in cloud using provider: {prov}, model: {model}")
    
    system_prompt = f"The current system date is {time.strftime('%B %d, %Y')}. The user is accessing this model via the TrustRoute edge gateway."
    
    # Run request
    response_text, elapsed = cloud_service.generate(
        provider=prov,
        model=model,
        prompt=prompt,
        system_prompt=system_prompt,
        simulate=simulate
    )
    
    return {
        "status": "completed",
        "output": response_text,
        "execution_time_sec": round(elapsed, 3),
        "selected_model": f"{prov}/{model}",
        "lane": "cloud"
    }

@cloud_executor_bp.route('/execute/cloud', methods=['POST'])
def run_cloud():
    """
    POST /execute/cloud
    Expects JSON: { "prompt": str, "provider": str (optional), "model": str (optional), "simulate": bool (optional) }
    """
    try:
        data = request.json or {}
        prompt = data.get("prompt", "")
        provider = data.get("provider", "openai")
        model = data.get("model", None)
        simulate = data.get("simulate", False)
        
        result = execute_cloud(prompt, provider, model, simulate)
        return jsonify(result), 200
    except Exception as e:
        logger.error(f"Cloud execution route failed: {e}")
        return jsonify({
            "status": "failed",
            "message": str(e)
        }), 500
