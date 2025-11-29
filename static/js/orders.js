// Orders Management với MongoDB
document.addEventListener('DOMContentLoaded', function() {
    initializeOrdersPage();

    // Mobile menu toggle - GIỮ NGUYÊN
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('sidebar');
    const mobileOverlay = document.getElementById('mobileOverlay');

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', function() {
            sidebar.classList.toggle('active');
            mobileOverlay.classList.toggle('active');
        });
    }

    if (mobileOverlay) {
        mobileOverlay.addEventListener('click', function() {
            sidebar.classList.remove('active');
            mobileOverlay.classList.remove('active');
        });
    }
});

async function initializeOrdersPage() {
    await loadOrders();
    setupEventListeners();
    await updateOrderStats();
}

function setupEventListeners() {
    // Create order button - GIỮ NGUYÊN
    const createOrderBtn = document.getElementById('createOrderBtn');
    const createFirstOrder = document.getElementById('createFirstOrder');

    if (createOrderBtn) {
        createOrderBtn.addEventListener('click', openCreateOrderModal);
    }

    if (createFirstOrder) {
        createFirstOrder.addEventListener('click', openCreateOrderModal);
    }

    // Search functionality - GIỮ NGUYÊN
    const searchInput = document.getElementById('searchOrders');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            filterOrders(e.target.value);
        });
    }

    // Filter functionality - GIỮ NGUYÊN
    const statusFilter = document.getElementById('orderStatusFilter');
    const dateFilter = document.getElementById('orderDateFilter');

    if (statusFilter) {
        statusFilter.addEventListener('change', filterOrdersByStatusAndDate);
    }

    if (dateFilter) {
        dateFilter.addEventListener('change', filterOrdersByStatusAndDate);
    }

    // Order detail modal events - GIỮ NGUYÊN
    setupOrderDetailModal();

    // Create order modal events - GIỮ NGUYÊN
    setupCreateOrderModal();
}

async function loadOrders() {
    try {
        const data = await utils.apiCall('/orders');
        const orders = data || [];

        const tableBody = document.getElementById('ordersTableBody');
        const emptyState = document.getElementById('emptyOrders');

        if (!tableBody) return;

        if (orders.length === 0) {
            tableBody.innerHTML = '';
            if (emptyState) emptyState.classList.remove('hidden');
            return;
        }

        if (emptyState) emptyState.classList.add('hidden');

        // GIỮ NGUYÊN CẤU TRÚC HTML - CHỈ THAY ĐỔI DATA
        tableBody.innerHTML = orders.map(order => `
            <tr>
                <td>${order.orderCode || `#${String(order._id).substring(0, 8)}`}</td>
                <td>
                    <div class="customer-info">
                        <div class="customer-name">${order.customerName || 'Khách hàng'}</div>
                        <div class="customer-meta">${order.customerPhone || ''}</div>
                    </div>
                </td>
                <td>${order.totalQuantity || 0}</td>
                <td>${utils.formatCurrency(order.totalAmount || 0)}</td>
                <td>${utils.formatDate(order.orderDate)}</td>
                <td>
                    <span class="order-status ${order.status}">
                        ${getOrderStatusText(order.status)}
                    </span>
                </td>
                <td>
                    <span class="payment-status ${order.paymentStatus || 'pending'}">
                        ${getPaymentStatusText(order.paymentStatus)}
                    </span>
                </td>
                <td class="text-center">
                    <div class="action-buttons">
                        <button class="btn-action view" onclick="viewOrderDetail('${order._id}')" title="Xem chi tiết">
                            👁️
                        </button>
                        <button class="btn-action edit" onclick="editOrder('${order._id}')" title="Sửa">
                            ✏️
                        </button>
                        <button class="btn-action ${order.status === 'cancelled' ? 'restore' : 'cancel'}"
                                onclick="${order.status === 'cancelled' ? `restoreOrder('${order._id}')` : `cancelOrder('${order._id}')`}"
                                title="${order.status === 'cancelled' ? 'Khôi phục' : 'Hủy đơn'}">
                            ${order.status === 'cancelled' ? '↶' : '🗑️'}
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        updateOrderCount(orders.length);

    } catch (error) {
        console.error('Lỗi tải danh sách đơn hàng:', error);
        showNotification('Lỗi tải danh sách đơn hàng');
    }
}

async function updateOrderStats() {
    try {
        const data = await utils.apiCall('/orders/stats');
        const stats = data || {
            total: 0,
            pending: 0,
            completed: 0,
            cancelled: 0
        };

        // CẬP NHẬT STATS - GIỮ NGUYÊN ID HTML
        document.getElementById('totalOrders').textContent = stats.total;
        document.getElementById('pendingOrders').textContent = stats.pending;
        document.getElementById('completedOrders').textContent = stats.completed;
        document.getElementById('cancelledOrders').textContent = stats.cancelled;

    } catch (error) {
        console.error('Lỗi tải thống kê đơn hàng:', error);
    }
}

function filterOrders(searchTerm) {
    // Tạm thời dùng client-side filtering
    const tableBody = document.getElementById('ordersTableBody');
    const rows = tableBody.getElementsByTagName('tr');

    for (let row of rows) {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm.toLowerCase()) ? '' : 'none';
    }
}

