import os
import psutil
import socket
import logging
from flask import Blueprint, jsonify
from backend.config.settings import Config

logger = logging.getLogger(__name__)

metrics_bp = Blueprint('metrics', __name__)

def check_internet_socket(host="8.8.8.8", port=53, timeout=1.0) -> bool:
    """Checks internet status by opening a socket connection to a public DNS server."""
    try:
        socket.setdefaulttimeout(timeout)
        socket.socket(socket.AF_INET, socket.SOCK_STREAM).connect((host, port))
        return True
    except socket.error:
        return False

def get_cpu_temp() -> float:
    """Reads Raspberry Pi 5 CPU temperature, or returns simulated data on other OSs."""
    # RPi path
    temp_file = "/sys/class/thermal/thermal_zone0/temp"
    if os.path.exists(temp_file):
        try:
            with open(temp_file, "r") as f:
                temp_raw = f.read().strip()
                return float(temp_raw) / 1000.0
        except Exception as e:
            logger.warning(f"Failed to read Pi temp file: {e}")
    
    # Try using psutil sensors (Linux/Mac)
    if hasattr(psutil, "sensors_temperatures"):
        try:
            temps = psutil.sensors_temperatures()
            if "cpu-thermal" in temps:
                return temps["cpu-thermal"][0].current
            elif "coretemp" in temps:
                return temps["coretemp"][0].current
        except Exception:
            pass

    # Windows or general fallback - simulate a realistic running temp for RPi 5
    import random
    base_temp = 42.0 + (psutil.cpu_percent() * 0.15)
    return round(base_temp + random.uniform(-1.0, 1.0), 1)

@metrics_bp.route('/metrics', methods=['GET'])
def get_system_metrics():
    """Endpoint returning RPi CPU, RAM, Temp, and network status."""
    try:
        cpu_usage = psutil.cpu_percent(interval=None)
        ram = psutil.virtual_memory()
        ram_usage = ram.percent
        
        internet_online = check_internet_socket()
        
        return jsonify({
            "status": "success",
            "cpu_usage": cpu_usage,
            "ram_usage": ram_usage,
            "temperature": get_cpu_temp(),
            "internet_online": internet_online,
            "current_local_model": Config.DEFAULT_LOCAL_MODEL
        }), 200
    except Exception as e:
        logger.error(f"Error fetching metrics: {e}")
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500
