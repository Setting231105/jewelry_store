from flask import Flask
from flask_pymongo import PyMongo
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from bson import ObjectId
import json
from datetime import timedelta

mongo = PyMongo()
jwt = JWTManager()


class JSONEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, ObjectId):
            return str(o)
        return super().default(o)


def create_app():
    app = Flask(__name__)
    app.config['SECRET_KEY'] = 'your-secret-key-change-this'
    app.config['MONGO_URI'] = 'mongodb://localhost:27017/your_database_name'
    app.config['JWT_SECRET_KEY'] = 'jwt-secret-string-change-this'
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)

    app.json_encoder = JSONEncoder

    # Initialize extensions
    mongo.init_app(app)
    jwt.init_app(app)
    CORS(app)

    # Register blueprints và inject mongo
    from .routes.auth import auth_bp
    from .routes.customers import customers_bp
    from .routes.orders import orders_bp
    from .routes.products import products_bp
    from .routes.inventory import inventory_bp
    from .routes.dashboard import dashboard_bp
    from .routes.reports import reports_bp

    # Inject mongo vào tất cả blueprints
    blueprints = [
        auth_bp, customers_bp, orders_bp, products_bp,
        inventory_bp, dashboard_bp, reports_bp
    ]

    for bp in blueprints:
        bp.mongo = mongo  # QUAN TRỌNG: Inject mongo vào blueprint
        app.register_blueprint(bp, url_prefix=f'/api/{bp.name}')

    return app