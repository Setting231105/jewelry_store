// Customers Management với MongoDB - COMPLETE VERSION
class CustomersManager {
    constructor() {
        this.customers = [];
        this.currentCustomer = null;
        this.isEditing = false;
        this.currentPage = 1;
        this.perPage = 10;
        this.totalPages = 1;

        this.initializeEventListeners();
        this.loadCustomers();
    }

    // Khởi tạo event listeners
    initializeEventListeners() {
        // Buttons
        document.getElementById('addCustomerBtn')?.addEventListener('click', () => this.openAddModal());
        document.getElementById('addFirstCustomer')?.addEventListener('click', () => this.openAddModal());

        // Modal events
        document.getElementById('closeCustomerModal')?.addEventListener('click', () => this.closeModal());
        document.getElementById('cancelCustomerBtn')?.addEventListener('click', () => this.closeModal());
        document.getElementById('customerForm')?.addEventListener('submit', (e) => this.handleSubmit(e));

        // Delete modal events
        document.getElementById('closeDeleteModal')?.addEventListener('click', () => this.closeDeleteModal());
        document.getElementById('cancelDelete')?.addEventListener('click', () => this.closeDeleteModal());
        document.getElementById('confirmDelete')?.addEventListener('click', () => this.confirmDelete());

        // Detail modal events
        document.getElementById('closeDetailModal')?.addEventListener('click', () => this.closeDetailModal());
        document.getElementById('closeDetailBtn')?.addEventListener('click', () => this.closeDetailModal());

        // Search and filters
        document.getElementById('searchCustomers')?.addEventListener('input', (e) => this.handleSearch(e.target.value));

        // Pagination
        document.getElementById('prevPage')?.addEventListener('click', () => this.prevPage());
        document.getElementById('nextPage')?.addEventListener('click', () => this.nextPage());
        document.getElementById('firstPage')?.addEventListener('click', () => this.goToPage(1));
        document.getElementById('lastPage')?.addEventListener('click', () => this.goToPage(this.totalPages));

        // Mobile menu
        this.setupMobileMenu();
    }

    setupMobileMenu() {
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        const sidebar = document.getElementById('sidebar');
        const mobileOverlay = document.getElementById('mobileOverlay');

        if (mobileMenuBtn && sidebar) {
            mobileMenuBtn.addEventListener('click', () => {
                sidebar.classList.toggle('active');
                mobileOverlay?.classList.toggle('active');
            });
        }

        if (mobileOverlay) {
            mobileOverlay.addEventListener('click', () => {
                sidebar?.classList.remove('active');
                mobileOverlay.classList.remove('active');
            });
        }
    }

