from flask import Blueprint, request, jsonify
from bson import ObjectId, Decimal128
from datetime import datetime
from decimal import Decimal

orders_bp = Blueprint('orders', __name__)


@orders_bp.route('/', methods=['GET'])
def get_orders():
    """Lấy danh sách orders - frontend: GET /api/orders"""
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 10))
    status = request.args.get('status', '')
    customer_id = request.args.get('customer_id', '')

    query = {}
    if status:
        query['status'] = status
    if customer_id:
        query['customer_id'] = ObjectId(customer_id)

    skip = (page - 1) * per_page
    orders = list(orders_bp.mongo.db.orders.find(query).skip(skip).limit(per_page))

    # Populate customer and product data
    for order in orders:
        # Get customer info
        if 'customer_id' in order:
            customer = orders_bp.mongo.db.customers.find_one({'_id': order['customer_id']})
            if customer:
                order['customer'] = {
                    'id': str(customer['_id']),
                    'name': customer.get('name'),
                    'email': customer.get('email')
                }

        # Calculate total amount
        total = 0
        for item in order.get('order_items', []):
            if 'total_price' in item:
                total += float(item['total_price'])
        order['total_amount'] = total

    total = orders_bp.mongo.db.orders.count_documents(query)

    return jsonify({
        'orders': [{
            'id': str(order['_id']),
            'order_date': order.get('order_date'),
            'status': order.get('status'),
            'total_amount': order.get('total_amount', 0),
            'customer': order.get('customer'),
            'notes': order.get('notes'),
            'created_at': order.get('created_at')
        } for order in orders],
        'total': total,
        'pages': (total + per_page - 1) // per_page,
        'current_page': page
    }), 200


@orders_bp.route('/<order_id>', methods=['GET'])
def get_order(order_id):
    """Lấy thông tin order - frontend: GET /api/orders/1"""
    order = orders_bp.mongo.db.orders.find_one({'_id': ObjectId(order_id)})
    if not order:
        return jsonify({'message': 'Order not found'}), 404

    # Populate customer and product data
    if 'customer_id' in order:
        customer = orders_bp.mongo.db.customers.find_one({'_id': order['customer_id']})
        if customer:
            order['customer'] = {
                'id': str(customer['_id']),
                'name': customer.get('name'),
                'email': customer.get('email'),
                'phone': customer.get('phone')
            }

    # Populate product info for order items
    for item in order.get('order_items', []):
        if 'product_id' in item:
            product = orders_bp.mongo.db.products.find_one({'_id': item['product_id']})
            if product:
                item['product'] = {
                    'id': str(product['_id']),
                    'name': product.get('name'),
                    'price': float(product.get('price', 0))
                }

    return jsonify({
        'id': str(order['_id']),
        'customer_id': str(order.get('customer_id')),
        'customer': order.get('customer'),
        'order_date': order.get('order_date'),
        'status': order.get('status'),
        'notes': order.get('notes'),
        'order_items': order.get('order_items', []),
        'total_amount': order.get('total_amount', 0),
        'created_at': order.get('created_at'),
        'updated_at': order.get('updated_at')
    }), 200


@orders_bp.route('/', methods=['POST'])
def create_order():
    """Tạo order mới - frontend: POST /api/orders"""
    data = request.get_json()

    # Calculate total amount and prepare order items
    order_items = []
    total_amount = 0

    for item in data.get('order_items', []):
        product = orders_bp.mongo.db.products.find_one({'_id': ObjectId(item['product_id'])})
        if product:
            item_total = float(product['price']) * item['quantity']
            order_items.append({
                'product_id': ObjectId(item['product_id']),
                'quantity': item['quantity'],
                'unit_price': product['price'],
                'total_price': Decimal128(Decimal(str(item_total)))
            })
            total_amount += item_total

    order = {
        'customer_id': ObjectId(data.get('customer_id')),
        'order_date': datetime.utcnow(),
        'status': 'pending',
        'notes': data.get('notes'),
        'order_items': order_items,
        'total_amount': Decimal128(Decimal(str(total_amount))),
        'created_at': datetime.utcnow(),
        'updated_at': datetime.utcnow()
    }

    result = orders_bp.mongo.db.orders.insert_one(order)

    return jsonify({
        'id': str(result.inserted_id),
        'message': 'Order created successfully',
        'total_amount': total_amount
    }), 201


@orders_bp.route('/<order_id>', methods=['PUT'])
def update_order(order_id):
    """Cập nhật order - frontend: PUT /api/orders/1"""
    data = request.get_json()

    update_data = {
        'status': data.get('status'),
        'notes': data.get('notes'),
        'updated_at': datetime.utcnow()
    }

    # Remove None values
    update_data = {k: v for k, v in update_data.items() if v is not None}

    result = orders_bp.mongo.db.orders.update_one(
        {'_id': ObjectId(order_id)},
        {'$set': update_data}
    )

    if result.matched_count == 0:
        return jsonify({'message': 'Order not found'}), 404

    return jsonify({'message': 'Order updated successfully'}), 200


@orders_bp.route('/<order_id>/status', methods=['PATCH'])
def update_order_status(order_id):
    """Cập nhật status order - frontend: PATCH /api/orders/1/status"""
    data = request.get_json()
    status = data.get('status')

    if not status:
        return jsonify({'message': 'Status is required'}), 400

    result = orders_bp.mongo.db.orders.update_one(
        {'_id': ObjectId(order_id)},
        {'$set': {'status': status, 'updated_at': datetime.utcnow()}}
    )

    if result.matched_count == 0:
        return jsonify({'message': 'Order not found'}), 404

    return jsonify({'message': 'Order status updated successfully'}), 200