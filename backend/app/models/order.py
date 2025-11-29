from flask import current_app
from datetime import datetime
from bson import ObjectId, Decimal128
from decimal import Decimal


class OrderItem:
    def __init__(self, product_id, quantity, unit_price, total_price=None, _id=None):
        self._id = _id or ObjectId()
        self.product_id = ObjectId(product_id) if not isinstance(product_id, ObjectId) else product_id
        self.quantity = quantity
        self.unit_price = unit_price if isinstance(unit_price, Decimal128) else Decimal128(Decimal(str(unit_price)))

        if total_price:
            self.total_price = total_price if isinstance(total_price, Decimal128) else Decimal128(
                Decimal(str(total_price)))
        else:
            # Calculate total price if not provided
            unit_price_decimal = unit_price.to_decimal() if isinstance(unit_price, Decimal128) else Decimal(
                str(unit_price))
            self.total_price = Decimal128(unit_price_decimal * quantity)

    def to_dict(self):
        return {
            'id': str(self._id),
            'product_id': str(self.product_id),
            'quantity': self.quantity,
            'unit_price': float(self.unit_price.to_decimal()),
            'total_price': float(self.total_price.to_decimal())
        }

    @staticmethod
    def from_dict(item_data):
        return OrderItem(
            product_id=item_data['product_id'],
            quantity=item_data['quantity'],
            unit_price=item_data['unit_price'],
            total_price=item_data.get('total_price'),
            _id=item_data.get('_id')
        )


class Order:
    def __init__(self, customer_id, order_items, status='pending', notes=None, total_amount=None, _id=None,
                 order_date=None, created_at=None, updated_at=None):
        self._id = _id or ObjectId()
        self.customer_id = ObjectId(customer_id) if not isinstance(customer_id, ObjectId) else customer_id
        self.order_items = [OrderItem.from_dict(item) if isinstance(item, dict) else item for item in order_items]
        self.status = status  # pending, confirmed, shipped, delivered, cancelled
        self.notes = notes
        self.order_date = order_date or datetime.utcnow()
        self.created_at = created_at or datetime.utcnow()
        self.updated_at = updated_at or datetime.utcnow()

        if total_amount:
            self.total_amount = total_amount if isinstance(total_amount, Decimal128) else Decimal128(
                Decimal(str(total_amount)))
        else:
            # Calculate total amount from order items
            total = sum(item.total_price.to_decimal() for item in self.order_items)
            self.total_amount = Decimal128(total)

    def to_dict(self):
        return {
            'id': str(self._id),
            'customer_id': str(self.customer_id),
            'order_items': [item.to_dict() for item in self.order_items],
            'status': self.status,
            'notes': self.notes,
            'total_amount': float(self.total_amount.to_decimal()),
            'order_date': self.order_date,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

    def save(self):
        db = current_app.mongo.db
        order_data = {
            'customer_id': self.customer_id,
            'order_items': [{
                'product_id': item.product_id,
                'quantity': item.quantity,
                'unit_price': item.unit_price,
                'total_price': item.total_price
            } for item in self.order_items],
            'status': self.status,
            'notes': self.notes,
            'total_amount': self.total_amount,
            'order_date': self.order_date,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

        if self._id:
            result = db.orders.update_one(
                {'_id': self._id},
                {'$set': order_data}
            )
            return result.modified_count > 0
        else:
            result = db.orders.insert_one(order_data)
            self._id = result.inserted_id
            return str(self._id)

    @staticmethod
    def get_by_id(order_id):
        db = current_app.mongo.db
        order_data = db.orders.find_one({'_id': ObjectId(order_id)})
        if order_data:
            return Order.from_dict(order_data)
        return None

    @staticmethod
    def from_dict(order_data):
        return Order(
            customer_id=order_data['customer_id'],
            order_items=order_data['order_items'],
            status=order_data.get('status', 'pending'),
            notes=order_data.get('notes'),
            total_amount=order_data.get('total_amount'),
            _id=order_data['_id'],
            order_date=order_data.get('order_date'),
            created_at=order_data.get('created_at'),
            updated_at=order_data.get('updated_at')
        )

    @staticmethod
    def get_all(skip=0, limit=100, status=None, customer_id=None):
        db = current_app.mongo.db
        query = {}
        if status:
            query['status'] = status
        if customer_id:
            query['customer_id'] = ObjectId(customer_id)

        orders_data = db.orders.find(query).sort('order_date', -1).skip(skip).limit(limit)
        return [Order.from_dict(order_data) for order_data in orders_data]

    @staticmethod
    def get_by_status(status, skip=0, limit=100):
        db = current_app.mongo.db
        orders_data = db.orders.find({'status': status}).sort('order_date', -1).skip(skip).limit(limit)
        return [Order.from_dict(order_data) for order_data in orders_data]

    @staticmethod
    def get_by_customer(customer_id, skip=0, limit=100):
        db = current_app.mongo.db
        orders_data = db.orders.find({'customer_id': ObjectId(customer_id)}).sort('order_date', -1).skip(skip).limit(
            limit)
        return [Order.from_dict(order_data) for order_data in orders_data]

    def update_status(self, new_status):
        valid_statuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']
        if new_status not in valid_statuses:
            raise ValueError(f"Invalid status. Must be one of: {valid_statuses}")

        self.status = new_status
        self.updated_at = datetime.utcnow()
        return self.save()

    def add_order_item(self, product_id, quantity, unit_price):
        new_item = OrderItem(product_id, quantity, unit_price)
        self.order_items.append(new_item)

        # Recalculate total amount
        total = sum(item.total_price.to_decimal() for item in self.order_items)
        self.total_amount = Decimal128(total)
        self.updated_at = datetime.utcnow()

        return self.save()

    def get_customer(self):
        from .customer import Customer
        return Customer.get_by_id(self.customer_id)

    def get_product_details(self):
        """Get product details for all order items"""
        product_details = []
        for item in self.order_items:
            product = Product.get_by_id(item.product_id)
            if product:
                product_details.append({
                    'order_item': item.to_dict(),
                    'product': product.to_dict()
                })
        return product_details

    @staticmethod
    def get_recent(limit=10):
        db = current_app.mongo.db
        orders_data = db.orders.find().sort('order_date', -1).limit(limit)
        return [Order.from_dict(order_data) for order_data in orders_data]

    @staticmethod
    def get_sales_stats(start_date, end_date):
        db = current_app.mongo.db
        pipeline = [
            {'$match': {
                'order_date': {'$gte': start_date, '$lte': end_date},
                'status': {'$ne': 'cancelled'}
            }},
            {'$group': {
                '_id': None,
                'total_orders': {'$sum': 1},
                'total_revenue': {'$sum': '$total_amount'},
                'average_order_value': {'$avg': '$total_amount'}
            }}
        ]

        result = list(db.orders.aggregate(pipeline))
        if result:
            return {
                'total_orders': result[0]['total_orders'],
                'total_revenue': float(result[0]['total_revenue'].to_decimal()),
                'average_order_value': float(result[0]['average_order_value'].to_decimal())
            }
        return {'total_orders': 0, 'total_revenue': 0, 'average_order_value': 0}

    def delete(self):
        db = current_app.mongo.db
        result = db.orders.delete_one({'_id': self._id})
        return result.deleted_count > 0

    @staticmethod
    def count(status=None):
        db = current_app.mongo.db
        query = {'status': status} if status else {}
        return db.orders.count_documents(query)