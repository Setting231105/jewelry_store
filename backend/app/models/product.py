from flask import current_app
from datetime import datetime
from bson import ObjectId, Decimal128
from decimal import Decimal


class Product:
    def __init__(self, name, price, stock_quantity, description=None, category=None, sku=None,
                 cost=0, min_stock=1, image=None, is_active=True, _id=None, created_at=None, updated_at=None):
        self._id = _id or ObjectId()
        self.name = name
        self.price = Decimal128(Decimal(str(price))) if not isinstance(price, Decimal128) else price
        self.stock_quantity = stock_quantity
        self.description = description
        self.category = category
        self.sku = sku
        self.cost = Decimal128(Decimal(str(cost))) if not isinstance(cost, Decimal128) else cost
        self.min_stock = min_stock
        self.image = image
        self.is_active = is_active
        self.created_at = created_at or datetime.utcnow()
        self.updated_at = updated_at or datetime.utcnow()

    def to_dict(self):
        return {
            'id': str(self._id),
            'name': self.name,
            'price': float(self.price.to_decimal()),
            'stock_quantity': self.stock_quantity,
            'stock': self.stock_quantity,  # Alias cho frontend
            'description': self.description,
            'category': self.category,
            'sku': self.sku,
            'productCode': self.sku,  # Alias cho frontend
            'cost': float(self.cost.to_decimal()) if self.cost else 0,
            'min_stock': self.min_stock,
            'minStock': self.min_stock,  # Alias cho frontend
            'image': self.image,
            'is_active': self.is_active,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

    def save(self):
        db = current_app.mongo.db
        product_data = {
            'name': self.name,
            'price': self.price,
            'stock_quantity': self.stock_quantity,
            'description': self.description,
            'category': self.category,
            'sku': self.sku,
            'cost': self.cost,
            'min_stock': self.min_stock,
            'image': self.image,
            'is_active': self.is_active,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

        if self._id:
            result = db.products.update_one(
                {'_id': self._id},
                {'$set': product_data}
            )
            return result.modified_count > 0
        else:
            result = db.products.insert_one(product_data)
            self._id = result.inserted_id
            return str(self._id)

    @staticmethod
    def get_by_id(product_id):
        db = current_app.mongo.db
        product_data = db.products.find_one({'_id': ObjectId(product_id)})
        if product_data:
            return Product.from_dict(product_data)
        return None

    @staticmethod
    def get_by_sku(sku):
        db = current_app.mongo.db
        product_data = db.products.find_one({'sku': sku})
        if product_data:
            return Product.from_dict(product_data)
        return None

    @staticmethod
    def from_dict(product_data):
        return Product(
            name=product_data['name'],
            price=product_data['price'],
            stock_quantity=product_data['stock_quantity'],
            description=product_data.get('description'),
            category=product_data.get('category'),
            sku=product_data.get('sku'),
            cost=product_data.get('cost', 0),
            min_stock=product_data.get('min_stock', 1),
            image=product_data.get('image'),
            is_active=product_data.get('is_active', True),
            _id=product_data['_id'],
            created_at=product_data.get('created_at'),
            updated_at=product_data.get('updated_at')
        )

    @staticmethod
    def get_all(skip=0, limit=100, category=None, active_only=True):
        db = current_app.mongo.db
        query = {}
        if active_only:
            query['is_active'] = True
        if category:
            query['category'] = category

        products_data = db.products.find(query).skip(skip).limit(limit)
        return [Product.from_dict(product_data) for product_data in products_data]

    @staticmethod
    def search(search_term, skip=0, limit=100):
        db = current_app.mongo.db
        query = {
            '$or': [
                {'name': {'$regex': search_term, '$options': 'i'}},
                {'description': {'$regex': search_term, '$options': 'i'}},
                {'sku': {'$regex': search_term, '$options': 'i'}},
                {'category': {'$regex': search_term, '$options': 'i'}}
            ],
            'is_active': True
        }

        products_data = db.products.find(query).skip(skip).limit(limit)
        return [Product.from_dict(product_data) for product_data in products_data]

    @staticmethod
    def get_low_stock(threshold=10, skip=0, limit=100):
        db = current_app.mongo.db
        query = {
            'stock_quantity': {'$lt': threshold},
            'is_active': True
        }

        products_data = db.products.find(query).skip(skip).limit(limit)
        return [Product.from_dict(product_data) for product_data in products_data]

    def update_stock(self, new_quantity):
        if new_quantity < 0:
            raise ValueError("Stock quantity cannot be negative")

        self.stock_quantity = new_quantity
        self.updated_at = datetime.utcnow()
        return self.save()

    def restock(self, quantity):
        if quantity <= 0:
            raise ValueError("Restock quantity must be positive")

        self.stock_quantity += quantity
        self.updated_at = datetime.utcnow()
        return self.save()

    def delete(self):
        db = current_app.mongo.db
        result = db.products.delete_one({'_id': self._id})
        return result.deleted_count > 0

    @staticmethod
    def count(active_only=True):
        db = current_app.mongo.db
        query = {'is_active': True} if active_only else {}
        return db.products.count_documents(query)