    // Load customers từ API
    async loadCustomers(page = 1, search = '') {
        try {
            this.showLoading();

            const params = new URLSearchParams({
                page: page,
                per_page: this.perPage,
                ...(search && { search: search })
            });

            const response = await fetch(`/api/customers?${params}`);
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to load customers');
            }

            this.customers = result.data || [];
            this.currentPage = result.pagination?.current_page || page;
            this.totalPages = result.pagination?.pages || 1;

            this.renderCustomers();
            this.updateCustomerCount();
            this.updatePagination();
            await this.updateCustomerStats();

        } catch (error) {
            console.error('Error loading customers:', error);
            this.showNotification('Lỗi khi tải danh sách khách hàng: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Render customers table
    renderCustomers() {
        const tbody = document.getElementById('customersTableBody');
        const emptyState = document.getElementById('emptyCustomers');

        if (!tbody) return;

        if (this.customers.length === 0) {
            tbody.innerHTML = '';
            emptyState?.classList.remove('hidden');
            return;
        }

        emptyState?.classList.add('hidden');

        tbody.innerHTML = this.customers.map(customer => `
            <tr>
                <td>${customer.customerCode || 'N/A'}</td>
                <td>
                    <div class="customer-info">
                        <div class="customer-name">${this.escapeHtml(customer.name)}</div>
                        <div class="customer-meta">${customer.email || 'Chưa có email'}</div>
                    </div>
                </td>
                <td>${this.escapeHtml(customer.phone)}</td>
                <td>${customer.email ? this.escapeHtml(customer.email) : '-'}</td>
                <td>${customer.totalOrders || 0}</td>
                <td>${this.formatCurrency(customer.totalSpent || 0)}</td>
                <td>
                    <span class="customer-tier customer-tier-${this.getCustomerTier(customer.totalSpent)}">
                        ${this.getCustomerTierText(customer.totalSpent)}
                    </span>
                </td>
                <td class="text-center">
                    <div class="action-buttons">
                        <button class="btn-action view" onclick="customersManager.viewCustomerDetail('${customer.id}')" title="Xem chi tiết">
                            👁️
                        </button>
                        <button class="btn-action edit" onclick="customersManager.openEditModal('${customer.id}')" title="Sửa">
                            ✏️
                        </button>
                        <button class="btn-action delete" onclick="customersManager.openDeleteModal('${customer.id}')" title="Xóa">
                            🗑️
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Update customer count
    updateCustomerCount() {
        const countElement = document.getElementById('customerCount');
        if (countElement) {
            countElement.textContent = `${this.customers.length} khách hàng`;
        }
    }

    // Update customer stats
    async updateCustomerStats() {
        try {
            const response = await fetch('/api/customers/stats');
            const result = await response.json();

            if (response.ok && result.success) {
                const stats = result.data;
                document.getElementById('totalCustomers').textContent = stats.total;
                document.getElementById('vipCustomers').textContent = stats.vip;
                document.getElementById('regularCustomers').textContent = stats.regular;
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    // Update pagination controls
    updatePagination() {
        const prevPage = document.getElementById('prevPage');
        const nextPage = document.getElementById('nextPage');
        const firstPage = document.getElementById('firstPage');
        const lastPage = document.getElementById('lastPage');
        const pageInfo = document.getElementById('pageInfo');

        if (prevPage) prevPage.disabled = this.currentPage <= 1;
        if (nextPage) nextPage.disabled = this.currentPage >= this.totalPages;
        if (firstPage) firstPage.disabled = this.currentPage <= 1;
        if (lastPage) lastPage.disabled = this.currentPage >= this.totalPages;
        if (pageInfo) {
            pageInfo.textContent = `Trang ${this.currentPage} / ${this.totalPages}`;
        }
    }

    // Pagination methods
    prevPage() {
        if (this.currentPage > 1) {
            this.goToPage(this.currentPage - 1);
        }
    }

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.goToPage(this.currentPage + 1);
        }
    }

    goToPage(page) {
        const searchTerm = document.getElementById('searchCustomers')?.value || '';
        this.loadCustomers(page, searchTerm);
    }

    // Search handling
    handleSearch(searchTerm) {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.loadCustomers(1, searchTerm);
        }, 500);
    }

    // Open add modal
    openAddModal() {
        this.isEditing = false;
        this.currentCustomer = null;

        document.getElementById('customerModalTitle').textContent = 'Thêm khách hàng mới';
        document.getElementById('submitCustomerBtnText').textContent = 'Thêm khách hàng';
        document.getElementById('customerForm').reset();
        document.getElementById('customerForm').dataset.editId = '';

        this.openModal();
    }

    // Open edit modal
    async openEditModal(customerId) {
        try {
            this.showLoading();

            const response = await fetch(`/api/customers/${customerId}`);
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to load customer');
            }

            this.currentCustomer = result.data;
            this.isEditing = true;

            this.populateEditForm();
            this.openModal();

        } catch (error) {
            console.error('Error loading customer:', error);
            this.showNotification('Lỗi khi tải thông tin khách hàng: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Populate edit form
    populateEditForm() {
        const customer = this.currentCustomer;

        document.getElementById('customerModalTitle').textContent = 'Sửa thông tin khách hàng';
        document.getElementById('submitCustomerBtnText').textContent = 'Cập nhật';

        document.getElementById('customerName').value = customer.name || '';
        document.getElementById('customerPhone').value = customer.phone || '';
        document.getElementById('customerEmail').value = customer.email || '';
        document.getElementById('customerBirthday').value = customer.birthday || '';
        document.getElementById('customerAddress').value = customer.address || '';
        document.getElementById('customerNote').value = customer.note || '';

        document.getElementById('customerForm').dataset.editId = customer.id;
    }

    // Handle form submission
    async handleSubmit(e) {
        e.preventDefault();

        const form = e.target;
        const formData = new FormData(form);
        const editId = form.dataset.editId;

        const customerData = {
            name: formData.get('name'),
            phone: formData.get('phone'),
            email: formData.get('email') || '',
            birthday: formData.get('birthday') || '',
            address: formData.get('address') || '',
            note: formData.get('note') || ''
        };

        // Validate data
        if (!this.validateCustomerData(customerData)) {
            return;
        }

        try {
            this.setFormLoading(true);

            let response;
            if (this.isEditing) {
                response = await fetch(`/api/customers/${editId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(customerData)
                });
            } else {
                response = await fetch('/api/customers', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(customerData)
                });
            }

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to save customer');
            }

