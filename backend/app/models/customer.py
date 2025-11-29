from flask import current_app
from datetime import datetime
from bson import ObjectId


class Customer:
    def __init__(self, name, email, phone=None, address=None, company=None, _id=None, created_at=None, updated_at=None):
        self._id = _id or ObjectId()
        self.name = name
        self.email = email
        self.phone = phone
        self.address = address
        self.company = company
        self.created_at = created_at or datetime.utcnow()
        self.updated_at = updated_at or datetime.utcnow()

    def to_dict(self):
        return {
            'id': str(self._id),
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'address': self.address,
            'company': self.company,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

    def save(self):
        db = current_app.mongo.db
        customer_data = {
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'address': self.address,
            'company': self.company,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

        if self._id:
            result = db.customers.update_one(
                {'_id': self._id},
                {'$set': customer_data}
            )
            return result.modified_count > 0
        else:
            result = db.customers.insert_one(customer_data)
            self._id = result.inserted_id
            return str(self._id)

    @staticmethod
    def get_by_id(customer_id):
        db = current_app.mongo.db
        customer_data = db.customers.find_one({'_id': ObjectId(customer_id)})
        if customer_data:
            return Customer.from_dict(customer_data)
        return None

    @staticmethod
    def get_by_email(email):
        db = current_app.mongo.db
        customer_data = db.customers.find_one({'email': email})
        if customer_data:
            return Customer.from_dict(customer_data)
        return None

    @staticmethod
    def from_dict(customer_data):
        return Customer(
            name=customer_data['name'],
            email=customer_data['email'],
            phone=customer_data.get('phone'),
            address=customer_data.get('address'),
            company=customer_data.get('company'),
            _id=customer_data['_id'],
            created_at=customer_data.get('created_at'),
            updated_at=customer_data.get('updated_at')
        )

    @staticmethod
    def get_all(skip=0, limit=100, search=None):
        db = current_app.mongo.db
        query = {}
        if search:
            query = {
                '$or': [
                    {'name': {'$regex': search, '$options': 'i'}},
                    {'email': {'$regex': search, '$options': 'i'}},
                    {'company': {'$regex': search, '$options': 'i'}}
                ]
            }

        customers_data = db.customers.find(query).skip(skip).limit(limit)
        return [Customer.from_dict(customer_data) for customer_data in customers_data]

    @staticmethod
    def search(search_term, skip=0, limit=100):
        db = current_app.mongo.db
        query = {
            '$or': [
                {'name': {'$regex': search_term, '$options': 'i'}},
                {'email': {'$regex': search_term, '$options': 'i'}},
                {'phone': {'$regex': search_term, '$options': 'i'}},
                {'company': {'$regex': search_term, '$options': 'i'}}
            ]
        }

        customers_data = db.customers.find(query).skip(skip).limit(limit)
        return [Customer.from_dict(customer_data) for customer_data in customers_data]

    def delete(self):
        db = current_app.mongo.db
        result = db.customers.delete_one({'_id': self._id})
        return result.deleted_count > 0

    @staticmethod
    def count():
        db = current_app.mongo.db
        return db.customers.count_documents({})