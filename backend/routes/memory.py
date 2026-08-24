import logging
import uuid
import time
from flask import Blueprint, request, jsonify
from backend.services.db_service import DbService

logger = logging.getLogger(__name__)

memory_bp = Blueprint('memory', __name__)
db_service = DbService()

@memory_bp.route('/learn', methods=['POST'])
def learn_task():
    """
    POST /learn
    Manually store task parameters in ChromaDB to improve future routing.
    Expects JSON:
    {
      "task_type": str,
      "prompt": str,
      "routing_decision": str,
      "verification_score": int,
      "execution_time_sec": float,
      "cost": float,
      "payload_reduction": float,
      "status": str
    }
    """
    try:
        data = request.json or {}
        
        task_id = data.get("task_id", str(uuid.uuid4()))
        task_type = data.get("task_type", "unclassified")
        prompt = data.get("prompt", "")
        routing_decision = data.get("routing_decision", "LOCAL")
        verification_score = data.get("verification_score", 100)
        execution_time = data.get("execution_time_sec", 0.0)
        cost = data.get("cost", 0.0)
        payload_reduction = data.get("payload_reduction", 0.0)
        status = data.get("status", "completed")
        
        # Save to ChromaDB
        db_service.store_execution(
            task_id=task_id,
            task_type=task_type,
            prompt=prompt,
            routing_decision=routing_decision,
            verification_score=verification_score,
            execution_time=execution_time,
            cost=cost,
            payload_reduction=payload_reduction,
            status=status
        )
        
        logger.info(f"Stage 5 (Learn): Learned from task '{task_type}' (score: {verification_score}).")
        
        return jsonify({
            "status": "success",
            "message": "Task outcome successfully committed to learning memory."
        }), 200
        
    except Exception as e:
        logger.error(f"Learning endpoint failed: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

@memory_bp.route('/history', methods=['GET'])
def get_history():
    """
    GET /history
    Returns all task records from ChromaDB.
    """
    try:
        limit = int(request.args.get("limit", 50))
        records = db_service.get_all_history(limit=limit)
        return jsonify({
            "status": "success",
            "history": records
        }), 200
    except Exception as e:
        logger.error(f"Failed to fetch history: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500
