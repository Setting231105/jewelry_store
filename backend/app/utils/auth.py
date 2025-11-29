from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token
from datetime import timedelta
from flask import current_app


def hash_password(password):
    """Hash password for user registration"""
    return generate_password_hash(password)


def verify_password(hashed_password, password):
    """Verify password against hash"""
    return check_password_hash(hashed_password, password)


def create_jwt_token(user_id, expires_delta=None):
    """Create JWT token compatible with flask-jwt-extended"""
    if expires_delta is None:
        expires_delta = timedelta(days=7)

    return create_access_token(
        identity=str(user_id),
        expires_delta=expires_delta
    )