function filterOrdersByStatusAndDate() {
    const statusFilter = document.getElementById('orderStatusFilter').value;
    const dateFilter = document.getElementById('orderDateFilter').value;
    const tableBody = document.getElementById('ordersTableBody');
    const rows = tableBody.getElementsByTagName('tr');

    for (let row of rows) {
        const status = row.querySelector('.order-status').className;
        const date = row.cells[4].textContent;
        const statusMatch = !statusFilter || status.includes(statusFilter);
        const dateMatch = !dateFilter || date.includes(dateFilter);

        row.style.display = statusMatch && dateMatch ? '' : 'none';
    }
}

function setupOrderDetailModal() {
    const orderModal = document.getElementById('orderDetailModal');
    const closeOrderModal = document.getElementById('closeOrderModal');
    const closeOrderDetailBtn = document.getElementById('closeOrderDetailBtn');

    if (closeOrderModal) {
        closeOrderModal.addEventListener('click', closeOrderDetailModal);
    }

    if (closeOrderDetailBtn) {
        closeOrderDetailBtn.addEventListener('click', closeOrderDetailModal);
    }

    if (orderModal) {
        orderModal.addEventListener('click', function(e) {
            if (e.target === orderModal) {
                closeOrderDetailModal();
            }
        });
    }
}

async function viewOrderDetail(orderId) {
    try {
        const order = await utils.apiCall(`/orders/${orderId}`);

        if (order) {
            // Fill order details - GIỮ NGUYÊN ID HTML
            document.getElementById('orderIdTitle').textContent = order.orderCode || `#${String(order._id).substring(0, 8)}`;
            document.getElementById('detailOrderId').textContent = order.orderCode || `#${String(order._id).substring(0, 8)}`;
            document.getElementById('detailOrderDate').textContent = utils.formatDate(order.orderDate);
            document.getElementById('detailOrderStatus').textContent = getOrderStatusText(order.status);
            document.getElementById('detailOrderStatus').className = `status-badge ${order.status}`;
            document.getElementById('detailPaymentMethod').textContent = getPaymentMethodText(order.paymentMethod);

            // Fill customer details
            document.getElementById('detailCustomerName').textContent = order.customerName || 'Khách hàng';
            document.getElementById('detailCustomerPhone').textContent = order.customerPhone || 'Chưa có';
            document.getElementById('detailCustomerEmail').textContent = order.customerEmail || 'Chưa có';
            document.getElementById('detailCustomerAddress').textContent = order.customerAddress || 'Chưa có';

            // Fill order items
            await loadOrderItems(orderId);

            // Fill total amount
            document.getElementById('orderTotalAmount').textContent = utils.formatCurrency(order.totalAmount || 0);

            // Setup action buttons
            setupOrderActionButtons(order);

            // Show modal
            document.getElementById('orderDetailModal').classList.add('active');
        }
    } catch (error) {
        console.error('Lỗi tải chi tiết đơn hàng:', error);
        showNotification('Lỗi tải chi tiết đơn hàng');
    }
}

