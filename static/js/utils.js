// static/js/utils.js - FIXED VERSION
const utils = {
    // Format currency
    formatCurrency(amount) {
        if (!amount && amount !== 0) return '0₫';
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    },

    // Format date
    formatDate(dateString) {
        if (!dateString) return 'Chưa có';

        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return 'Invalid date';

            return date.toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
        } catch (error) {
            console.error('Date formatting error:', error);
            return 'Invalid date';
        }
    },

    // API call với đầy đủ tính năng
    async apiCall(endpoint, options = {}) {
        try {
            const config = {
                method: options.method || 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            };

            // Xử lý body data
            if (options.body && typeof options.body === 'object') {
                config.body = JSON.stringify(options.body);
            } else if (options.body) {
                config.body = options.body;
            }

            console.log('API Call:', endpoint, config);

            // Nếu là mock data (development)
            if (window.USE_MOCK_DATA) {
                return await this.mockApiCall(endpoint, config);
            }

            // Real API call
            const response = await fetch(`/api${endpoint}`, config);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();

            // Backend trả về {success, data, message}
            if (result.success === false) {
                throw new Error(result.message || 'Request failed');
            }

            return result.data || result;

        } catch (error) {
            console.error('API Call error:', error);
            this.showNotification(`Lỗi: ${error.message}`, 'error');
            throw error;
        }
    },

    // Mock API cho development
    async mockApiCall(endpoint, options = {}) {
        // Giả lập delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const mockData = {
            // Customers mock data
            '/customers': [
                {
                    _id: '1',
                    id: '1',
                    name: 'Nguyễn Văn A',
                    email: 'a.nguyen@email.com',
                    phone: '0912345678',
                    address: '123 Đường ABC, Quận 1, TP.HCM',
                    birthday: '1990-05-15',
                    note: 'Khách hàng thân thiết',
                    customerCode: 'KH001',
                    totalOrders: 5,
                    totalSpent: 125000000,
                    created_at: '2024-01-15T10:30:00Z'
                },
                {
                    _id: '2',
                    id: '2',
                    name: 'Trần Thị B',
                    email: 'b.tran@email.com',
                    phone: '0923456789',
                    address: '456 Đường XYZ, Quận 2, TP.HCM',
                    birthday: '1985-08-20',
                    note: '',
                    customerCode: 'KH002',
                    totalOrders: 3,
                    totalSpent: 75000000,
                    created_at: '2024-01-20T14:20:00Z'
                }
            ],
            '/customers/stats': {
                total: 2,
                vip: 1,
                regular: 1
            },
            '/customers/1': {
                _id: '1',
                id: '1',
                name: 'Nguyễn Văn A',
                email: 'a.nguyen@email.com',
                phone: '0912345678',
                address: '123 Đường ABC, Quận 1, TP.HCM',
                birthday: '1990-05-15',
                note: 'Khách hàng thân thiết',
                customerCode: 'KH001',
                totalOrders: 5,
                totalSpent: 125000000,
                created_at: '2024-01-15T10:30:00Z'
            },
            '/customers/1/orders': [
                {
                    _id: '1',
                    orderCode: 'DH001',
                    orderDate: '2024-01-20T10:30:00Z',
                    productName: 'Nhẫn kim cương 1ct',
                    totalAmount: 45000000,
                    status: 'completed'
                },
                {
                    _id: '2',
                    orderCode: 'DH002',
                    orderDate: '2024-01-25T14:20:00Z',
                    productName: 'Dây chuyền vàng 18K',
                    totalAmount: 28000000,
                    status: 'completed'
                }
            ],

            // Products mock data (để đồng bộ)
            '/products': [
                {
                    _id: '1',
                    id: '1',
                    name: 'Nhẫn kim cương 1ct',
                    price: 45000000,
                    cost: 35000000,
                    stock: 15,
                    stock_quantity: 15,
                    min_stock: 5,
                    minStock: 5,
                    category: 'nhẫn',
                    sku: 'NK001',
                    productCode: 'NK001',
                    description: 'Nhẫn kim cương tự nhiên 1 carat',
                    is_active: true,
                    image: '/static/images/ring1.jpg'
                }
            ],

            // Dashboard mock data
            '/dashboard/stats': {
                totalProducts: 245,
                todayOrders: 12,
                monthlyRevenue: 125400000,
                newCustomers: 8
            },
            '/orders/recent': [
                {
                    customerName: 'Nguyễn Văn A',
                    productName: 'Nhẫn kim cương 1ct',
                    totalAmount: 25000000,
                    status: 'completed'
                }
            ],
            '/inventory/alerts': [
                {
                    _id: '1',
                    name: 'Nhẫn bạc nữ',
                    category: 'Nhẫn',
                    stock: 2
                }
            ],
            '/dashboard/revenue': {
                labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
                data: [15, 25, 18, 32, 28, 45, 38]
            }
        };

        // Xử lý các method khác nhau
        switch (options.method) {
            case 'POST':
                const newData = JSON.parse(options.body);
                newData._id = Date.now().toString();
                newData.id = newData._id;
                newData.created_at = new Date().toISOString();

                this.showNotification('Thêm khách hàng thành công', 'success');
                return newData;

            case 'PUT':
                const updateData = JSON.parse(options.body);
                this.showNotification('Cập nhật khách hàng thành công', 'success');
                return { ...mockData[endpoint], ...updateData };

            case 'DELETE':
                this.showNotification('Xóa khách hàng thành công', 'success');
                return { success: true };

            default:
                const data = mockData[endpoint];
                if (!data) {
                    throw new Error(`Endpoint not found: ${endpoint}`);
                }
                return data;
        }
    },

    // Hiển thị thông báo (improved)
    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notif => {
            if (notif.parentElement) {
                notif.parentElement.removeChild(notif);
            }
        });

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;

        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };

        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">${icons[type] || icons.info}</span>
                <span class="notification-message">${message}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;

        // Add styles if not exists
        if (!document.querySelector('#notification-styles')) {
            const styles = document.createElement('style');
            styles.id = 'notification-styles';
            styles.textContent = `
                .notification {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: white;
                    border-left: 4px solid #007bff;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                    z-index: 10000;
                    max-width: 400px;
                    animation: slideInRight 0.3s ease;
                    font-family: system-ui, -apple-system, sans-serif;
                }
                .notification-success {
                    border-left-color: #28a745;
                    background: #f8fff9;
                }
                .notification-error {
                    border-left-color: #dc3545;
                    background: #fff5f5;
                }
                .notification-warning {
                    border-left-color: #ffc107;
                    background: #fffef0;
                }
                .notification-info {
                    border-left-color: #17a2b8;
                    background: #f0fdff;
                }
                .notification-content {
                    padding: 12px 16px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .notification-icon {
                    font-size: 16px;
                }
                .notification-message {
                    flex: 1;
                    font-size: 14px;
                    color: #333;
                }
                .notification-close {
                    background: none;
                    border: none;
                    font-size: 18px;
                    cursor: pointer;
                    color: #666;
                    padding: 0;
                    width: 24px;
                    height: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                }
                .notification-close:hover {
                    background: rgba(0,0,0,0.1);
                }
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
            `;
            document.head.appendChild(styles);
        }

        document.body.appendChild(notification);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    },

    // Utility để bật/tắt mock mode
    enableMockMode() {
        window.USE_MOCK_DATA = true;
        console.log('🔧 Mock mode enabled - Using mock data');
    },

    disableMockMode() {
        window.USE_MOCK_DATA = false;
        console.log('🔧 Mock mode disabled - Using real API');
    }
};

// Make it global
window.utils = utils;

// Auto-enable mock mode for development
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    utils.enableMockMode();
}