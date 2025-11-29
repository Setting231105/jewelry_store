from flask import Blueprint, jsonify

health_bp = Blueprint('health', __name__)

@health_bp.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'message': 'Jewelry Store Backend is running!',
        'timestamp': '2024-01-01 12:00:00'
    })