            this.showNotification(
                this.isEditing ? 'Cập nhật khách hàng thành công!' : 'Thêm khách hàng thành công!',
                'success'
            );

            this.closeModal();
            await this.loadCustomers(this.currentPage);
            await this.updateCustomerStats();

        } catch (error) {
            console.error('Error saving customer:', error);
            this.showNotification('Lỗi khi lưu khách hàng: ' + error.message, 'error');
        } finally {
            this.setFormLoading(false);
        }
    }

    // Validate customer data
    validateCustomerData(data) {
        if (!data.name?.trim()) {
            this.showNotification('Vui lòng nhập họ tên khách hàng', 'error');
            return false;
        }

        if (!data.phone?.trim()) {
            this.showNotification('Vui lòng nhập số điện thoại', 'error');
            return false;
        }

        // Basic phone validation
        const phoneRegex = /^(0|\+84)(\d{9,10})$/;
        if (!phoneRegex.test(data.phone.replace(/\s/g, ''))) {
            this.showNotification('Số điện thoại không hợp lệ', 'error');
            return false;
        }

        // Email validation (if provided)
        if (data.email && !this.isValidEmail(data.email)) {
            this.showNotification('Email không hợp lệ', 'error');
            return false;
        }

        return true;
    }

    // View customer detail
    async viewCustomerDetail(customerId) {
        try {
            this.showLoading();

            const response = await fetch(`/api/customers/${customerId}`);
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to load customer details');
            }

            const customer = result.data;
            this.populateCustomerDetail(customer);
            await this.loadCustomerOrders(customerId);
            this.openDetailModal();

        } catch (error) {
            console.error('Error loading customer details:', error);
            this.showNotification('Lỗi khi tải thông tin chi tiết: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Populate customer detail
    populateCustomerDetail(customer) {
        document.getElementById('detailCustomerId').textContent = customer.customerCode || 'N/A';
        document.getElementById('detailCustomerName').textContent = this.escapeHtml(customer.name);
        document.getElementById('detailCustomerPhone').textContent = this.escapeHtml(customer.phone);
        document.getElementById('detailCustomerEmail').textContent = customer.email ? this.escapeHtml(customer.email) : 'Chưa có';
        document.getElementById('detailCustomerBirthday').textContent = customer.birthday ? this.formatDate(customer.birthday) : 'Chưa có';
        document.getElementById('detailCustomerAddress').textContent = customer.address ? this.escapeHtml(customer.address) : 'Chưa có';

        document.getElementById('detailTotalOrders').textContent = customer.totalOrders || 0;
        document.getElementById('detailTotalSpent').textContent = this.formatCurrency(customer.totalSpent || 0);
        document.getElementById('detailAvgOrder').textContent = customer.avgOrderValue ? this.formatCurrency(customer.avgOrderValue) : '0đ';
    }

    // Load customer orders
    async loadCustomerOrders(customerId) {
        try {
            const response = await fetch(`/api/customers/${customerId}/orders`);
            const result = await response.json();

            const ordersBody = document.getElementById('customerOrdersBody');
            if (!ordersBody) return;

            if (!response.ok || !result.success) {
                ordersBody.innerHTML = '<tr><td colspan="5" class="text-center">Lỗi tải dữ liệu đơn hàng</td></tr>';
                return;
            }

            const orders = result.data || [];

            if (orders.length === 0) {
                ordersBody.innerHTML = '<tr><td colspan="5" class="text-center">Không có đơn hàng nào</td></tr>';
                return;
            }

            ordersBody.innerHTML = orders.map(order => `
                <tr>
                    <td>${order.orderCode || 'N/A'}</td>
                    <td>${order.orderDate ? this.formatDate(order.orderDate) : 'N/A'}</td>
                    <td>${this.escapeHtml(order.productName)}</td>
                    <td>${this.formatCurrency(order.totalAmount)}</td>
                    <td>
                        <span class="order-status order-status-${order.status}">
                            ${this.getStatusText(order.status)}
                        </span>
                    </td>
                </tr>
            `).join('');

        } catch (error) {
            console.error('Error loading customer orders:', error);
            const ordersBody = document.getElementById('customerOrdersBody');
            if (ordersBody) {
                ordersBody.innerHTML = '<tr><td colspan="5" class="text-center">Lỗi tải dữ liệu đơn hàng</td></tr>';
            }
        }
    }

    // Open delete confirmation modal
    async openDeleteModal(customerId) {
        try {
            const response = await fetch(`/api/customers/${customerId}`);
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to load customer');
            }

            this.currentCustomer = result.data;
            document.getElementById('deleteProductName').textContent = this.currentCustomer.name;
            this.openDeleteModalUI();

        } catch (error) {
            console.error('Error loading customer for deletion:', error);
            this.showNotification('Lỗi khi tải thông tin khách hàng: ' + error.message, 'error');
        }
    }

    // Confirm delete
    async confirmDelete() {
        if (!this.currentCustomer) return;

        try {
            this.showLoading();

            const response = await fetch(`/api/customers/${this.currentCustomer.id}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Failed to delete customer');
            }

            this.showNotification('Xóa khách hàng thành công!', 'success');
            this.closeDeleteModal();
            await this.loadCustomers(this.currentPage);
            await this.updateCustomerStats();

        } catch (error) {
            console.error('Error deleting customer:', error);
            this.showNotification('Lỗi khi xóa khách hàng: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Utility methods
    getCustomerTier(totalSpent) {
        return totalSpent >= 30000000 ? 'vip' : 'regular';
    }

    getCustomerTierText(totalSpent) {
        return totalSpent >= 30000000 ? 'VIP' : 'Thường';
    }

    getStatusText(status) {
        const statusMap = {
            'completed': 'Hoàn thành',
            'pending': 'Đang xử lý',
            'cancelled': 'Đã hủy',
            'delivered': 'Đã giao',
            'processing': 'Đang xử lý',
            'paid': 'Đã thanh toán',
            'unpaid': 'Chưa thanh toán'
        };
        return statusMap[status] || status;
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount || 0);
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('vi-VN');
        } catch {
            return 'Invalid Date';
        }
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Modal methods
    openModal() {
        document.getElementById('customerModal').classList.add('active');
    }

    closeModal() {
        document.getElementById('customerModal').classList.remove('active');
        document.getElementById('customerForm').reset();
    }

    openDetailModal() {
        document.getElementById('customerDetailModal').classList.add('active');
    }

    closeDetailModal() {
        document.getElementById('customerDetailModal').classList.remove('active');
    }

    openDeleteModalUI() {
        document.getElementById('deleteModal').classList.add('active');
    }

    closeDeleteModal() {
        document.getElementById('deleteModal').classList.remove('active');
        this.currentCustomer = null;
    }

    // Loading methods
    showLoading() {
        document.body.style.cursor = 'wait';
        // Có thể thêm spinner ở đây
    }

    hideLoading() {
        document.body.style.cursor = 'default';
    }

    setFormLoading(loading) {
        const submitBtn = document.querySelector('#customerForm .btn-primary');
        const btnText = submitBtn?.querySelector('.btn-text');
        const loadingSpinner = submitBtn?.querySelector('.loading');

        if (loading) {
            btnText?.classList.add('hidden');
            loadingSpinner?.classList.remove('hidden');
            submitBtn.disabled = true;
        } else {
            btnText?.classList.remove('hidden');
            loadingSpinner?.classList.add('hidden');
            submitBtn.disabled = false;
        }
    }

    // Notification
    showNotification(message, type = 'info') {
        if (window.utils && window.utils.showNotification) {
            window.utils.showNotification(message, type);
        } else {
            // Fallback
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }
}

// Initialize customers manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.customersManager = new CustomersManager();
});