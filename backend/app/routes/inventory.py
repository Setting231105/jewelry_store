from flask import Blueprint, request, jsonify
from bson import ObjectId

inventory_bp = Blueprint('inventory', __name__)


@inventory_bp.route('/', methods=['GET'])
def get_inventory():
    """Lấy inventory - frontend: GET /api/inventory"""
    low_stock = request.args.get('low_stock', 'false').lower() == 'true'
    threshold = int(request.args.get('threshold', 10))

    query = {'is_active': True}
    if low_stock:
        query['stock_quantity'] = {'$lt': threshold}

    products = list(inventory_bp.mongo.db.products.find(query))

    return jsonify({
        'products': [{
            'id': str(product['_id']),
            'name': product.get('name'),
            'stock_quantity': product.get('stock_quantity', 0),
            'price': float(product.get('price', 0)),
            'category': product.get('category'),
            'sku': product.get('sku')
        } for product in products]
    }), 200


@inventory_bp.route('/low-stock', methods=['GET'])
def get_low_stock():
    """Lấy sản phẩm sắp hết hàng - frontend: GET /api/inventory/low-stock"""
    threshold = int(request.args.get('threshold', 10))

    products = list(inventory_bp.mongo.db.products.find({
        'stock_quantity': {'$lt': threshold},
        'is_active': True
    }))

    return jsonify({
        'products': [{
            'id': str(product['_id']),
            'name': product.get('name'),
            'stock_quantity': product.get('stock_quantity', 0),
            'price': float(product.get('price', 0)),
            'category': product.get('category')
        } for product in products],
        'low_stock_count': len(products),
        'threshold': threshold
    }), 200


@inventory_bp.route('/<product_id>/stock', methods=['PATCH'])
def update_stock(product_id):
    """Cập nhật stock - frontend: PATCH /api/inventory/1/stock"""
    data = request.get_json()
    new_stock = data.get('stock_quantity')

    if new_stock is None or new_stock < 0:
        return jsonify({'message': 'Invalid stock quantity'}), 400

    result = inventory_bp.mongo.db.products.update_one(
        {'_id': ObjectId(product_id)},
        {'$set': {'stock_quantity': new_stock}}
    )

    if result.matched_count == 0:
        return jsonify({'message': 'Product not found'}), 404

    return jsonify({'message': 'Stock updated successfully'}), 200


@inventory_bp.route('/<product_id>/restock', methods=['POST'])
def restock_product(product_id):
    """Nhập thêm hàng - frontend: POST /api/inventory/1/restock"""
    data = request.get_json()
    quantity = data.get('quantity', 0)

    if quantity <= 0:
        return jsonify({'message': 'Quantity must be positive'}), 400

    product = inventory_bp.mongo.db.products.find_one({'_id': ObjectId(product_id)})
    if not product:
        return jsonify({'message': 'Product not found'}), 404

    new_stock = product.get('stock_quantity', 0) + quantity

    inventory_bp.mongo.db.products.update_one(
        {'_id': ObjectId(product_id)},
        {'$set': {'stock_quantity': new_stock}}
    )

    return jsonify({
        'message': f'Restocked {quantity} items successfully',
        'new_stock': new_stock
    }), 200