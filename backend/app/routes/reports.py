from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta
from bson import ObjectId

reports_bp = Blueprint('reports', __name__)


@reports_bp.route('/sales', methods=['GET'])
def sales_report():
    """Sales report - frontend: GET /api/reports/sales"""
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    group_by = request.args.get('group_by', 'day')

    # Parse dates
    try:
        start = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
    except:
        return jsonify({'message': 'Invalid date format'}), 400

    # Get orders in date range
    orders = list(reports_bp.mongo.db.orders.find({
        'order_date': {'$gte': start, '$lte': end}
    }))

    # Generate report data
    report_data = {
        'total_revenue': sum(float(order.get('total_amount', 0)) for order in orders),
        'total_orders': len(orders),
        'average_order_value': 0,
        'orders_by_status': {},
        'daily_data': {}
    }

    if orders:
        report_data['average_order_value'] = report_data['total_revenue'] / len(orders)

    # Count orders by status
    for order in orders:
        status = order.get('status', 'unknown')
        report_data['orders_by_status'][status] = report_data['orders_by_status'].get(status, 0) + 1

    # Group by day
    for order in orders:
        order_date = order['order_date'].strftime('%Y-%m-%d')
        if order_date not in report_data['daily_data']:
            report_data['daily_data'][order_date] = {
                'revenue': 0,
                'orders': 0
            }
        report_data['daily_data'][order_date]['revenue'] += float(order.get('total_amount', 0))
        report_data['daily_data'][order_date]['orders'] += 1

    return jsonify(report_data), 200


@reports_bp.route('/inventory', methods=['GET'])
def inventory_report():
    """Inventory report - frontend: GET /api/reports/inventory"""
    low_stock_only = request.args.get('low_stock_only', 'false').lower() == 'true'
    category = request.args.get('category', '')

    query = {'is_active': True}
    if low_stock_only:
        query['stock_quantity'] = {'$lt': 10}
    if category:
        query['category'] = category

    products = list(reports_bp.mongo.db.products.find(query))

    total_value = sum(float(product.get('price', 0)) * product.get('stock_quantity', 0) for product in products)

    return jsonify({
        'products': [{
            'id': str(product['_id']),
            'name': product.get('name'),
            'category': product.get('category'),
            'stock_quantity': product.get('stock_quantity', 0),
            'price': float(product.get('price', 0)),
            'stock_value': float(product.get('price', 0)) * product.get('stock_quantity', 0)
        } for product in products],
        'total_products': len(products),
        'total_stock_value': total_value,
        'low_stock_count': len([p for p in products if p.get('stock_quantity', 0) < 10])
    }), 200


@reports_bp.route('/customers', methods=['GET'])
def customer_report():
    """Customer report - frontend: GET /api/reports/customers"""
    top_customers = int(request.args.get('top_customers', 10))

    # Aggregate to get top customers by order value
    pipeline = [
        {'$group': {
            '_id': '$customer_id',
            'total_orders': {'$sum': 1},
            'total_spent': {'$sum': '$total_amount'}
        }},
        {'$sort': {'total_spent': -1}},
        {'$limit': top_customers}
    ]

    top_customers_data = list(reports_bp.mongo.db.orders.aggregate(pipeline))

    # Populate customer names
    for customer in top_customers_data:
        customer_data = reports_bp.mongo.db.customers.find_one({'_id': customer['_id']})
        if customer_data:
            customer['customer_name'] = customer_data.get('name')
            customer['customer_email'] = customer_data.get('email')
        customer['total_spent'] = float(customer['total_spent'])

    return jsonify({
        'top_customers': top_customers_data,
        'total_customers': reports_bp.mongo.db.customers.count_documents({})
    }), 200