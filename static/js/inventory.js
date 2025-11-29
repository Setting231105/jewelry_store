// Inventory Management với MongoDB
document.addEventListener('DOMContentLoaded', function() {
    initializeInventoryPage();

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

async function initializeInventoryPage() {
    await loadInventory();
    setupEventListeners();
    await updateInventoryStats();
    await loadInventoryAlerts();
}

function setupEventListeners() {
    // Import stock button - GIỮ NGUYÊN
    const importStockBtn = document.getElementById('importStockBtn');
    const addFirstInventory = document.getElementById('addFirstInventory');

    if (importStockBtn) {
        importStockBtn.addEventListener('click', openImportModal);
    }

    if (addFirstInventory) {
        addFirstInventory.addEventListener('click', openImportModal);
    }

    // Search functionality - GIỮ NGUYÊN
    const searchInput = document.getElementById('searchInventory');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            filterInventory(e.target.value);
        });
    }

    // Filter functionality - GIỮ NGUYÊN
    const statusFilter = document.getElementById('inventoryStatusFilter');
    const categoryFilter = document.getElementById('inventoryCategoryFilter');

    if (statusFilter) {
        statusFilter.addEventListener('change', filterInventoryByStatusAndCategory);
    }

    if (categoryFilter) {
        categoryFilter.addEventListener('change', filterInventoryByStatusAndCategory);
    }

    // Import modal events - GIỮ NGUYÊN
    setupImportModal();

    // Adjust stock modal events - GIỮ NGUYÊN
    setupAdjustStockModal();
}

async function loadInventory() {
    try {
        const data = await utils.apiCall('/products');
        const products = data || [];

        const tableBody = document.getElementById('inventoryTableBody');
        const emptyState = document.getElementById('emptyInventory');

        if (!tableBody) return;

        if (products.length === 0) {
            tableBody.innerHTML = '';
            if (emptyState) emptyState.classList.remove('hidden');
            return;
        }

        if (emptyState) emptyState.classList.add('hidden');

        // GIỮ NGUYÊN CẤU TRÚC HTML - CHỈ THAY ĐỔI DATA
        tableBody.innerHTML = products.map(product => `
            <tr>
                <td>${product.productCode || `SP${String(product._id).substring(0, 8)}`}</td>
                <td>
                    <div class="product-info">
                        <div class="product-name">${product.name}</div>
                        <div class="product-meta">${utils.formatCurrency(product.price || 0)}</div>
                    </div>
                </td>
                <td>${product.category}</td>
                <td>
                    <span class="stock-quantity ${getStockStatusClass(product.stock, product.lowStock)}">
                        ${product.stock || 0}
                    </span>
                </td>
                <td>${product.lowStock || 0}</td>
                <td>
                    <span class="inventory-status ${getStockStatusClass(product.stock, product.lowStock)}">
                        ${getStockStatusText(product.stock, product.lowStock)}
                    </span>
                </td>
                <td>${utils.formatCurrency((product.stock || 0) * (product.price || 0))}</td>
                <td class="text-center">
                    <div class="action-buttons">
                        <button class="btn-action adjust" onclick="openAdjustStockModal('${product._id}')" title="Điều chỉnh kho">
                            📝
                        </button>
                        <button class="btn-action view" onclick="viewProductDetail('${product._id}')" title="Xem chi tiết">
                            👁️
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        await updateInventoryStats();
        updateInventoryCount(products.length);

    } catch (error) {
        console.error('Lỗi tải danh sách tồn kho:', error);
        showNotification('Lỗi tải danh sách tồn kho');
    }
}

async function updateInventoryStats() {
    try {
        const data = await utils.apiCall('/inventory/stats');
        const stats = data || {
            total: 0,
            available: 0,
            lowStock: 0,
            outOfStock: 0
        };

        // CẬP NHẬT STATS - GIỮ NGUYÊN ID HTML
        document.getElementById('totalInventoryItems').textContent = stats.total;
        document.getElementById('availableItems').textContent = stats.available;
        document.getElementById('lowStockItems').textContent = stats.lowStock;
        document.getElementById('outOfStockItems').textContent = stats.outOfStock;

    } catch (error) {
        console.error('Lỗi tải thống kê tồn kho:', error);
    }
}

async function loadInventoryAlerts() {
    try {
        const data = await utils.apiCall('/inventory/alerts');
        const lowStockProducts = data || [];

        const alertsContainer = document.getElementById('inventoryAlerts');
        const alertCount = document.getElementById('alertCount');

        // CẬP NHẬT SỐ LƯỢNG CẢNH BÁO - GIỮ NGUYÊN ID HTML
        if (alertCount) {
            alertCount.textContent = `${lowStockProducts.length} cảnh báo`;
        }

        if (alertsContainer) {
            if (lowStockProducts.length === 0) {
                alertsContainer.innerHTML = `
                    <div class="no-alerts">
                        <span class="no-alerts-icon">✅</span>
                        <p>Không có cảnh báo tồn kho</p>
                    </div>
                `;
            } else {
                // GIỮ NGUYÊN CẤU TRÚC HTML
                alertsContainer.innerHTML = lowStockProducts.map(product => `
                    <div class="alert-item ${getStockStatusClass(product.stock, product.lowStock)}">
                        <div class="alert-icon">
                            ${(product.stock || 0) === 0 ? '❌' : '⚠️'}
                        </div>
                        <div class="alert-content">
                            <div class="alert-title">${product.name}</div>
                            <div class="alert-message">
                                ${(product.stock || 0) === 0 ?
                                    'Đã hết hàng' :
                                    `Chỉ còn ${product.stock} sản phẩm (tối thiểu: ${product.lowStock})`
                                }
                            </div>
                        </div>
                        <div class="alert-actions">
                            <button class="btn-alert" onclick="openAdjustStockModal('${product._id}')">
                                ${(product.stock || 0) === 0 ? 'Nhập hàng' : 'Điều chỉnh'}
                            </button>
                        </div>
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Lỗi tải cảnh báo tồn kho:', error);
    }
}

function filterInventory(searchTerm) {
    // Tạm thời dùng client-side filtering
    const tableBody = document.getElementById('inventoryTableBody');
    const rows = tableBody.getElementsByTagName('tr');

    for (let row of rows) {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm.toLowerCase()) ? '' : 'none';
    }
}

