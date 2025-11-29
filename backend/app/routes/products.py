from flask import Blueprint, request, jsonify, current_app
from bson import ObjectId, Decimal128
from datetime import datetime
from decimal import Decimal
import os
from werkzeug.utils import secure_filename

products_bp = Blueprint('products', __name__)

# Configuration for file uploads
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB


def allowed_file(filename):
    return '.' in filename and \
        filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def save_image_file(file):
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # Create uploads directory if it doesn't exist
        upload_dir = os.path.join(current_app.root_path, 'static', 'uploads', 'products')
        os.makedirs(upload_dir, exist_ok=True)

        # Generate unique filename
        from datetime import datetime
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S_')
        filename = timestamp + filename

        file_path = os.path.join(upload_dir, filename)
        file.save(file_path)

        # Return relative path for web access
        return f'/static/uploads/products/{filename}'
    return None


@products_bp.route('/', methods=['GET'])
def get_products():
    """Lấy danh sách products - frontend: GET /api/products"""
    try:
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 10))
        search = request.args.get('search', '')
        category = request.args.get('category', '')
        active_only = request.args.get('active_only', 'true').lower() == 'true'

        db = current_app.mongo.db
        query = {}

        if active_only:
            query['is_active'] = True

        if search:
            query['$or'] = [
                {'name': {'$regex': search, '$options': 'i'}},
                {'description': {'$regex': search, '$options': 'i'}},
                {'sku': {'$regex': search, '$options': 'i'}},
                {'category': {'$regex': search, '$options': 'i'}}
            ]

        if category:
            query['category'] = category

        skip = (page - 1) * per_page
        products_cursor = db.products.find(query).skip(skip).limit(per_page)
        products = list(products_cursor)
        total = db.products.count_documents(query)

        # Format response for frontend compatibility
        formatted_products = []
        for product in products:
            formatted_product = {
                'id': str(product['_id']),
                '_id': str(product['_id']),  # For frontend compatibility
                'name': product.get('name', ''),
                'description': product.get('description', ''),
                'price': float(product.get('price', Decimal128('0')).to_decimal()),
                'stock_quantity': product.get('stock_quantity', 0),
                'stock': product.get('stock_quantity', 0),  # Alias for frontend
                'category': product.get('category', ''),
                'sku': product.get('sku', ''),
                'productCode': product.get('sku', ''),  # Alias for frontend
                'cost': float(product.get('cost', Decimal128('0')).to_decimal()),
                'min_stock': product.get('min_stock', 1),
                'minStock': product.get('min_stock', 1),  # Alias for frontend
                'image': product.get('image'),
                'is_active': product.get('is_active', True),
                'created_at': product.get('created_at').isoformat() if product.get('created_at') else None,
                'updated_at': product.get('updated_at').isoformat() if product.get('updated_at') else None
            }
            formatted_products.append(formatted_product)

        return jsonify({
            'success': True,
            'data': formatted_products,  # Changed from 'products' to 'data' for frontend
            'total': total,
            'pages': (total + per_page - 1) // per_page,
            'current_page': page,
            'per_page': per_page
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tải danh sách sản phẩm: {str(e)}'
        }), 500


@products_bp.route('/<product_id>', methods=['GET'])
def get_product(product_id):
    """Lấy thông tin product - frontend: GET /api/products/1"""
    try:
        db = current_app.mongo.db
        product = db.products.find_one({'_id': ObjectId(product_id)})
        if not product:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy sản phẩm'
            }), 404

        formatted_product = {
            'id': str(product['_id']),
            '_id': str(product['_id']),  # For frontend compatibility
            'name': product.get('name', ''),
            'description': product.get('description', ''),
            'price': float(product.get('price', Decimal128('0')).to_decimal()),
            'stock_quantity': product.get('stock_quantity', 0),
            'stock': product.get('stock_quantity', 0),  # Alias for frontend
            'category': product.get('category', ''),
            'sku': product.get('sku', ''),
            'productCode': product.get('sku', ''),  # Alias for frontend
            'cost': float(product.get('cost', Decimal128('0')).to_decimal()),
            'min_stock': product.get('min_stock', 1),
            'minStock': product.get('min_stock', 1),  # Alias for frontend
            'image': product.get('image'),
            'is_active': product.get('is_active', True),
            'created_at': product.get('created_at').isoformat() if product.get('created_at') else None,
            'updated_at': product.get('updated_at').isoformat() if product.get('updated_at') else None
        }

        return jsonify({
            'success': True,
            'data': formatted_product
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tải thông tin sản phẩm: {str(e)}'
        }), 500


