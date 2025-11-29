// Products Management with MongoDB - Fixed Version
class ProductsManager {
    constructor() {
        this.products = [];
        this.currentProduct = null;
        this.isEditing = false;

        this.initializeEventListeners();
        this.loadProducts();
    }

    // Khởi tạo event listeners
    initializeEventListeners() {
        // Buttons
        document.getElementById('addProductBtn').addEventListener('click', () => this.openAddModal());
        document.getElementById('addFirstProduct').addEventListener('click', () => this.openAddModal());

        // Modal events
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('productForm').addEventListener('submit', (e) => this.handleSubmit(e));

        // Delete modal events
        document.getElementById('closeDeleteModal').addEventListener('click', () => this.closeDeleteModal());
        document.getElementById('cancelDelete').addEventListener('click', () => this.closeDeleteModal());
        document.getElementById('confirmDelete').addEventListener('click', () => this.confirmDelete());

        // Search and filters
        document.getElementById('searchProducts').addEventListener('input', (e) => this.handleSearch(e.target.value));
        document.getElementById('categoryFilter').addEventListener('change', (e) => this.applyFilters());
        document.getElementById('statusFilter').addEventListener('change', (e) => this.applyFilters());

        // Image preview
        document.getElementById('productImage').addEventListener('change', (e) => this.handleImagePreview(e));
    }