function filterInventoryByStatusAndCategory() {
    const statusFilter = document.getElementById('inventoryStatusFilter').value;
    const categoryFilter = document.getElementById('inventoryCategoryFilter').value;
    const tableBody = document.getElementById('inventoryTableBody');
    const rows = tableBody.getElementsByTagName('tr');

    for (let row of rows) {
        const statusClass = row.querySelector('.inventory-status').className;
        const category = row.cells[2].textContent.toLowerCase();
        const statusMatch = !statusFilter || statusClass.includes(statusFilter);
        const categoryMatch = !categoryFilter || category.includes(categoryFilter.toLowerCase());

        row.style.display = statusMatch && categoryMatch ? '' : 'none';
    }
}

function setupImportModal() {
    const importModal = document.getElementById('importModal');
    const closeImportModal = document.getElementById('closeImportModal');
    const cancelImportBtn = document.getElementById('cancelImportBtn');
    const importForm = document.getElementById('importForm');

    if (closeImportModal) {
        closeImportModal.addEventListener('click', closeImportModalFunc);
    }

    if (cancelImportBtn) {
        cancelImportBtn.addEventListener('click', closeImportModalFunc);
    }

    if (importModal) {
        importModal.addEventListener('click', function(e) {
            if (e.target === importModal) {
                closeImportModalFunc();
            }
        });
    }

    if (importForm) {
        importForm.addEventListener('submit', handleImportSubmit);
    }
}

async function openImportModal() {
    try {
        const data = await utils.apiCall('/products');
        const products = data || [];

        const modal = document.getElementById('importModal');
        const productSelect = document.getElementById('importProduct');

        // Load products vào select - GIỮ NGUYÊN ID HTML
        if (productSelect) {
            productSelect.innerHTML = '<option value="">Chọn sản phẩm</option>' +
                products.map(product => `
                    <option value="${product._id}">
                        ${product.name} (Hiện có: ${product.stock || 0})
                    </option>
                `).join('');
        }

        modal.classList.add('active');

    } catch (error) {
        console.error('Lỗi tải danh sách sản phẩm:', error);
        showNotification('Lỗi tải danh sách sản phẩm');
    }
}

function closeImportModalFunc() {
    const modal = document.getElementById('importModal');
    modal.classList.remove('active');
}

