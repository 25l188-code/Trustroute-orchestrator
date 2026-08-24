import logging
import time
from flask import Blueprint, request, jsonify
from backend.services.db_service import DbService

logger = logging.getLogger(__name__)

human_escalation_bp = Blueprint('human_escalation', __name__)
db_service = DbService()

# Global in-memory storage for tasks requiring human-in-the-loop (HITL) approval
ESCALATED_TASKS = {}

@human_escalation_bp.route('/escalate/tasks', methods=['GET'])
def get_escalated_tasks():
    """Returns all tasks currently escalated to humans."""
    return jsonify({
        "status": "success",
        "tasks": list(ESCALATED_TASKS.values())
    }), 200

@human_escalation_bp.route('/escalate/resolve', methods=['POST'])
def resolve_escalated_task():
    """
    POST /escalate/resolve
    Expects JSON:
    {
      "task_id": str,
      "action": str ("approve" or "reject"),
      "human_feedback": str (optional)
    }
    """
    try:
        data = request.json or {}
        task_id = data.get("task_id", "")
        action = data.get("action", "").lower()
        feedback = data.get("human_feedback", "")
        
        if task_id not in ESCALATED_TASKS:
            return jsonify({
                "status": "error",
                "message": f"Task {task_id} not found in escalation queue."
            }), 404
            
        task = ESCALATED_TASKS.pop(task_id)
        
        if action == "approve":
            task["status"] = "completed"
            task["stage_status"] = "completed"
            task["human_feedback"] = feedback
            task["verification_score"] = 90  # Override to high score since human approved
            task["logs"].append(f"HITL: Approved by human operator. Feedback: '{feedback}'")
            
            # Store in ChromaDB for future learning
            db_service.store_execution(
                task_id=task["id"],
                task_type=task["name"],
                prompt=task["prompt"],
                routing_decision=task["routing_decision"],
                verification_score=90,
                execution_time=task["execution_time_sec"],
                cost=task["cost"],
                payload_reduction=task["payload_reduction"],
                status="completed"
            )
            
        elif action == "reject":
            task["status"] = "failed"
            task["stage_status"] = "completed"
            task["human_feedback"] = feedback
            task["logs"].append(f"HITL: Rejected by human operator. Feedback: '{feedback}'")
            
            # Store failure in ChromaDB so the router learns that this configuration failed
            db_service.store_execution(
                task_id=task["id"],
                task_type=task["name"],
                prompt=task["prompt"],
                routing_decision=task["routing_decision"],
                verification_score=10, # Very low verification score
                execution_time=task["execution_time_sec"],
                cost=task["cost"],
                payload_reduction=task["payload_reduction"],
                status="failed"
            )
        else:
            # Put it back in if invalid action
            ESCALATED_TASKS[task_id] = task
            return jsonify({
                "status": "error",
                "message": "Invalid action. Choose 'approve' or 'reject'."
            }), 400
            
        # Update system tasks database (we'll coordinate this in app.py)
        # Import the central task store to sync
        from backend.app import update_shared_task
        update_shared_task(task_id, task)
        
        return jsonify({
            "status": "success",
            "message": f"Task {task_id} successfully {action}d.",
            "task": task
        }), 200
        
    except Exception as e:
        logger.error(f"Resolution of escalated task failed: {e}")
        return jsonify({"status": "error", "message": str(e)}), 500

def add_to_escalation_queue(task: dict):
    """Utility function to insert a task into the human review queue."""
    task_id = task["id"]
    task["status"] = "escalated"
    task["stage"] = 4
    task["stage_status"] = "waiting_human"
    task["logs"].append("Stage 4: Verification failed twice. Escalated to human operator for review.")
    
    ESCALATED_TASKS[task_id] = task
    logger.info(f"Task {task_id} added to human escalation queue.")
