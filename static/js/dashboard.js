// Dashboard Management với MongoDB
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();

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

async function initializeDashboard() {
    await loadDashboardStats();
    await loadRecentOrders();
    await loadLowStockAlerts();
    await initRevenueChart();

    setupEventListeners();
}

function setupEventListeners() {
    // Global search - GIỮ NGUYÊN
    const globalSearch = document.getElementById('globalSearch');
    if (globalSearch) {
        globalSearch.addEventListener('input', function(e) {
            // Implement search functionality
            console.log('Searching for:', e.target.value);
        });
    }

    // Notification button - GIỮ NGUYÊN
    const notificationBtn = document.getElementById('notificationBtn');
    if (notificationBtn) {
        notificationBtn.addEventListener('click', function() {
            showNotifications();
        });
    }

    // Chart period filter - GIỮ NGUYÊN
    const chartPeriod = document.getElementById('chartPeriod');
    if (chartPeriod) {
        chartPeriod.addEventListener('change', function() {
            updateRevenueChart(this.value);
        });
    }
}

async function loadDashboardStats() {
    try {
        const data = await utils.apiCall('/dashboard/stats');
        const stats = data || {
            totalProducts: 0,
            todayOrders: 0,
            monthlyRevenue: 0,
            newCustomers: 0
        };

        // CẬP NHẬT STATS - GIỮ NGUYÊN ID HTML
        document.getElementById('totalProducts').textContent = stats.totalProducts;
        document.getElementById('todayOrders').textContent = stats.todayOrders;
        document.getElementById('monthlyRevenue').textContent = utils.formatCurrency(stats.monthlyRevenue);
        document.getElementById('newCustomers').textContent = stats.newCustomers;

    } catch (error) {
        console.error('Lỗi tải thống kê dashboard:', error);
        showNotification('Lỗi tải dữ liệu thống kê');
    }
}

async function loadRecentOrders() {
    try {
        const data = await utils.apiCall('/orders/recent?limit=5');
        const orders = data || [];

        const ordersList = document.getElementById('recentOrdersList');

        if (orders.length === 0) {
            ordersList.innerHTML = `
                <div class="empty-orders">
                    <span class="empty-icon">🛒</span>
                    <p>Chưa có đơn hàng nào</p>
                </div>
            `;
            return;
        }

        // GIỮ NGUYÊN CẤU TRÚC HTML
        ordersList.innerHTML = orders.map(order => `
            <div class="order-item">
                <div class="order-info">
                    <div class="order-customer">${order.customerName || 'Khách hàng'}</div>
                    <div class="order-product">${order.productName || 'Sản phẩm'}</div>
                </div>
                <div class="order-meta">
                    <div class="order-amount">${utils.formatCurrency(order.totalAmount)}</div>
                    <div class="order-status ${order.status}">${getStatusText(order.status)}</div>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Lỗi tải đơn hàng gần đây:', error);
        document.getElementById('recentOrdersList').innerHTML = `
            <div class="error-state">
                <p>Lỗi tải dữ liệu đơn hàng</p>
            </div>
        `;
    }
}

async function loadLowStockAlerts() {
    try {
        const data = await utils.apiCall('/inventory/alerts');
        const alerts = data || [];

        const alertsGrid = document.getElementById('alertsGrid');
        const alertCount = document.getElementById('alertCount');

        // CẬP NHẬT SỐ LƯỢNG CẢNH BÁO - GIỮ NGUYÊN ID HTML
        if (alertCount) {
            alertCount.textContent = `${alerts.length} cảnh báo`;
        }

        if (alerts.length === 0) {
            alertsGrid.innerHTML = `
                <div class="no-alerts">
                    <span class="no-alerts-icon">✅</span>
                    <p>Không có cảnh báo tồn kho</p>
                </div>
            `;
            return;
        }

        // GIỮ NGUYÊN CẤU TRÚC HTML
        alertsGrid.innerHTML = alerts.map(product => `
            <div class="alert-item">
                <div class="alert-product">
                    <span class="alert-product-name">${product.name}</span>
                    <span class="alert-product-category">${product.category}</span>
                </div>
                <div class="alert-stock">
                    <span class="stock-count">${product.stock}</span>
                    <span class="stock-label">tồn kho</span>
                </div>
                <div class="alert-actions">
                    <button class="btn-alert" onclick="restockProduct('${product._id}')">Nhập hàng</button>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Lỗi tải cảnh báo tồn kho:', error);
        document.getElementById('alertsGrid').innerHTML = `
            <div class="error-state">
                <p>Lỗi tải cảnh báo tồn kho</p>
            </div>
        `;
    }
}

async function initRevenueChart() {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;

    try {
        const data = await utils.apiCall('/dashboard/revenue?period=7days');
        const revenueData = data || {
            labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
            data: [0, 0, 0, 0, 0, 0, 0]
        };

        // KHỞI TẠO CHART - GIỮ NGUYÊN ID HTML
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: revenueData.labels,
                datasets: [{
                    label: 'Doanh thu (triệu VND)',
                    data: revenueData.data,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0,0,0,0.1)'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });

    } catch (error) {
        console.error('Lỗi tải biểu đồ doanh thu:', error);
        ctx.innerHTML = '<p class="error-text">Lỗi tải biểu đồ</p>';
    }
}

async function updateRevenueChart(period) {
    try {
        const data = await utils.apiCall(`/dashboard/revenue?period=${period}`);
        const revenueData = data || {
            labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
            data: [0, 0, 0, 0, 0, 0, 0]
        };

        // Cập nhật chart data
        console.log('Updating chart with period:', period, revenueData);
        // Trong thực tế, cần lấy reference đến chart instance và update data

    } catch (error) {
        console.error('Lỗi cập nhật biểu đồ:', error);
        showNotification('Lỗi cập nhật biểu đồ');
    }
}

function showNotifications() {
    // Hiển thị thông báo - GIỮ NGUYÊN CHỨC NĂNG
    alert('Bạn có 3 thông báo mới!\n• Đơn hàng #1002 đang chờ xử lý\n• Sản phẩm "Nhẫn kim cương" sắp hết hàng\n• Khách hàng mới đăng ký');
}

async function restockProduct(productId) {
    if (confirm('Bạn có muốn nhập thêm hàng cho sản phẩm này?')) {
        try {
            // Chuyển hướng đến trang inventory với productId
            window.location.href = `inventory.html?product=${productId}`;
        } catch (error) {
            console.error('Lỗi chuyển hướng:', error);
            window.location.href = 'inventory.html';
        }
    }
}

// Utility functions - GIỮ NGUYÊN
function getStatusText(status) {
    const statusMap = {
        'completed': 'Hoàn thành',
        'pending': 'Đang xử lý',
        'cancelled': 'Đã hủy',
        'processing': 'Đang xử lý',
        'delivered': 'Đã giao',
        'shipped': 'Đã giao hàng'
    };
    return statusMap[status] || status;
}

function showNotification(message) {
    // Simple notification - có thể thay bằng toast đẹp hơn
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

// Auto-refresh dashboard mỗi 5 phút
setInterval(async () => {
    await loadDashboardStats();
    await loadRecentOrders();
    await loadLowStockAlerts();
}, 300000); // 5 phút