@products_bp.route('/', methods=['POST'])
def create_product():
    """Tạo product mới - frontend: POST /api/products"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                'success': False,
                'message': 'Dữ liệu không hợp lệ'
            }), 400

        # Validation
        required_fields = ['name', 'price', 'category']
        for field in required_fields:
            if not data.get(field):
                return jsonify({
                    'success': False,
                    'message': f'Thiếu trường bắt buộc: {field}'
                }), 400

        db = current_app.mongo.db

        # Check if SKU already exists
        if data.get('sku'):
            existing_product = db.products.find_one({'sku': data['sku']})
            if existing_product:
                return jsonify({
                    'success': False,
                    'message': 'Mã SKU đã tồn tại'
                }), 400

        product_data = {
            'name': data.get('name'),
            'description': data.get('description', ''),
            'price': Decimal128(Decimal(str(data.get('price', 0)))),
            'stock_quantity': data.get('stock_quantity', data.get('stock', 0)),
            'category': data.get('category'),
            'sku': data.get('sku', ''),
            'cost': Decimal128(Decimal(str(data.get('cost', 0)))),
            'min_stock': data.get('min_stock', data.get('minStock', 1)),
            'image': data.get('image'),
            'is_active': data.get('is_active', True),
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }

        result = db.products.insert_one(product_data)

        return jsonify({
            'success': True,
            'message': 'Tạo sản phẩm thành công',
            'data': {
                'id': str(result.inserted_id)
            }
        }), 201

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi tạo sản phẩm: {str(e)}'
        }), 500


@products_bp.route('/<product_id>', methods=['PUT'])
def update_product(product_id):
    """Cập nhật product - frontend: PUT /api/products/1"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                'success': False,
                'message': 'Dữ liệu không hợp lệ'
            }), 400

        db = current_app.mongo.db

        # Check if product exists
        existing_product = db.products.find_one({'_id': ObjectId(product_id)})
        if not existing_product:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy sản phẩm'
            }), 404

        # Check if SKU already exists (excluding current product)
        if data.get('sku') and data['sku'] != existing_product.get('sku'):
            sku_exists = db.products.find_one({
                'sku': data['sku'],
                '_id': {'$ne': ObjectId(product_id)}
            })
            if sku_exists:
                return jsonify({
                    'success': False,
                    'message': 'Mã SKU đã tồn tại'
                }), 400

        update_data = {
            'updated_at': datetime.utcnow()
        }

        # Only update fields that are provided
        fields_to_update = [
            'name', 'description', 'category', 'sku', 'image', 'is_active'
        ]

        for field in fields_to_update:
            if field in data:
                update_data[field] = data[field]

        # Handle numeric fields
        if 'price' in data:
            update_data['price'] = Decimal128(Decimal(str(data['price'])))

        if 'cost' in data:
            update_data['cost'] = Decimal128(Decimal(str(data['cost'])))

        if 'stock_quantity' in data or 'stock' in data:
            stock_value = data.get('stock_quantity', data.get('stock'))
            update_data['stock_quantity'] = stock_value

        if 'min_stock' in data or 'minStock' in data:
            min_stock_value = data.get('min_stock', data.get('minStock'))
            update_data['min_stock'] = min_stock_value

        result = db.products.update_one(
            {'_id': ObjectId(product_id)},
            {'$set': update_data}
        )

        if result.matched_count == 0:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy sản phẩm'
            }), 404

        return jsonify({
            'success': True,
            'message': 'Cập nhật sản phẩm thành công'
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi cập nhật sản phẩm: {str(e)}'
        }), 500


@products_bp.route('/<product_id>', methods=['DELETE'])
def delete_product(product_id):
    """Xóa product - frontend: DELETE /api/products/1"""
    try:
        db = current_app.mongo.db

        # Check if product exists
        existing_product = db.products.find_one({'_id': ObjectId(product_id)})
        if not existing_product:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy sản phẩm'
            }), 404

        # Soft delete (set is_active to False) instead of actual deletion
        result = db.products.update_one(
            {'_id': ObjectId(product_id)},
            {'$set': {
                'is_active': False,
                'updated_at': datetime.utcnow()
            }}
        )

        if result.matched_count == 0:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy sản phẩm'
            }), 404

        return jsonify({
            'success': True,
            'message': 'Xóa sản phẩm thành công'
        }), 200

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi xóa sản phẩm: {str(e)}'
        }), 500


@products_bp.route('/<product_id>/image', methods=['POST'])
def upload_product_image(product_id):
    """Upload hình ảnh sản phẩm"""
    try:
        if 'image' not in request.files:
            return jsonify({
                'success': False,
                'message': 'Không có file hình ảnh'
            }), 400

        file = request.files['image']
        if file.filename == '':
            return jsonify({
                'success': False,
                'message': 'Không có file được chọn'
            }), 400

        if file and allowed_file(file.filename):
            # Check file size
            file.seek(0, 2)  # Seek to end
            file_size = file.tell()
            file.seek(0)  # Seek back to start

            if file_size > MAX_FILE_SIZE:
                return jsonify({
                    'success': False,
                    'message': 'Kích thước file quá lớn (tối đa 16MB)'
                }), 400

            # Save image file
            image_path = save_image_file(file)

            if not image_path:
                return jsonify({
                    'success': False,
                    'message': 'Định dạng file không hợp lệ'
                }), 400

            # Update product with image path
            db = current_app.mongo.db
            result = db.products.update_one(
                {'_id': ObjectId(product_id)},
                {'$set': {
                    'image': image_path,
                    'updated_at': datetime.utcnow()
                }}
            )

            if result.matched_count == 0:
                return jsonify({
                    'success': False,
                    'message': 'Không tìm thấy sản phẩm'
                }), 404

            return jsonify({
                'success': True,
                'message': 'Upload hình ảnh thành công',
                'data': {
                    'image_url': image_path
                }
            }), 200

        else:
            return jsonify({
                'success': False,
                'message': 'Định dạng file không được hỗ trợ'
            }), 400

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Lỗi khi upload hình ảnh: {str(e)}'
        }), 500