async function loadOrderItems(orderId) {
    try {
        const data = await utils.apiCall(`/orders/${orderId}/items`);
        const items = data || [];

        const itemsBody = document.getElementById('orderItemsBody');

        itemsBody.innerHTML = items.map(item => `
            <tr>
                <td>
                    <div class="product-info">
                        <div class="product-name">${item.productName}</div>
                        <div class="product-sku">${item.productCode || ''}</div>
                    </div>
                </td>
                <td>${utils.formatCurrency(item.unitPrice)}</td>
                <td>${item.quantity}</td>
                <td>${utils.formatCurrency(item.unitPrice * item.quantity)}</td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('Lỗi tải sản phẩm đơn hàng:', error);
        document.getElementById('orderItemsBody').innerHTML = `
            <tr><td colspan="4" class="text-center">Lỗi tải dữ liệu sản phẩm</td></tr>
        `;
    }
}

function setupOrderActionButtons(order) {
    const actionButtons = document.getElementById('orderActionButtons');
    let buttonsHTML = '';

    switch (order.status) {
        case 'pending':
            buttonsHTML = `
                <button class="btn btn-success" onclick="updateOrderStatus('${order._id}', 'confirmed')">Xác nhận</button>
                <button class="btn btn-warning" onclick="updateOrderStatus('${order._id}', 'cancelled')">Hủy đơn</button>
            `;
            break;
        case 'confirmed':
            buttonsHTML = `
                <button class="btn btn-info" onclick="updateOrderStatus('${order._id}', 'shipping')">Bắt đầu giao</button>
                <button class="btn btn-warning" onclick="updateOrderStatus('${order._id}', 'cancelled')">Hủy đơn</button>
            `;
            break;
        case 'shipping':
            buttonsHTML = `
                <button class="btn btn-success" onclick="updateOrderStatus('${order._id}', 'completed')">Hoàn thành</button>
            `;
            break;
        case 'cancelled':
            buttonsHTML = `
                <button class="btn btn-secondary" onclick="restoreOrder('${order._id}')">Khôi phục</button>
            `;
            break;
        default:
            buttonsHTML = '';
    }

    actionButtons.innerHTML = buttonsHTML;
}

async function updateOrderStatus(orderId, status) {
    try {
        const response = await utils.apiCall(`/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status })
        });

        if (response && response.success) {
            closeOrderDetailModal();
            await loadOrders();
            await updateOrderStats();
            showNotification(`Cập nhật trạng thái đơn hàng thành công`);
        } else {
            alert(response.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Lỗi cập nhật trạng thái:', error);
        alert('Lỗi kết nối đến server');
    }
}

async function cancelOrder(orderId) {
    if (!confirm('Bạn có chắc muốn hủy đơn hàng này?')) return;

    await updateOrderStatus(orderId, 'cancelled');
}

async function restoreOrder(orderId) {
    if (!confirm('Bạn có chắc muốn khôi phục đơn hàng này?')) return;

    await updateOrderStatus(orderId, 'pending');
}

function closeOrderDetailModal() {
    document.getElementById('orderDetailModal').classList.remove('active');
}

function setupCreateOrderModal() {
    const createModal = document.getElementById('createOrderModal');
    const closeCreateModal = document.getElementById('closeCreateOrderModal');
    const createForm = document.getElementById('createOrderForm');
    const addProductBtn = document.getElementById('addProductToOrder');

    if (closeCreateModal) {
        closeCreateModal.addEventListener('click', closeCreateOrderModal);
    }

    if (createModal) {
        createModal.addEventListener('click', function(e) {
            if (e.target === createModal) {
                closeCreateOrderModal();
            }
        });
    }

    if (createForm) {
        createForm.addEventListener('submit', handleCreateOrderSubmit);
    }

    if (addProductBtn) {
        addProductBtn.addEventListener('click', addProductToOrder);
    }
}

let selectedProducts = [];

async function openCreateOrderModal() {
    try {
        // Load customers and products
        const [customersData, productsData] = await Promise.all([
            utils.apiCall('/customers'),
            utils.apiCall('/products')
        ]);

        const customers = customersData || [];
        const products = productsData || [];

        const modal = document.getElementById('createOrderModal');
        const customerSelect = document.getElementById('orderCustomer');
        const productSelect = document.getElementById('productSelection');

        // Load customers - GIỮ NGUYÊN ID HTML
        if (customerSelect) {
            customerSelect.innerHTML = '<option value="">Chọn khách hàng</option>' +
                customers.map(customer => `
                    <option value="${customer._id}">
                        ${customer.name} - ${customer.phone}
                    </option>
                `).join('');
        }

        // Load products - GIỮ NGUYÊN ID HTML
        if (productSelect) {
            productSelect.innerHTML = '<option value="">Chọn sản phẩm</option>' +
                products.map(product => `
                    <option value="${product._id}" data-price="${product.price}" data-stock="${product.stock}">
                        ${product.name} - ${utils.formatCurrency(product.price)} (Còn: ${product.stock})
                    </option>
                `).join('');
        }

        // Reset form
        selectedProducts = [];
        updateOrderItemsList();
        updateOrderSummary();

        modal.classList.add('active');

    } catch (error) {
        console.error('Lỗi tải dữ liệu tạo đơn hàng:', error);
        showNotification('Lỗi tải dữ liệu');
    }
}

function closeCreateOrderModal() {
    document.getElementById('createOrderModal').classList.remove('active');
}