    // Load products from MongoDB
    async loadProducts() {
        try {
            this.showLoading();

            const response = await fetch('/api/products', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();

            if (result.success) {
                this.products = result.data || [];
                this.renderProducts();
                this.updateProductCount();
            } else {
                throw new Error(result.message || 'Failed to load products');
            }
        } catch (error) {
            console.error('Error loading products:', error);
            this.showNotification('Lỗi khi tải danh sách sản phẩm: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Render products table
    renderProducts(productsToRender = null) {
        const products = productsToRender || this.products;
        const tbody = document.getElementById('productsTableBody');
        const emptyState = document.getElementById('emptyProducts');

        if (products.length === 0) {
            tbody.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');

        tbody.innerHTML = products.map(product => `
            <tr>
                <td>${product.sku || product.productCode || 'N/A'}</td>
                <td>
                    <div class="product-info">
                        ${product.image ? `
                            <img src="${product.image}" alt="${product.name}" class="product-image">
                        ` : `
                            <div class="product-image-placeholder">💎</div>
                        `}
                        <div class="product-details">
                            <div class="product-name">${product.name}</div>
                            ${product.description ? `<div class="product-description">${product.description}</div>` : ''}
                        </div>
                    </div>
                </td>
                <td>
                    <span class="category-badge category-${product.category}">
                        ${this.getCategoryLabel(product.category)}
                    </span>
                </td>
                <td class="text-nowrap">${this.formatCurrency(product.price)}</td>
                <td class="text-nowrap">${this.formatCurrency(product.cost || 0)}</td>
                <td>
                    <div class="stock-info">
                        <span class="stock-quantity">${product.stock || product.stock_quantity}</span>
                        ${(product.stock || product.stock_quantity) <= (product.minStock || product.min_stock || 1) ?
                          '<span class="low-stock-indicator" title="Sắp hết hàng">⚠️</span>' : ''}
                    </div>
                </td>
                <td>
                    <span class="status-badge status-${this.getProductStatus(product)}">
                        ${this.getStatusLabel(this.getProductStatus(product))}
                    </span>
                </td>
                <td class="text-center">
                    <div class="action-buttons">
                        <button class="btn-icon btn-edit" onclick="productsManager.openEditModal('${product.id || product._id}')" title="Sửa">
                            ✏️
                        </button>
                        <button class="btn-icon btn-delete" onclick="productsManager.openDeleteModal('${product.id || product._id}')" title="Xóa">
                            🗑️
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Get category label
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

    // Get product status
    getProductStatus(product) {
        if (!product.is_active) return 'discontinued';
        if ((product.stock || product.stock_quantity) === 0) return 'out_of_stock';
        return 'available';
    }

    // Get status label
    getStatusLabel(status) {
        const statusLabels = {
            'available': 'Còn hàng',
            'out_of_stock': 'Hết hàng',
            'discontinued': 'Ngừng kinh doanh'
        };
        return statusLabels[status] || status;
    }

    // Format currency
    formatCurrency(amount) {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    }

    // Open add modal
    openAddModal() {
        this.isEditing = false;
        this.currentProduct = null;

        document.getElementById('modalTitle').textContent = 'Thêm sản phẩm mới';
        document.getElementById('submitBtnText').textContent = 'Thêm sản phẩm';
        document.getElementById('productForm').reset();
        document.getElementById('imagePreview').classList.add('hidden');
        document.getElementById('imagePreview').innerHTML = '';

        this.openModal();
    }

    // Open edit modal
    async openEditModal(productId) {
        try {
            this.showLoading();

            const response = await fetch(`/api/products/${productId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();

            if (result.success) {
                this.currentProduct = result.data;
                this.isEditing = true;

                this.populateEditForm();
                this.openModal();
            } else {
                throw new Error(result.message || 'Failed to load product details');
            }
        } catch (error) {
            console.error('Error loading product:', error);
            this.showNotification('Lỗi khi tải thông tin sản phẩm: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Populate edit form
    populateEditForm() {
        const product = this.currentProduct;

        document.getElementById('modalTitle').textContent = 'Sửa sản phẩm';
        document.getElementById('submitBtnText').textContent = 'Cập nhật sản phẩm';

        document.getElementById('productName').value = product.name || '';
        document.getElementById('productCategory').value = product.category || '';
        document.getElementById('productPrice').value = product.price || 0;
        document.getElementById('productCost').value = product.cost || 0;
        document.getElementById('productStock').value = product.stock || product.stock_quantity || 0;
        document.getElementById('productMinStock').value = product.minStock || product.min_stock || 1;
        document.getElementById('productDescription').value = product.description || '';

        // Show existing image if available
        if (product.image) {
            const preview = document.getElementById('imagePreview');
            preview.innerHTML = `
                <div class="existing-image">
                    <img src="${product.image}" alt="Current image">
                    <span>Ảnh hiện tại</span>
                </div>
            `;
            preview.classList.remove('hidden');
        }
    }

    // Handle form submission
    async handleSubmit(e) {
        e.preventDefault();

        const productData = {
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            price: parseFloat(document.getElementById('productPrice').value),
            cost: parseFloat(document.getElementById('productCost').value),
            stock: parseInt(document.getElementById('productStock').value),
            minStock: parseInt(document.getElementById('productMinStock').value),
            description: document.getElementById('productDescription').value
        };

        // Validate data
        if (!this.validateProductData(productData)) {
            return;
        }

        try {
            this.setFormLoading(true);

            let response;
            if (this.isEditing) {
                response = await fetch(`/api/products/${this.currentProduct.id || this.currentProduct._id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(productData)
                });
            } else {
                response = await fetch('/api/products', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(productData)
                });
            }

            const result = await response.json();

            if (result.success) {
                this.showNotification(
                    this.isEditing ? 'Cập nhật sản phẩm thành công!' : 'Thêm sản phẩm thành công!',
                    'success'
                );
                this.closeModal();
                this.loadProducts();
            } else {
                throw new Error(result.message || 'Failed to save product');
            }
        } catch (error) {
            console.error('Error saving product:', error);
            this.showNotification('Lỗi khi lưu sản phẩm: ' + error.message, 'error');
        } finally {
            this.setFormLoading(false);
        }
    }

    // Validate product data
    validateProductData(data) {
        if (!data.name.trim()) {
            this.showNotification('Vui lòng nhập tên sản phẩm', 'error');
            return false;
        }

        if (!data.category) {
            this.showNotification('Vui lòng chọn danh mục', 'error');
            return false;
        }

        if (data.price <= 0) {
            this.showNotification('Giá bán phải lớn hơn 0', 'error');
            return false;
        }

        if (data.cost < 0) {
            this.showNotification('Giá nhập không được âm', 'error');
            return false;
        }

        if (data.stock < 0) {
            this.showNotification('Số lượng tồn không được âm', 'error');
            return false;
        }

        if (data.minStock < 1) {
            this.showNotification('Tồn kho tối thiểu phải lớn hơn 0', 'error');
            return false;
        }

        return true;
    }

    // Open delete confirmation modal
    async openDeleteModal(productId) {
        try {
            const response = await fetch(`/api/products/${productId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();

            if (result.success) {
                this.currentProduct = result.data;
                document.getElementById('deleteProductName').textContent = this.currentProduct.name;
                this.openDeleteModalUI();
            } else {
                throw new Error(result.message || 'Failed to load product details');
            }
        } catch (error) {
            console.error('Error loading product for deletion:', error);
            this.showNotification('Lỗi khi tải thông tin sản phẩm: ' + error.message, 'error');
        }
    }

    // Open delete modal UI
    openDeleteModalUI() {
        document.getElementById('deleteModal').classList.add('active');
    }

    // Confirm delete
    async confirmDelete() {
        if (!this.currentProduct) return;

        try {
            this.showLoading();

            const response = await fetch(`/api/products/${this.currentProduct.id || this.currentProduct._id}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();

            if (result.success) {
                this.showNotification('Xóa sản phẩm thành công!', 'success');
                this.closeDeleteModal();
                this.loadProducts();
            } else {
                throw new Error(result.message || 'Failed to delete product');
            }
        } catch (error) {
            console.error('Error deleting product:', error);
            this.showNotification('Lỗi khi xóa sản phẩm: ' + error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Handle search
    handleSearch(searchTerm) {
        this.applyFilters();
    }

    // Apply filters
    applyFilters() {
        const searchTerm = document.getElementById('searchProducts').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;
        const statusFilter = document.getElementById('statusFilter').value;

        let filteredProducts = this.products.filter(product => {
            const matchesSearch = product.name.toLowerCase().includes(searchTerm) ||
                                (product.description && product.description.toLowerCase().includes(searchTerm)) ||
                                (product.sku && product.sku.toLowerCase().includes(searchTerm));

            const matchesCategory = !categoryFilter || product.category === categoryFilter;

            const productStatus = this.getProductStatus(product);
            const matchesStatus = !statusFilter || productStatus === statusFilter;

            return matchesSearch && matchesCategory && matchesStatus;
        });

        this.renderProducts(filteredProducts);
        this.updateProductCount(filteredProducts.length