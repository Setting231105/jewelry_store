from flask import Blueprint, request, jsonify, current_app
from bson import ObjectId
from datetime import datetime

customers_bp = Blueprint('customers', __name__)


@customers_bp.route('/', methods=['GET'])
def get_customers():
    """Lấy danh sách customers - GET /api/customers"""
    try:
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 10))
        search = request.args.get('search', '')
        sort_by = request.args.get('sort_by', 'created_at')
        sort_order = int(request.args.get('sort_order', -1))  # -1: desc, 1: asc

        db = current_app.mongo.db
        query = {}

        if search:
            query = {
                '$or': [
                    {'name': {'$regex': search, '$options': 'i'}},
                    {'email': {'$regex': search, '$options': 'i'}},
                    {'phone': {'$regex': search, '$options': 'i'}},
                    {'company': {'$regex': search, '$options': 'i'}},
                    {'customer_code': {'$regex': search, '$options': 'i'}}
                ]
            }

        skip = (page - 1) * per_page

        # Lấy danh sách customers với sort
        customers_cursor = db.customers.find(query).sort(sort_by, sort_order).skip(skip).limit(per_page)
        customers = list(customers_cursor)
        total = db.customers.count_documents(query)

        # Format response cho frontend
        formatted_customers = []
        for customer in customers:
            # Tính toán thống kê từ orders
            total_orders = db.orders.count_documents({'customer_id': str(customer['_id'])})

            # Tính tổng chi tiêu
            pipeline = [
                {'$match': {'customer_id': str(customer['_id'])}},
                {'$group': {'_id': None, 'total': {'$sum': '$total_amount'}}}
            ]
            total_spent_result = list(db.orders.aggregate(pipeline))
            total_spent = total_spent_result[0]['total'] if total_spent_result else 0

            formatted_customer = {
                'id': str(customer['_id']),
                '_id': str(customer['_id']),
                'name': customer.get('name', ''),
                'email': customer.get('email', ''),
                'phone': customer.get('phone', ''),
                'address': customer.get('address', ''),
                'company': customer.get('company', ''),
                'birthday': customer.get('birthday'),
                'note': customer.get('note', ''),
                'customerCode': customer.get('customer_code', ''),
                'totalOrders': total_orders,
                'totalSpent': total_spent,
                'created_at': customer.get('created_at').isoformat() if customer.get('created_at') else None,
                'updated_at': customer.get('updated_at').isoformat() if customer.get('updated_at') else None
            }
            formatted_customers.append(formatted_customer)

        return jsonify({
            'success': True,
            'data': formatted_customers,
            'pagination': {
                'total': total,
                'pages': (total + per_page - 1) // per_page,
                'current_page': page,
                'per_page': per_page
            }
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tải danh sách khách hàng: {str(e)}'
        }), 500


@customers_bp.route('/stats', methods=['GET'])
def get_customer_stats():
    """Thống kê khách hàng - GET /api/customers/stats"""
    try:
        db = current_app.mongo.db

        total_customers = db.customers.count_documents({})

        # Tính VIP customers (giả sử tổng chi tiêu > 30,000,000 là VIP)
        vip_threshold = 30000000

        # Lấy tất cả customers để tính VIP
        all_customers = db.customers.find({}, {'_id': 1})
        vip_count = 0

        for customer in all_customers:
            pipeline = [
                {'$match': {'customer_id': str(customer['_id'])}},
                {'$group': {'_id': None, 'total': {'$sum': '$total_amount'}}}
            ]
            total_spent_result = list(db.orders.aggregate(pipeline))
            total_spent = total_spent_result[0]['total'] if total_spent_result else 0

            if total_spent >= vip_threshold:
                vip_count += 1

        regular_customers = total_customers - vip_count

        return jsonify({
            'success': True,
            'data': {
                'total': total_customers,
                'vip': vip_count,
                'regular': regular_customers
            }
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tải thống kê: {str(e)}'
        }), 500


