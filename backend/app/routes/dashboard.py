from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta

dashboard_bp = Blueprint('dashboard', __name__)


@dashboard_bp.route('/stats', methods=['GET'])
def get_dashboard_stats():
    """Lấy dashboard stats - frontend: GET /api/dashboard/stats"""
    period = request.args.get('period', 'today')

    # Calculate date range based on period
    end_date = datetime.utcnow()
    if period == 'today':
        start_date = end_date.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == 'week':
        start_date = end_date - timedelta(days=7)
    elif period == 'month':
        start_date = end_date - timedelta(days=30)
    else:  # year
        start_date = end_date - timedelta(days=365)

    # Get orders in period
    orders = list(dashboard_bp.mongo.db.orders.find({
        'order_date': {'$gte': start_date, '$lte': end_date}
    }))

    # Calculate stats
    total_revenue = sum(float(order.get('total_amount', 0)) for order in orders)
    total_orders = len(orders)

    # Get total customers
    total_customers = dashboard_bp.mongo.db.customers.count_documents({})

    # Get low stock products
    low_stock_products = list(dashboard_bp.mongo.db.products.find({
        'stock_quantity': {'$lt': 10},
        'is_active': True
    }))

    return jsonify({
        'total_revenue': total_revenue,
        'total_orders': total_orders,
        'total_customers': total_customers,
        'low_stock_items': len(low_stock_products),
        'period': period
    }), 200


@dashboard_bp.route('/recent-orders', methods=['GET'])
def get_recent_orders():
    """Lấy recent orders - frontend: GET /api/dashboard/recent-orders"""
    limit = int(request.args.get('limit', 10))

    orders = list(dashboard_bp.mongo.db.orders.find()
                  .sort('order_date', -1)
                  .limit(limit))

    # Populate customer data
    for order in orders:
        if 'customer_id' in order:
            customer = dashboard_bp.mongo.db.customers.find_one({'_id': order['customer_id']})
            if customer:
                order['customer_name'] = customer.get('name')

    return jsonify({
        'orders': [{
            'id': str(order['_id']),
            'order_date': order.get('order_date'),
            'status': order.get('status'),
            'total_amount': float(order.get('total_amount', 0)),
            'customer_name': order.get('customer_name', 'Unknown')
        } for order in orders]
    }), 200


@dashboard_bp.route('/top-products', methods=['GET'])
def get_top_products():
    """Lấy top products - frontend: GET /api/dashboard/top-products"""
    limit = int(request.args.get('limit', 10))

    # Aggregate to get top selling products
    pipeline = [
        {'$unwind': '$order_items'},
        {'$group': {
            '_id': '$order_items.product_id',
            'total_sold': {'$sum': '$order_items.quantity'},
            'total_revenue': {'$sum': '$order_items.total_price'}
        }},
        {'$sort': {'total_sold': -1}},
        {'$limit': limit}
    ]

    top_products = list(dashboard_bp.mongo.db.orders.aggregate(pipeline))

    # Populate product names
    for product in top_products:
        product_data = dashboard_bp.mongo.db.products.find_one({'_id': product['_id']})
        if product_data:
            product['product_name'] = product_data.get('name')
            product['product_sku'] = product_data.get('sku')
        product['total_revenue'] = float(product['total_revenue'])

    return jsonify({'top_products': top_products}), 200


@dashboard_bp.route('/quick-stats', methods=['GET'])
def get_quick_stats():
    """Lấy quick stats - frontend: GET /api/dashboard/quick-stats"""
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    week_ago = today - timedelta(days=7)

    # Today's stats
    today_orders = list(dashboard_bp.mongo.db.orders.find({
        'order_date': {'$gte': today}
    }))
    today_revenue = sum(float(order.get('total_amount', 0)) for order in today_orders)

    # Week's stats
    week_orders = list(dashboard_bp.mongo.db.orders.find({
        'order_date': {'$gte': week_ago}
    }))
    week_revenue = sum(float(order.get('total_amount', 0)) for order in week_orders)

    # Other stats
    total_customers = dashboard_bp.mongo.db.customers.count_documents({})
    low_stock_count = dashboard_bp.mongo.db.products.count_documents({
        'stock_quantity': {'$lt': 10},
        'is_active': True
    })

    return jsonify({
        'today_revenue': today_revenue,
        'today_orders': len(today_orders),
        'week_revenue': week_revenue,
        'week_orders': len(week_orders),
        'total_customers': total_customers,
        'low_stock_items': low_stock_count
    }), 200