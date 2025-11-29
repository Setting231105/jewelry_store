from flask import current_app
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
from bson import ObjectId


class User:
    def __init__(self, email, full_name, password=None, is_active=True, is_superuser=False, _id=None, created_at=None,
                 updated_at=None):
        self._id = _id or ObjectId()
        self.email = email
        self.full_name = full_name
        self.is_active = is_active
        self.is_superuser = is_superuser
        self.created_at = created_at or datetime.utcnow()
        self.updated_at = updated_at or datetime.utcnow()

        if password:
            self.password_hash = generate_password_hash(password)
        else:
            self.password_hash = None

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': str(self._id),
            'email': self.email,
            'full_name': self.full_name,
            'is_active': self.is_active,
            'is_superuser': self.is_superuser,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

    def save(self):
        db = current_app.mongo.db
        user_data = {
            'email': self.email,
            'full_name': self.full_name,
            'password_hash': self.password_hash,
            'is_active': self.is_active,
            'is_superuser': self.is_superuser,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

        if self._id:
            result = db.users.update_one(
                {'_id': self._id},
                {'$set': user_data}
            )
            return result.modified_count > 0
        else:
            result = db.users.insert_one(user_data)
            self._id = result.inserted_id
            return str(self._id)

    @staticmethod
    def get_by_id(user_id):
        db = current_app.mongo.db
        user_data = db.users.find_one({'_id': ObjectId(user_id)})
        if user_data:
            return User.from_dict(user_data)
        return None

    @staticmethod
    def get_by_email(email):
        db = current_app.mongo.db
        user_data = db.users.find_one({'email': email})
        if user_data:
            return User.from_dict(user_data)
        return None

    @staticmethod
    def from_dict(user_data):
        return User(
            email=user_data['email'],
            full_name=user_data['full_name'],
            is_active=user_data.get('is_active', True),
            is_superuser=user_data.get('is_superuser', False),
            _id=user_data['_id'],
            created_at=user_data.get('created_at'),
            updated_at=user_data.get('updated_at')
        )

    @staticmethod
    def get_all(skip=0, limit=100):
        db = current_app.mongo.db
        users_data = db.users.find().skip(skip).limit(limit)
        return [User.from_dict(user_data) for user_data in users_data]