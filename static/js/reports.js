// Reports Management with MongoDB
class ReportsManager {
    constructor() {
        this.reportData = {};
        this.charts = {};
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.dateRange = {
            startDate: null,
            endDate: null
        };

        this.initializeEventListeners();
        this.initializeDateRange();
        this.loadReports();
    }

    // Khởi tạo event listeners
    initializeEventListeners() {
        // Date range selection
        document.getElementById('reportPeriod').addEventListener('change', (e) => this.handlePeriodChange(e));
        document.getElementById('startDate').addEventListener('change', (e) => this.handleCustomDateChange());
        document.getElementById('endDate').addEventListener('change', (e) => this.handleCustomDateChange());

        // Export functionality
        document.getElementById('exportReportBtn').addEventListener('click', () => this.openExportModal());
        document.getElementById('confirmExport').addEventListener('click', () => this.exportReport());
        document.getElementById('cancelExport').addEventListener('click', () => this.closeExportModal());
        document.getElementById('closeExportModal').addEventListener('click', () => this.closeExportModal());

        // Print functionality
        document.getElementById('printReportBtn').addEventListener('click', () => this.printReport());

        // Pagination
        document.getElementById('prevPage').addEventListener('click', () => this.previousPage());
        document.getElementById('nextPage').addEventListener('click', () => this.nextPage());

        // Chart filters
        document.getElementById('revenueChartType').addEventListener('change', () => this.updateRevenueChart());

        // Navigation
        document.getElementById('viewAllProducts').addEventListener('click', () => this.viewAllProducts());
    }

    // Khởi tạo date range mặc định
    initializeDateRange() {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30); // 30 ngày mặc định