function addProductToOrder() {
    const productSelect = document.getElementById('productSelection');
    const selectedOption = productSelect.options[productSelect.selectedIndex];

    if (!selectedOption.value) {
        alert('Vui lòng chọn sản phẩm');
        return;
    }

    const productId = selectedOption.value;
    const productName = selectedOption.text.split(' - ')[0];
    const productPrice = parseFloat(selectedOption.dataset.price);
    const productStock = parseInt(selectedOption.dataset.stock);

    // Check if product already exists
    const existingProduct = selectedProducts.find(p => p.id === productId);
    if (existingProduct) {
        existingProduct.quantity += 1;
    } else {
        selectedProducts.push({
            id: productId,
            name: productName,
            price: productPrice,
            quantity: 1,
            stock: productStock
        });
    }

    updateOrderItemsList();
    updateOrderSummary();

    // Reset selection
    productSelect.selectedIndex = 0;
}

function updateOrderItemsList() {
    const itemsList = document.getElementById('orderItemsList');

    if (selectedProducts.length === 0) {
        itemsList.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">Chưa có sản phẩm nào</td>
            </tr>
        `;
        return;
    }

    itemsList.innerHTML = selectedProducts.map((product, index) => `
        <tr>
            <td>${product.name}</td>
            <td>${utils.formatCurrency(product.price)}</td>
            <td>
                <input type="number" value="${product.quantity}" min="1" max="${product.stock}"
                       onchange="updateProductQuantity(${index}, this.value)" class="quantity-input">
            </td>
            <td>${utils.formatCurrency(product.price * product.quantity)}</td>
            <td class="text-center">
                <button type="button" class="btn-action delete" onclick="removeProductFromOrder(${index})" title="Xóa">
                    🗑️
                </button>
            </td>
        </tr>
    `).join('');
}

function updateProductQuantity(index, quantity) {
    const newQuantity = parseInt(quantity);
    if (newQuantity > 0 && newQuantity <= selectedProducts[index].stock) {
        selectedProducts[index].quantity = newQuantity;
        updateOrderSummary();
    } else {
        alert(`Số lượng phải từ 1 đến ${selectedProducts[index].stock}`);
        // Reset to previous value
        const inputs = document.getElementsByClassName('quantity-input');
        inputs[index].value = selectedProducts[index].quantity;
    }
}

function removeProductFromOrder(index) {
    selectedProducts.splice(index, 1);
    updateOrderItemsList();
    updateOrderSummary();
}

function updateOrderSummary() {
    const subtotal = selectedProducts.reduce((sum, product) => sum + (product.price * product.quantity), 0);

    document.getElementById('orderSubtotal').textContent = utils.formatCurrency(subtotal);
    document.getElementById('orderTotal').textContent = utils.formatCurrency(subtotal);
}

async function handleCreateOrderSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);

    if (selectedProducts.length === 0) {
        alert('Vui lòng thêm ít nhất một sản phẩm');
        return;
    }

    const orderData = {
        customerId: formData.get('customerId'),
        paymentMethod: formData.get('paymentMethod'),
        items: selectedProducts.map(product => ({
            productId: product.id,
            quantity: product.quantity,
            unitPrice: product.price
        }))
    };

    try {
        const response = await utils.apiCall('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });

        if (response && response.success) {
            closeCreateOrderModal();
            await loadOrders();
            await updateOrderStats();
            showNotification('Tạo đơn hàng thành công');
        } else {
            alert(response.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Lỗi tạo đơn hàng:', error);
        alert('Lỗi kết nối đến server');
    }
}

function editOrder(orderId) {
    // Chuyển hướng đến trang chỉnh sửa đơn hàng
    window.location.href = `order-edit.html?id=${orderId}`;
}

function updateOrderCount(count) {
    document.getElementById('orderCount').textContent = `${count} đơn hàng`;
}

// Utility functions - GIỮ NGUYÊN
function getOrderStatusText(status) {
    const statusMap = {
        'pending': 'Chờ xử lý',
        'confirmed': 'Đã xác nhận',
        'shipping': 'Đang giao hàng',
        'completed': 'Hoàn thành',
        'cancelled': 'Đã hủy'
    };
    return statusMap[status] || status;
}

function getPaymentStatusText(status) {
    const statusMap = {
        'pending': 'Chờ thanh toán',
        'paid': 'Đã thanh toán',
        'failed': 'Thất bại'
    };
    return statusMap[status] || status;
}

function getPaymentMethodText(method) {
    const methodMap = {
        'cash': 'Tiền mặt',
        'banking': 'Chuyển khoản',
        'card': 'Thẻ'
    };
    return methodMap[method] || method;
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification.parentNode) {
            document.body.removeChild(notification);
        }
    }, 3000);
}

// Auto-refresh orders mỗi 3 phút
setInterval(async () => {
    await loadOrders();
    await updateOrderStats();
}, 180000); // 3 phút