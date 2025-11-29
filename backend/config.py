# config.py
import os
from datetime import timedelta


class Config:
    # MongoDB - Kết nối local MongoDB
    MONGODB_HOST = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/jewelry_store')

    # JWT - Bảo mật
    JWT_SECRET_KEY = os.getenv('JWT_SECRET', 'jewelry-store-super-secret-2024')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)

    # File Upload
    UPLOAD_FOLDER = 'uploads'
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024

    # CORS - Cho phép frontend kết nối
    CORS_ORIGINS = [
        "http://localhost:3000",
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:8080",
        "http://localhost:8080"
    ]