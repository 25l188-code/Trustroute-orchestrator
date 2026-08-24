import logging
from flask import Blueprint, request, jsonify
from backend.routes.metrics import check_internet_socket
from backend.config.settings import Config

logger = logging.getLogger(__name__)

router_bp = Blueprint('router', __name__)

@router_bp.route('/route', methods=['POST'])
def route_task():
    """
    POST /route
    Expects JSON:
    {
      "sensitivity_score": int,
      "complexity_score": int,
      "confidence_requirement": int,
      "internet_online": bool (optional simulation toggle)
    }
    """
    try:
        data = request.json or {}
        
        sensitivity = data.get("sensitivity_score", 0)
        complexity = data.get("complexity_score", 0)
        confidence = data.get("confidence_requirement", 50)
        
        # Determine internet status (prioritizing manual override from request)
        internet_online = data.get("internet_online", None)
        if internet_online is None:
            internet_online = check_internet_socket()
            
        decision = "LOCAL"
        reason = ""
        
        # 1. Connectivity Check (Must be local if offline)
        if not internet_online:
            decision = "LOCAL"
            reason = "Orchestrator offline. Local failover mode engaged."
            
        # 2. Privacy Policy Check (Sensitivity check)
        elif sensitivity > Config.SENSITIVITY_THRESHOLD:
            if complexity > Config.COMPLEXITY_THRESHOLD:
                decision = "HYBRID"
                reason = f"Hybrid Split: Sensitivity ({sensitivity}) is high and Complexity ({complexity}) is high. Subtasks will be distributed."
            else:
                decision = "LOCAL"
                reason = f"Sensitivity score ({sensitivity}) exceeds privacy threshold ({Config.SENSITIVITY_THRESHOLD}). Edge compute required."
            
        # 3. Complexity Routing (Cloud vs Local)
        elif complexity > Config.COMPLEXITY_THRESHOLD:
            decision = "CLOUD"
            reason = f"Complexity score ({complexity}) exceeds edge threshold ({Config.COMPLEXITY_THRESHOLD}). Routed to high-capacity cloud models."
            
        else:
            decision = "LOCAL"
            reason = f"Complexity score ({complexity}) is within edge limit ({Config.COMPLEXITY_THRESHOLD}). Processing locally on Raspberry Pi 5 to save bandwidth/costs."
            
        return jsonify({
            "status": "success",
            "routing_decision": decision,
            "reason": reason,
            "internet_online": internet_online
        }), 200
        
    except Exception as e:
        logger.error(f"Routing failed: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500