async function handleImportSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);

    const importData = {
        productId: formData.get('productId'),
        quantity: parseInt(formData.get('quantity')),
        cost: parseInt(formData.get('cost')),
        note: formData.get('note') || ''
    };

    try {
        const response = await utils.apiCall('/inventory/import', {
            method: 'POST',
            body: JSON.stringify(importData)
        });

        if (response && response.success) {
            closeImportModalFunc();
            await loadInventory();
            await loadInventoryAlerts();
            showNotification(`Đã nhập ${importData.quantity} sản phẩm vào kho`);
        } else {
            alert(response.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Lỗi nhập kho:', error);
        alert('Lỗi kết nối đến server');
    }
}

function setupAdjustStockModal() {
    const adjustModal = document.getElementById('adjustStockModal');
    const closeAdjustModal = document.getElementById('closeAdjustModal');
    const cancelAdjustBtn = document.getElementById('cancelAdjustBtn');
    const adjustForm = document.getElementById('adjustStockForm');
    const adjustType = document.getElementById('adjustType');
    const adjustQuantity = document.getElementById('adjustQuantity');

    if (closeAdjustModal) {
        closeAdjustModal.addEventListener('click', closeAdjustModalFunc);
    }

    if (cancelAdjustBtn) {
        cancelAdjustBtn.addEventListener('click', closeAdjustModalFunc);
    }

    if (adjustModal) {
        adjustModal.addEventListener('click', function(e) {
            if (e.target === adjustModal) {
                closeAdjustModalFunc();
            }
        });
    }

    if (adjustForm) {
        adjustForm.addEventListener('submit', handleAdjustSubmit);
    }

    // Update quantity label based on adjust type - GIỮ NGUYÊN
    if (adjustType && adjustQuantity) {
        adjustType.addEventListener('change', function() {
            updateAdjustQuantityLabel(this.value);
        });
    }
}

async function openAdjustStockModal(productId) {
    try {
        const product = await utils.apiCall(`/products/${productId}`);

        if (product) {
            const modal = document.getElementById('adjustStockModal');
            const productInfo = document.getElementById('adjustProductInfo');

            // Set product info - GIỮ NGUYÊN ID HTML
            if (productInfo) {
                productInfo.innerHTML = `
                    <div class="product-detail">
                        <div class="product-name">${product.name}</div>
                        <div class="product-details">
                            <span>Mã: ${product.productCode || `SP${String(product._id).substring(0, 8)}`}</span>
                            <span>•</span>
                            <span>Danh mục: ${product.category}</span>
                            <span>•</span>
                            <span>Tồn kho: <strong>${product.stock || 0}</strong></span>
                        </div>
                    </div>
                `;
            }

            // Reset form
            const form = document.getElementById('adjustStockForm');
            form.reset();
            form.dataset.productId = productId;

            // Set default quantity label
            updateAdjustQuantityLabel('add');

            modal.classList.add('active');
        }
    } catch (error) {
        console.error('Lỗi tải thông tin sản phẩm:', error);
        showNotification('Lỗi tải thông tin sản phẩm');
    }
}

function closeAdjustModalFunc() {
    const modal = document.getElementById('adjustStockModal');
    modal.classList.remove('active');
}

function updateAdjustQuantityLabel(adjustType) {
    const quantityInput = document.getElementById('adjustQuantity');
    const labels = {
        'add': 'Số lượng thêm vào',
        'remove': 'Số lượng bớt đi',
        'set': 'Số lượng mới'
    };

    if (quantityInput) {
        quantityInput.placeholder = labels[adjustType] || 'Số lượng';
    }
}

async function handleAdjustSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);
    const productId = form.dataset.productId;

    const adjustData = {
        adjustType: formData.get('adjustType'),
        quantity: parseInt(formData.get('quantity')),
        reason: formData.get('reason'),
        note: formData.get('note') || ''
    };

    try {
        const response = await utils.apiCall(`/inventory/${productId}/adjust`, {
            method: 'POST',
            body: JSON.stringify(adjustData)
        });

        if (response && response.success) {
            closeAdjustModalFunc();
            await loadInventory();
            await loadInventoryAlerts();
            showNotification(`Đã điều chỉnh tồn kho thành công`);
        } else {
            alert(response.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Lỗi điều chỉnh tồn kho:', error);
        alert('Lỗi kết nối đến server');
    }
}

function viewProductDetail(productId) {
    // Chuyển hướng đến trang chi tiết sản phẩm
    window.location.href = `products.html?id=${productId}`;
}

function updateInventoryCount(count) {
    document.getElementById('inventoryCount').textContent = `${count} sản phẩm`;
}

// Utility functions - GIỮ NGUYÊN
function getStockStatusClass(stock, lowStock) {
    if (stock === 0) return 'out_of_stock';
    if (stock <= lowStock) return 'low_stock';
    return 'available';
}

function getStockStatusText(stock, lowStock) {
    if (stock === 0) return 'Hết hàng';
    if (stock <= lowStock) return 'Sắp hết hàng';
    return 'Còn hàng';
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

// Auto-refresh inventory mỗi 2 phút
setInterval(async () => {
    await loadInventory();
    await loadInventoryAlerts();
}, 120000); // 2 phút