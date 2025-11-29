from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
from bson import ObjectId

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    """Đăng ký user mới - frontend: POST /api/auth/register"""
    data = request.get_json()

    # Check if user exists
    if auth_bp.mongo.db.users.find_one({'email': data.get('email')}):
        return jsonify({'message': 'Email already registered'}), 400

    # Create new user
    user = {
        'email': data.get('email'),
        'full_name': data.get('full_name'),
        'password_hash': generate_password_hash(data.get('password')),
        'is_active': True,
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow()
    }

    result = auth_bp.mongo.db.users.insert_one(user)

    return jsonify({
        'id': str(result.inserted_id),
        'email': user['email'],
        'full_name': user['full_name'],
        'message': 'User registered successfully'
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    """Đăng nhập - frontend: POST /api/auth/login"""
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    user = auth_bp.mongo.db.users.find_one({'email': email})

    if user and check_password_hash(user['password_hash'], password):
        access_token = create_access_token(identity=str(user['_id']))
        return jsonify({
            'access_token': access_token,
            'token_type': 'bearer',
            'user': {
                'id': str(user['_id']),
                'email': user['email'],
                'full_name': user['full_name']
            }
        }), 200

    return jsonify({'message': 'Invalid credentials'}), 401


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Lấy thông tin user hiện tại - frontend: GET /api/auth/me"""
    user_id = get_jwt_identity()
    user = auth_bp.mongo.db.users.find_one({'_id': ObjectId(user_id)})

    if not user:
        return jsonify({'message': 'User not found'}), 404

    return jsonify({
        'id': str(user['_id']),
        'email': user['email'],
        'full_name': user['full_name']
    }), 200