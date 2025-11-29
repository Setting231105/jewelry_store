from flask import jsonify
import re
from datetime import datetime
from bson import ObjectId

def format_response(success=True, message="", data=None, status_code=200):
    """Standard API response format"""
    response = {
        'success': success,
        'message': message,
        'data': data or {}
    }
    return jsonify(response), status_code

def validate_email(email):
    """Validate email format"""
    if not email:
        return False
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def format_currency(amount):
    """Format number as Vietnamese currency"""
    if amount is None:
        return "0₫"
    return f"{int(amount):,}₫"

def generate_id():
    """Generate MongoDB-like ID"""
    return str(ObjectId())

def parse_object_id(id_string):
    """Safely parse string to ObjectId"""
    try:
        return ObjectId(id_string)
    except:
        return None

def get_current_timestamp():
    """Get current UTC timestamp"""
    return datetime.utcnow()

def calculate_order_total(items):
    """Calculate total order amount from items"""
    total = 0
    for item in items:
        quantity = item.get('quantity', 0)
        unit_price = item.get('unit_price', 0)
        # Handle both Decimal128 and regular float
        if hasattr(unit_price, 'to_decimal'):
            unit_price = float(unit_price.to_decimal())
        total += quantity * unit_price
    return total

def paginate_data(data, page, per_page, total):
    """Create pagination response structure"""
    return {
        'data': data,
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total': total,
            'pages': (total + per_page - 1) // per_page
        }
    }