@customers_bp.route('/<customer_id>', methods=['GET'])
def get_customer(customer_id):
    """Lấy thông tin customer - GET /api/customers/1"""
    try:
        db = current_app.mongo.db
        customer = db.customers.find_one({'_id': ObjectId(customer_id)})

        if not customer:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy khách hàng'
            }), 404

        # Tính toán thống kê
        total_orders = db.orders.count_documents({'customer_id': customer_id})

        pipeline = [
            {'$match': {'customer_id': customer_id}},
            {'$group': {'_id': None, 'total': {'$sum': '$total_amount'}}}
        ]
        total_spent_result = list(db.orders.aggregate(pipeline))
        total_spent = total_spent_result[0]['total'] if total_spent_result else 0

        avg_order_value = total_spent / total_orders if total_orders > 0 else 0

        formatted_customer = {
            'id': str(customer['_id']),
            '_id': str(customer['_id']),
            'name': customer.get('name', ''),
            'email': customer.get('email', ''),
            'phone': customer.get('phone', ''),
            'address': customer.get('address', ''),
            'company': customer.get('company', ''),
            'birthday': customer.get('birthday'),
            'note': customer.get('note', ''),
            'customerCode': customer.get('customer_code', ''),
            'totalOrders': total_orders,
            'totalSpent': total_spent,
            'avgOrderValue': avg_order_value,
            'created_at': customer.get('created_at').isoformat() if customer.get('created_at') else None,
            'updated_at': customer.get('updated_at').isoformat() if customer.get('updated_at') else None
        }

        return jsonify({
            'success': True,
            'data': formatted_customer
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tải thông tin khách hàng: {str(e)}'
        }), 500


@customers_bp.route('/<customer_id>/orders', methods=['GET'])
def get_customer_orders(customer_id):
    """Lấy danh sách đơn hàng của khách hàng - GET /api/customers/1/orders"""
    try:
        db = current_app.mongo.db
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 5))

        skip = (page - 1) * per_page

        orders = list(db.orders.find({'customer_id': customer_id})
                      .sort('created_at', -1)
                      .skip(skip)
                      .limit(per_page))

        total_orders = db.orders.count_documents({'customer_id': customer_id})

        formatted_orders = []
        for order in orders:
            formatted_orders.append({
                'id': str(order['_id']),
                '_id': str(order['_id']),
                'orderCode': order.get('order_code', f"DH{str(order['_id'])[-6:].upper()}"),
                'orderDate': order.get('created_at').isoformat() if order.get('created_at') else None,
                'productName': order.get('product_name', 'Sản phẩm'),
                'totalAmount': order.get('total_amount', 0),
                'status': order.get('status', 'pending'),
                'paymentStatus': order.get('payment_status', 'unpaid')
            })

        return jsonify({
            'success': True,
            'data': formatted_orders,
            'pagination': {
                'total': total_orders,
                'pages': (total_orders + per_page - 1) // per_page,
                'current_page': page,
                'per_page': per_page
            }
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tải đơn hàng: {str(e)}'
        }), 500


@customers_bp.route('/', methods=['POST'])
def create_customer():
    """Tạo customer mới - POST /api/customers"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                'success': False,
                'message': 'Dữ liệu không hợp lệ'
            }), 400

        # Validation
        required_fields = ['name', 'phone']
        for field in required_fields:
            if not data.get(field):
                return jsonify({
                    'success': False,
                    'message': f'Thiếu trường bắt buộc: {field}'
                }), 400

        db = current_app.mongo.db

        # Check duplicate phone
        existing_customer = db.customers.find_one({'phone': data['phone']})
        if existing_customer:
            return jsonify({
                'success': False,
                'message': 'Số điện thoại đã tồn tại'
            }), 400

        # Check duplicate email nếu có
        if data.get('email'):
            existing_email = db.customers.find_one({'email': data['email']})
            if existing_email:
                return jsonify({
                    'success': False,
                    'message': 'Email đã tồn tại'
                }), 400

        # Tạo customer code tự động
        customer_code = data.get('customerCode') or f"KH{str(ObjectId())[-6:].upper()}"

        customer_data = {
            'name': data.get('name'),
            'email': data.get('email', ''),
            'phone': data.get('phone'),
            'address': data.get('address', ''),
            'company': data.get('company', ''),
            'birthday': data.get('birthday'),
            'note': data.get('note', ''),
            'customer_code': customer_code,
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }

        result = db.customers.insert_one(customer_data)

        return jsonify({
            'success': True,
            'message': 'Tạo khách hàng thành công',
            'data': {
                'id': str(result.inserted_id),
                'customerCode': customer_code
            }
        }), 201

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tạo khách hàng: {str(e)}'
        }), 500


@customers_bp.route('/<customer_id>', methods=['PUT'])
def update_customer(customer_id):
    """Cập nhật customer - PUT /api/customers/1"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                'success': False,
                'message': 'Dữ liệu không hợp lệ'
            }), 400

        db = current_app.mongo.db

        # Check if customer exists
        existing_customer = db.customers.find_one({'_id': ObjectId(customer_id)})
        if not existing_customer:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy khách hàng'
            }), 404

        update_data = {
            'updated_at': datetime.utcnow()
        }

        # Only update fields that are provided
        fields_to_update = [
            'name', 'email', 'phone', 'address', 'company', 'birthday', 'note', 'customer_code'
        ]

        for field in fields_to_update:
            if field in data:
                update_data[field] = data[field]

        # Check duplicate phone (excluding current customer)
        if 'phone' in data and data['phone'] != existing_customer.get('phone'):
            phone_exists = db.customers.find_one({
                'phone': data['phone'],
                '_id': {'$ne': ObjectId(customer_id)}
            })
            if phone_exists:
                return jsonify({
                    'success': False,
                    'message': 'Số điện thoại đã tồn tại'
                }), 400

        # Check duplicate email (excluding current customer)
        if 'email' in data and data['email'] != existing_customer.get('email'):
            email_exists = db.customers.find_one({
                'email': data['email'],
                '_id': {'$ne': ObjectId(customer_id)}
            })
            if email_exists:
                return jsonify({
                    'success': False,
                    'message': 'Email đã tồn tại'
                }), 400

        result = db.customers.update_one(
            {'_id': ObjectId(customer_id)},
            {'$set': update_data}
        )

        if result.matched_count == 0:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy khách hàng'
            }), 404

        return jsonify({
            'success': True,
            'message': 'Cập nhật khách hàng thành công'
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi cập nhật khách hàng: {str(e)}'
        }), 500


