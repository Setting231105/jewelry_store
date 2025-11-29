from .helpers import validate_email


def validate_customer_data(data, is_update=False):
    """Validate customer data for create/update"""
    errors = []

    if not is_update or 'name' in data:
        if not data.get('name') or len(data['name'].strip()) < 2:
            errors.append('Tên khách hàng phải có ít nhất 2 ký tự')

    if not is_update or 'email' in data:
        if not data.get('email'):
            errors.append('Email là bắt buộc')
        elif not validate_email(data['email']):
            errors.append('Email không hợp lệ')

    if 'phone' in data and data.get('phone'):
        if len(data['phone'].strip()) < 10:
            errors.append('Số điện thoại phải có ít nhất 10 số')

    return errors


def validate_product_data(data, is_update=False):
    """Validate product data for create/update"""
    errors = []

    if not is_update or 'name' in data:
        if not data.get('name') or len(data['name'].strip()) < 2:
            errors.append('Tên sản phẩm phải có ít nhất 2 ký tự')

    if not is_update or 'price' in data:
        if data.get('price') is None:
            errors.append('Giá sản phẩm là bắt buộc')
        elif float(data.get('price', 0)) <= 0:
            errors.append('Giá sản phẩm phải lớn hơn 0')

    if not is_update or 'stock_quantity' in data:
        if data.get('stock_quantity') is None:
            errors.append('Số lượng tồn kho là bắt buộc')
        elif int(data.get('stock_quantity', -1)) < 0:
            errors.append('Số lượng tồn kho không được âm')

    return errors


def validate_order_data(data):
    """Validate order data"""
    errors = []

    if not data.get('customer_id'):
        errors.append('ID khách hàng là bắt buộc')

    if not data.get('order_items') or len(data['order_items']) == 0:
        errors.append('Đơn hàng phải có ít nhất 1 sản phẩm')
    else:
        for i, item in enumerate(data['order_items']):
            if not item.get('product_id'):
                errors.append(f'Sản phẩm thứ {i + 1} thiếu ID')
            if not item.get('quantity') or int(item.get('quantity', 0)) <= 0:
                errors.append(f'Sản phẩm thứ {i + 1} phải có số lượng lớn hơn 0')

    return errors


def validate_user_data(data, is_update=False):
    """Validate user data for registration/update"""
    errors = []

    if not is_update or 'email' in data:
        if not data.get('email'):
            errors.append('Email là bắt buộc')
        elif not validate_email(data['email']):
            errors.append('Email không hợp lệ')

    if not is_update or 'full_name' in data:
        if not data.get('full_name') or len(data['full_name'].strip()) < 2:
            errors.append('Họ tên phải có ít nhất 2 ký tự')

    if not is_update and not data.get('password'):
        errors.append('Mật khẩu là bắt buộc')
    elif not is_update and data.get('password') and len(data['password']) < 6:
        errors.append('Mật khẩu phải có ít nhất 6 ký tự')

    return errors