        this.dateRange = {
            startDate: startDate,
            endDate: endDate
        };
    }

    // Xử lý thay đổi khoảng thời gian
    handlePeriodChange(e) {
        const period = e.target.value;
        const endDate = new Date();
        let startDate = new Date();

        switch (period) {
            case '7days':
                startDate.setDate(startDate.getDate() - 7);
                break;
            case '30days':
                startDate.setDate(startDate.getDate() - 30);
                break;
            case '90days':
                startDate.setDate(startDate.getDate() - 90);
                break;
            case 'this_month':
                startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
                break;
            case 'last_month':
                startDate = new Date(endDate.getFullYear(), endDate.getMonth() - 1, 1);
                endDate.setDate(0); // Last day of previous month
                break;
            case 'this_quarter':
                const quarter = Math.floor(endDate.getMonth() / 3);
                startDate = new Date(endDate.getFullYear(), quarter * 3, 1);
                break;
            case 'custom':
                document.getElementById('customDates').classList.remove('hidden');
                return;
            default:
                startDate.setDate(startDate.getDate() - 30);
        }

        document.getElementById('customDates').classList.add('hidden');
        this.dateRange = { startDate, endDate };
        this.loadReports();
    }

    // Xử lý thay đổi ngày tùy chọn
    handleCustomDateChange() {
        const startDate = new Date(document.getElementById('startDate').value);
        const endDate = new Date(document.getElementById('endDate').value);

        if (startDate && endDate && startDate <= endDate) {
            this.dateRange = { startDate, endDate };
            this.loadReports();
        }
    }

    // Load tất cả báo cáo
    async loadReports() {
        try {
            this.showLoading();

            await Promise.all([
                this.loadSummaryMetrics(),
                this.loadRevenueData(),
                this.loadCategoryData(),
                this.loadTopProducts(),
                this.loadCustomerAnalytics(),
                this.loadDetailedOrders(),
                this.loadInventoryReport()
            ]);

        } catch (error) {
            console.error('Error loading reports:', error);
            this.showNotification('Lỗi khi tải báo cáo', 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Load metrics tổng quan
    async loadSummaryMetrics() {
        try {
            const params = this.buildDateParams();
            const response = await fetch(`/api/reports/summary?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.updateSummaryMetrics(result.data);
            } else {
                throw new Error('Failed to load summary metrics');
            }
        } catch (error) {
            console.error('Error loading summary metrics:', error);
            throw error;
        }
    }

    // Load dữ liệu doanh thu
    async loadRevenueData() {
        try {
            const params = this.buildDateParams();
            const chartType = document.getElementById('revenueChartType').value;

            const response = await fetch(`/api/reports/revenue?${params}&type=${chartType}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.renderRevenueChart(result.data);
            } else {
                throw new Error('Failed to load revenue data');
            }
        } catch (error) {
            console.error('Error loading revenue data:', error);
            throw error;
        }
    }

    // Load dữ liệu theo danh mục
    async loadCategoryData() {
        try {
            const params = this.buildDateParams();
            const response = await fetch(`/api/reports/categories?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.renderCategoryChart(result.data);
            } else {
                throw new Error('Failed to load category data');
            }
        } catch (error) {
            console.error('Error loading category data:', error);
            throw error;
        }
    }

    // Load sản phẩm bán chạy
    async loadTopProducts() {
        try {
            const params = this.buildDateParams();
            const response = await fetch(`/api/reports/top-products?${params}&limit=5`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.renderTopProducts(result.data);
            } else {
                throw new Error('Failed to load top products');
            }
        } catch (error) {
            console.error('Error loading top products:', error);
            throw error;
        }
    }

    // Load phân tích khách hàng
    async loadCustomerAnalytics() {
        try {
            const params = this.buildDateParams();
            const response = await fetch(`/api/reports/customer-analytics?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.updateCustomerAnalytics(result.data);
            } else {
                throw new Error('Failed to load customer analytics');
            }
        } catch (error) {
            console.error('Error loading customer analytics:', error);
            throw error;
        }
    }

    // Load đơn hàng chi tiết
    async loadDetailedOrders() {
        try {
            const params = this.buildDateParams();
            const skip = (this.currentPage - 1) * this.itemsPerPage;

            const response = await fetch(`/api/reports/orders?${params}&skip=${skip}&limit=${this.itemsPerPage}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.renderDetailedOrders(result.data);
                this.updatePagination(result.total, result.page, result.pages);
            } else {
                throw new Error('Failed to load detailed orders');
            }
        } catch (error) {
            console.error('Error loading detailed orders:', error);
            throw error;
        }
    }

    // Load báo cáo tồn kho
    async loadInventoryReport() {
        try {
            const response = await fetch('/api/reports/inventory', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.renderInventoryReport(result.data);
            } else {
                throw new Error('Failed to load inventory report');
            }
        } catch (error) {
            console.error('Error loading inventory report:', error);
            throw error;
        }
    }

    // Build query parameters từ date range
    buildDateParams() {
        const params = new URLSearchParams();
        params.append('startDate', this.dateRange.startDate.toISOString());
        params.append('endDate', this.dateRange.endDate.toISOString());
        return params.toString();
    }

    // Cập nhật metrics tổng quan
    updateSummaryMetrics(data) {
        document.getElementById('totalRevenue').textContent = this.formatCurrency(data.totalRevenue || 0);
        document.getElementById('totalOrders').textContent = this.formatNumber(data.totalOrders || 0);
        document.getElementById('totalProductsSold').textContent = this.formatNumber(data.totalProductsSold || 0);
        document.getElementById('newCustomers').textContent = this.formatNumber(data.newCustomers || 0);

        // Update trends
        this.updateTrend('revenueTrend', data.revenueTrend);
        this.updateTrend('ordersTrend', data.ordersTrend);
        this.updateTrend('productsTrend', data.productsTrend);
        this.updateTrend('customersTrend', data.customersTrend);
    }

    // Cập nhật trend indicator
    updateTrend(elementId, trend) {
        const element = document.getElementById(elementId);
        if (!element || trend === undefined) return;

        const trendIcon = element.querySelector('.trend-icon');
        const trendText = element.querySelector('.trend-text');

        if (trend > 0) {
            trendIcon.textContent = '↗';
            trendIcon.style.color = '#10b981';
            trendText.textContent = `+${trend}%`;
            trendText.style.color = '#10b981';
        } else if (trend < 0) {
            trendIcon.textContent = '↘';
            trendIcon.style.color = '#ef4444';
            trendText.textContent = `${trend}%`;
            trendText.style.color = '#ef4444';
        } else {
            trendIcon.textContent = '→';
            trendIcon.style.color = '#6b7280';
            trendText.textContent = '0%';
            trendText.style.color = '#6b7280';
        }
    }

    // Render biểu đồ doanh thu
    renderRevenueChart(data) {
        const ctx = document.getElementById('revenueChart').getContext('2d');

        // Destroy existing chart
        if (this.charts.revenue) {
            this.charts.revenue.destroy();
        }

        this.charts.revenue = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.labels || [],
                datasets: [{
                    label: 'Doanh thu',
                    data: data.values || [],
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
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
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `Doanh thu: ${this.formatCurrency(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => {
                                if (value >= 1000000) {
                                    return (value / 1000000).toFixed(1) + 'tr';
                                }
                                return (value / 1000).toFixed(0) + 'k';
                            }
                        }
                    }
                }
            }
        });
    }

    // Render biểu đồ danh mục
    renderCategoryChart(data) {
        const ctx = document.getElementById('categoryChart').getContext('2d');

        // Destroy existing chart
        if (this.charts.category) {
            this.charts.category.destroy();
        }

        const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'];

        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: data.labels || [],
                datasets: [{
                    data: data.values || [],
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                return `${context.label}: ${this.formatCurrency(context.parsed)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Render sản phẩm bán chạy
    renderTopProducts(products) {
        const container = document.getElementById('topProductsList');

        if (!products || products.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>Không có dữ liệu sản phẩm bán chạy</p>
                </div>
            `;
            return;
        }

        container.innerHTML = products.map((product, index) => `
            <div class="top-product-item">
                <div class="product-rank">${index + 1}</div>
                <div class="product-info">
                    <div class="product-name">${product.name}</div>
                    <div class="product-sales">Đã bán: ${this.formatNumber(product.quantitySold)}</div>
                </div>
                <div class="product-revenue">${this.formatCurrency(product.revenue)}</div>
            </div>
        `).join('');
    }

    // Cập nhật phân tích khách hàng
    updateCustomerAnalytics(data) {
        document.getElementById('avgOrderValue').textContent = this.formatCurrency(data.avgOrderValue || 0);
        document.getElementById('repeatCustomerRate').textContent = `${(data.repeatCustomerRate || 0).toFixed(1)}%`;
        document.getElementById('topCustomerSpent').textContent = this.formatCurrency(data.topCustomerSpent || 0);

        // Render customer chart
        this.renderCustomerChart(data);
    }

    // Render biểu đồ khách hàng
    renderCustomerChart(data) {
        const ctx = document.getElementById('customerChart').getContext('2d');

        if (this.charts.customer) {
            this.charts.customer.destroy();
        }

        this.charts.customer = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Mới', 'Quay lại', 'VIP'],
                datasets: [{
                    label: 'Số lượng',
                    data: [
                        data.newCustomers || 0,
                        data.repeatCustomers || 0,
                        data.vipCustomers || 0
                    ],
                    backgroundColor: ['#3b82f6', '#10b981', '#f59e0b']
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
                        beginAtZero: true
                    }
                }
            }
        });
    }

    // Render đơn hàng chi tiết
    renderDetailedOrders(orders) {
        const tbody = document.getElementById('detailedReportBody');

        if (!orders || orders.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center">Không có đơn hàng nào trong khoảng thời gian này</td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = orders.map(order => `
            <tr>
                <td>${order.orderCode || 'N/A'}</td>
                <td>${order.customerName || 'Khách vãng lai'}</td>
                <td>${this.formatDate(order.orderDate)}</td>
                <td>${this.formatNumber(order.totalQuantity)}</td>
                <td>${this.formatCurrency(order.totalAmount)}</td>
                <td>
                    <span class="status-badge status-${order.status}">
                        ${this.getOrderStatusLabel(order.status)}
                    </span>
                </td>
                <td>
                    <span class="payment-badge payment-${order.paymentStatus}">
                        ${this.getPaymentStatusLabel(order.paymentStatus)}
                    </span>
                </td>
                <td class="text-center">
                    <button class="btn-icon btn-view" onclick="reportsManager.viewOrderDetails('${order._id}')" title="Xem chi tiết">
                        👁️
                    </button>
                </td>
            </tr>
        `).join('');
    }

    // Render báo cáo tồn kho
    renderInventoryReport(data) {
        // Update inventory metrics
        document.getElementById('totalInventoryValue').textContent = this.formatCurrency(data.totalValue || 0);
        document.getElementById('lowStockItems').textContent = this.formatNumber(data.lowStockCount || 0);
        document.getElementById('outOfStockItems').textContent = this.formatNumber(data.outOfStockCount || 0);

        // Render inventory table
        const tbody = document.getElementById('inventoryReportBody');

        if (!data.products || data.products.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center">Không có dữ liệu tồn kho</td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.products.map(product => `
            <tr>
                <td>${product.productCode || 'N/A'}</td>
                <td>
                    <div class="product-info">
                        <div class="product-name">${product.name}</div>
                    </div>
                </td>
                <td>${this.getCategoryLabel(product.category)}</td>
                <td>${this.formatNumber(product.stock)}</td>
                <td>${this.formatNumber(product.minStock)}</td>
                <td>
                    <span class="status-badge status-${this.getInventoryStatus(product)}">
                        ${this.getInventoryStatusLabel(product)}
                    </span>
                </td>
                <td>${this.formatCurrency(product.inventoryValue)}</td>
                <td class="text-center">
                    ${this.getInventoryWarning(product)}
                </td>
            </tr>
        `).join('');
    }

    // Cập nhật phân trang
    updatePagination(total, page, pages) {
        const pageInfo = document.getElementById('pageInfo');
        const prevBtn = document.getElementById('prevPage');
        const nextBtn = document.getElementById('nextPage');

        pageInfo.textContent = `Trang ${page} của ${pages}`;
        prevBtn.disabled = page <= 1;
        nextBtn.disabled = page >= pages;
    }

    // Chuyển trang trước
    previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadDetailedOrders();
        }
    }

    // Chuyển trang sau
    nextPage() {
        this.currentPage++;
        this.loadDetailedOrders();
    }

    // Cập nhật biểu đồ doanh thu
    updateRevenueChart() {
        this.loadRevenueData();
    }

    // Mở modal export
    openExportModal() {
        document.getElementById('exportModal').classList.add('active');
    }

    // Đóng modal export
    closeExportModal() {
        document.getElementById('exportModal').classList.remove('active');
    }

    // Export báo cáo
    async exportReport() {
        try {
            this.setExportLoading(true);

            const format = document.querySelector('input[name="exportFormat"]:checked').value;
            const fileName = document.getElementById('exportFileName').value;
            const includeCharts = document.getElementById('includeCharts').checked;

            const params = this.buildDateParams();
            const response = await fetch(`/api/reports/export?${params}&format=${format}&includeCharts=${includeCharts}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${fileName}.${format}`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                this.showNotification('Xuất báo cáo thành công!', 'success');
                this.closeExportModal();
            } else {
                throw new Error('Failed to export report');
            }
        } catch (error) {
            console.error('Error exporting report:', error);
            this.showNotification('Lỗi khi xuất báo cáo', 'error');
        } finally {
            this.setExportLoading(false);
        }
    }

    // In báo cáo
    printReport() {
        window.print();
    }

    // Xem tất cả sản phẩm
    viewAllProducts() {
        window.location.href = 'products.html';
    }

    // Xem chi tiết đơn hàng
    viewOrderDetails(orderId) {
        window.location.href = `orders.html?orderId=${orderId}`;
    }

    // Utility functions
    formatCurrency(amount) {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    }

    formatNumber(number) {
        return new Intl.NumberFormat('vi-VN').format(number);
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('vi-VN');
    }

    getCategoryLabel(category) {
        const categories = {
            'nhẫn': 'Nhẫn',
            'day_chuyen': 'Dây chuyền',
            'bong_tai': 'Bông tai',
            'vong_tay': 'Vòng tay',
            'lac_tay': 'Lắc tay',
            'khac': 'Khác'
        };
        return categories[category] || category;
    }

    getOrderStatusLabel(status) {
        const statusLabels = {
            'pending': 'Chờ xử lý',
            'confirmed': 'Đã xác nhận',
            'shipped': 'Đang giao',
            'delivered': 'Đã giao',
            'cancelled': 'Đã hủy'
        };
        return statusLabels[status] || status;
    }

    getPaymentStatusLabel(status) {
        const statusLabels = {
            'pending': 'Chờ thanh toán',
            'paid': 'Đã thanh toán',
            'failed': 'Thất bại',
            'refunded': 'Hoàn tiền'
        };
        return statusLabels[status] || status;
    }

    getInventoryStatus(product) {
        if (product.stock === 0) return 'out_of_stock';
        if (product.stock <= product.minStock) return 'low_stock';
        return 'in_stock';
    }

    getInventoryStatusLabel(product) {
        const status = this.getInventoryStatus(product);
        const statusLabels = {
            'in_stock': 'Còn hàng',
            'low_stock': 'Sắp hết',
            'out_of_stock': 'Hết hàng'
        };
        return statusLabels[status];
    }

    getInventoryWarning(product) {
        const status = this.getInventoryStatus(product);
        if (status === 'out_of_stock') {
            return '❌ Hết hàng';
        } else if (status === 'low_stock') {
            return '⚠️ Sắp hết';
        }
        return '✅ OK';
    }

    setExportLoading(loading) {
        const btn = document.getElementById('confirmExport');
        const btnText = btn.querySelector('.btn-text');
        const loadingSpinner = btn.querySelector('.loading');

        if (loading) {
            btnText.classList.add('hidden');
            loadingSpinner.classList.remove('hidden');
            btn.disabled = true;
        } else {
            btnText.classList.remove('hidden');
            loadingSpinner.classList.add('hidden');
            btn.disabled = false;
        }
    }

    showLoading() {
        document.getElementById('reportLoading').classList.remove('hidden');
    }

    hideLoading() {
        document.getElementById('reportLoading').classList.add('hidden');
    }

    showNotification(message, type = 'info') {
        // Implement notification system
        alert(`${type.toUpperCase()}: ${message}`);
    }
}

// Initialize reports manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.reportsManager = new ReportsManager();
});