@customers_bp.route('/<customer_id>', methods=['DELETE'])
def delete_customer(customer_id):
    """Xóa customer - DELETE /api/customers/1"""
    try:
        db = current_app.mongo.db

        # Check if customer exists
        existing_customer = db.customers.find_one({'_id': ObjectId(customer_id)})
        if not existing_customer:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy khách hàng'
            }), 404

        # Check if customer has orders
        order_count = db.orders.count_documents({'customer_id': customer_id})
        if order_count > 0:
            return jsonify({
                'success': False,
                'message': f'Không thể xóa khách hàng đã có {order_count} đơn hàng'
            }), 400

        result = db.customers.delete_one({'_id': ObjectId(customer_id)})

        if result.deleted_count == 0:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy khách hàng'
            }), 404

        return jsonify({
            'success': True,
            'message': 'Xóa khách hàng thành công'
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi xóa khách hàng: {str(e)}'
        }), 500


@customers_bp.route('/bulk', methods=['POST'])
def bulk_create_customers():
    """Tạo nhiều customers cùng lúc - POST /api/customers/bulk"""
    try:
        data = request.get_json()

        if not data or not isinstance(data, list):
            return jsonify({
                'success': False,
                'message': 'Dữ liệu không hợp lệ'
            }), 400

        db = current_app.mongo.db
        created_count = 0
        errors = []

        for index, customer_data in enumerate(data):
            try:
                # Validation
                if not customer_data.get('name') or not customer_data.get('phone'):
                    errors.append(f"Dòng {index + 1}: Thiếu tên hoặc số điện thoại")
                    continue

                # Check duplicate phone
                existing_customer = db.customers.find_one({'phone': customer_data['phone']})
                if existing_customer:
                    errors.append(f"Dòng {index + 1}: Số điện thoại {customer_data['phone']} đã tồn tại")
                    continue

                customer_doc = {
                    'name': customer_data.get('name'),
                    'email': customer_data.get('email', ''),
                    'phone': customer_data.get('phone'),
                    'address': customer_data.get('address', ''),
                    'company': customer_data.get('company', ''),
                    'birthday': customer_data.get('birthday'),
                    'note': customer_data.get('note', ''),
                    'customer_code': customer_data.get('customerCode') or f"KH{str(ObjectId())[-6:].upper()}",
                    'created_at': datetime.utcnow(),
                    'updated_at': datetime.utcnow()
                }

                db.customers.insert_one(customer_doc)
                created_count += 1

            except Exception as e:
                errors.append(f"Dòng {index + 1}: {str(e)}")

        return jsonify({
            'success': True,
            'message': f'Tạo thành công {created_count} khách hàng',
            'data': {
                'created_count': created_count,
                'error_count': len(errors),
                'errors': errors
            }
        }), 201

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tạo hàng loạt khách hàng: {str(e)}'
        }), 500