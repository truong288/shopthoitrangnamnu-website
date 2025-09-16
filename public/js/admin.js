// Admin Dashboard JavaScript

// Global variables
let currentAdmin = null;
let currentSection = 'dashboard';
let charts = {};

// API Base URL
const API_BASE = '/api';

// Initialize admin panel
document.addEventListener('DOMContentLoaded', function() {
    checkAdminAuth();
    setupEventListeners();
});

// Check admin authentication
async function checkAdminAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        showAdminLogin();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.user.role === 'admin' || data.user.role === 'super_admin') {
                currentAdmin = data.user;
                updateAdminUI();
                loadDashboard();
            } else {
                showAlert('Bạn không có quyền truy cập trang này', 'error');
                showAdminLogin();
            }
        } else {
            localStorage.removeItem('token');
            showAdminLogin();
        }
    } catch (error) {
        console.error('Error checking admin auth:', error);
        showAdminLogin();
    }
}

// Show admin login modal
function showAdminLogin() {
    document.getElementById('adminLoginModal').style.display = 'block';
}

// Setup event listeners
function setupEventListeners() {
    // Sidebar navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', handleNavigation);
    });
    
    // Sidebar toggle
    document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);
    
    // Admin logout
    document.getElementById('adminLogout').addEventListener('click', adminLogout);
    
    // Admin login form
    document.getElementById('adminLoginForm').addEventListener('submit', handleAdminLogin);
    
    // Modal close buttons
    document.querySelectorAll('.modal .close').forEach(closeBtn => {
        closeBtn.addEventListener('click', closeModal);
    });
    
    // Period filter
    document.getElementById('periodSelect').addEventListener('change', loadDashboard);
    
    // Product events
    document.getElementById('addProductBtn')?.addEventListener('click', showAddProduct);
    document.getElementById('productForm')?.addEventListener('submit', handleProductForm);
    document.getElementById('productSearch')?.addEventListener('input', debounce(loadProducts, 500));
    document.getElementById('productCategoryFilter')?.addEventListener('change', loadProducts);
    document.getElementById('productStatusFilter')?.addEventListener('change', loadProducts);
    document.getElementById('clearProductFilters')?.addEventListener('click', clearProductFilters);
    
    // Order events
    document.getElementById('orderSearch')?.addEventListener('input', debounce(loadOrders, 500));
    document.getElementById('orderStatusFilter')?.addEventListener('change', loadOrders);
    document.getElementById('clearOrderFilters')?.addEventListener('click', clearOrderFilters);
    
    // User events
    document.getElementById('userSearch')?.addEventListener('input', debounce(loadUsers, 500));
    document.getElementById('userStatusFilter')?.addEventListener('change', loadUsers);
    document.getElementById('clearUserFilters')?.addEventListener('click', clearUserFilters);
    
    // Admin events
    document.getElementById('addAdminBtn')?.addEventListener('click', showAddAdmin);
    document.getElementById('addAdminForm')?.addEventListener('submit', handleAddAdmin);
    
    // Settings events
    document.querySelectorAll('.settings-tab').forEach(tab => {
        tab.addEventListener('click', switchSettingsTab);
    });
    
    document.getElementById('generalSettingsForm')?.addEventListener('submit', handleGeneralSettings);
    document.getElementById('bankSettingsForm')?.addEventListener('submit', handleBankSettings);
    document.getElementById('bannerFiles')?.addEventListener('change', handleBannerUpload);
}

// Handle admin login
async function handleAdminLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('adminLoginEmail').value;
    const password = document.getElementById('adminLoginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            if (data.user.role === 'admin' || data.user.role === 'super_admin') {
                localStorage.setItem('token', data.token);
                currentAdmin = data.user;
                document.getElementById('adminLoginModal').style.display = 'none';
                updateAdminUI();
                loadDashboard();
                showAlert('Đăng nhập thành công!', 'success');
            } else {
                showAlert('Bạn không có quyền truy cập', 'error');
            }
        } else {
            showAlert(data.message || 'Đăng nhập thất bại', 'error');
        }
    } catch (error) {
        console.error('Admin login error:', error);
        showAlert('Có lỗi xảy ra khi đăng nhập', 'error');
    }
}

// Update admin UI
function updateAdminUI() {
    if (currentAdmin) {
        document.getElementById('adminName').textContent = currentAdmin.fullName;
        document.getElementById('adminEmail').textContent = currentAdmin.email;
    }
}

// Admin logout
function adminLogout() {
    localStorage.removeItem('token');
    currentAdmin = null;
    showAdminLogin();
    showAlert('Đã đăng xuất thành công', 'success');
}

// Handle navigation
function handleNavigation(e) {
    e.preventDefault();
    
    const section = e.target.closest('.nav-item').dataset.section;
    switchSection(section);
}

// Switch section
function switchSection(section) {
    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-section="${section}"]`).classList.add('active');
    
    // Update content
    document.querySelectorAll('.section').forEach(sec => {
        sec.classList.remove('active');
    });
    document.getElementById(`${section}-section`).classList.add('active');
    
    // Update page title
    const titles = {
        dashboard: 'Tổng quan',
        products: 'Quản lý sản phẩm',
        orders: 'Quản lý đơn hàng',
        users: 'Quản lý người dùng',
        admins: 'Quản lý tài khoản admin',
        settings: 'Cài đặt hệ thống'
    };
    
    document.getElementById('pageTitle').textContent = titles[section];
    currentSection = section;
    
    // Load section data
    switch(section) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'products':
            loadProducts();
            break;
        case 'orders':
            loadOrders();
            break;
        case 'users':
            loadUsers();
            break;
        case 'admins':
            loadAdmins();
            break;
        case 'settings':
            loadSettings();
            break;
    }
}

// Toggle sidebar
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.querySelector('.main-content');
    
    if (window.innerWidth <= 768) {
        sidebar.classList.toggle('collapsed');
    } else {
        sidebar.classList.toggle('collapsed');
        mainContent.classList.toggle('expanded');
    }
}

// Dashboard functions
async function loadDashboard() {
    const days = document.getElementById('periodSelect').value;
    
    try {
        const response = await fetch(`${API_BASE}/admin/dashboard?days=${days}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            updateDashboardStats(data.summary);
            updateDashboardCharts(data.charts);
        } else {
            showAlert('Không thể tải dữ liệu dashboard', 'error');
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showAlert('Có lỗi xảy ra khi tải dashboard', 'error');
    }
}

function updateDashboardStats(summary) {
    document.getElementById('totalRevenue').textContent = formatPrice(summary.revenue.current);
    document.getElementById('revenueChange').textContent = `${summary.revenue.growth >= 0 ? '+' : ''}${summary.revenue.growth}%`;
    document.getElementById('revenueChange').className = `stat-change ${summary.revenue.growth >= 0 ? 'positive' : 'negative'}`;
    
    document.getElementById('totalOrders').textContent = summary.orders.current;
    document.getElementById('ordersChange').textContent = `${summary.orders.growth >= 0 ? '+' : ''}${summary.orders.growth}%`;
    document.getElementById('ordersChange').className = `stat-change ${summary.orders.growth >= 0 ? 'positive' : 'negative'}`;
    
    document.getElementById('totalCustomers').textContent = summary.customers.current;
    document.getElementById('customersChange').textContent = `${summary.customers.growth >= 0 ? '+' : ''}${summary.customers.growth}%`;
    document.getElementById('customersChange').className = `stat-change ${summary.customers.growth >= 0 ? 'positive' : 'negative'}`;
    
    document.getElementById('totalProducts').textContent = summary.products;
    document.getElementById('totalShipping').textContent = formatPrice(summary.shippingFee);
}

function updateDashboardCharts(chartData) {
    // Revenue chart
    updateLineChart('revenueChart', 'Doanh thu', chartData.revenueByDay, '_id', 'revenue', '#667eea');
    
    // Orders chart
    updateLineChart('ordersChart', 'Đơn hàng', chartData.revenueByDay, '_id', 'orders', '#f5576c');
    
    // Top products
    updateTopProducts(chartData.topProducts);
    
    // Category chart
    updatePieChart('categoryChart', chartData.categoryDistribution, '_id', 'count');
    
    // Order status chart
    updateDoughnutChart('orderStatusChart', chartData.orderStatus, '_id', 'count');
}

function updateLineChart(canvasId, label, data, labelField, dataField, color) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    if (charts[canvasId]) {
        charts[canvasId].destroy();
    }
    
    charts[canvasId] = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map(item => formatDate(item[labelField])),
            datasets: [{
                label: label,
                data: data.map(item => item[dataField]),
                borderColor: color,
                backgroundColor: color + '20',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return dataField === 'revenue' ? formatPrice(value) : value;
                        }
                    }
                }
            }
        }
    });
}

function updatePieChart(canvasId, data, labelField, dataField) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    if (charts[canvasId]) {
        charts[canvasId].destroy();
    }
    
    charts[canvasId] = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: data.map(item => getCategoryName(item[labelField])),
            datasets: [{
                data: data.map(item => item[dataField]),
                backgroundColor: [
                    '#667eea',
                    '#f093fb',
                    '#4facfe',
                    '#43e97b',
                    '#fa709a'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function updateDoughnutChart(canvasId, data, labelField, dataField) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    if (charts[canvasId]) {
        charts[canvasId].destroy();
    }
    
    charts[canvasId] = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data.map(item => getStatusName(item[labelField])),
            datasets: [{
                data: data.map(item => item[dataField]),
                backgroundColor: [
                    '#ffc107',
                    '#007bff',
                    '#6c757d',
                    '#17a2b8',
                    '#28a745',
                    '#dc3545'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function updateTopProducts(products) {
    const container = document.getElementById('topProducts');
    
    container.innerHTML = products.map(product => `
        <div class="top-product-item">
            <div class="product-image">
                <img src="${product.images[0]}" alt="${product.name}">
            </div>
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-sold">Đã bán: ${product.sold}</div>
            </div>
        </div>
    `).join('');
}

// Product functions
async function loadProducts(page = 1) {
    const search = document.getElementById('productSearch')?.value || '';
    const category = document.getElementById('productCategoryFilter')?.value || '';
    const status = document.getElementById('productStatusFilter')?.value || '';
    
    const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search,
        category,
        status
    });
    
    try {
        const response = await fetch(`${API_BASE}/admin/products?${params}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            renderProductsTable(data.products);
            renderPagination('productsPagination', data.currentPage, data.totalPages, loadProducts);
        } else {
            showAlert('Không thể tải danh sách sản phẩm', 'error');
        }
    } catch (error) {
        console.error('Error loading products:', error);
        showAlert('Có lỗi xảy ra khi tải sản phẩm', 'error');
    }
}

function renderProductsTable(products) {
    const tbody = document.getElementById('productsTableBody');
    
    tbody.innerHTML = products.map(product => `
        <tr>
            <td>
                <img src="${product.images[0]}" alt="${product.name}">
            </td>
            <td>${product.name}</td>
            <td>${getCategoryName(product.category)}</td>
            <td>
                <div>${formatPrice(product.salePrice || product.originalPrice)}</div>
                ${product.salePrice ? `<small style="text-decoration: line-through; color: #999;">${formatPrice(product.originalPrice)}</small>` : ''}
            </td>
            <td>${product.stock}</td>
            <td>
                <span class="status-badge ${product.status}">
                    ${getStatusName(product.status)}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editProduct('${product._id}')">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteProduct('${product._id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function showAddProduct() {
    document.getElementById('productModalTitle').textContent = 'Thêm sản phẩm';
    document.getElementById('productForm').reset();
    document.getElementById('productForm').dataset.mode = 'add';
    showModal('productModal');
}

async function editProduct(productId) {
    try {
        const response = await fetch(`${API_BASE}/products/${productId}`);
        const data = await response.json();
        
        if (response.ok) {
            const product = data.product;
            
            document.getElementById('productModalTitle').textContent = 'Sửa sản phẩm';
            document.getElementById('productForm').dataset.mode = 'edit';
            document.getElementById('productForm').dataset.productId = productId;
            
            // Fill form
            document.getElementById('productName').value = product.name;
            document.getElementById('productCategory').value = product.category;
            document.getElementById('productSubCategory').value = product.subCategory;
            document.getElementById('productOriginalPrice').value = product.originalPrice;
            document.getElementById('productSalePrice').value = product.salePrice || '';
            document.getElementById('productStock').value = product.stock;
            document.getElementById('productDescription').value = product.description;
            document.getElementById('productSizes').value = product.sizes.join(', ');
            document.getElementById('productColors').value = product.colors.join(', ');
            document.getElementById('productTags').value = product.tags.join(', ');
            document.getElementById('productFeatured').checked = product.isFeatured;
            document.getElementById('productOnSale').checked = product.isOnSale;
            document.getElementById('productComingSoon').checked = product.isComingSoon;
            document.getElementById('productStatus').value = product.status;
            
            showModal('productModal');
        } else {
            showAlert('Không thể tải thông tin sản phẩm', 'error');
        }
    } catch (error) {
        console.error('Error loading product:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

async function handleProductForm(e) {
    e.preventDefault();
    
    const formData = new FormData();
    const mode = e.target.dataset.mode;
    const productId = e.target.dataset.productId;
    
    // Add form fields
    formData.append('name', document.getElementById('productName').value);
    formData.append('category', document.getElementById('productCategory').value);
    formData.append('subCategory', document.getElementById('productSubCategory').value);
    formData.append('originalPrice', document.getElementById('productOriginalPrice').value);
    formData.append('salePrice', document.getElementById('productSalePrice').value);
    formData.append('stock', document.getElementById('productStock').value);
    formData.append('description', document.getElementById('productDescription').value);
    formData.append('sizes', JSON.stringify(document.getElementById('productSizes').value.split(',').map(s => s.trim()).filter(s => s)));
    formData.append('colors', JSON.stringify(document.getElementById('productColors').value.split(',').map(s => s.trim()).filter(s => s)));
    formData.append('tags', JSON.stringify(document.getElementById('productTags').value.split(',').map(s => s.trim()).filter(s => s)));
    formData.append('isFeatured', document.getElementById('productFeatured').checked);
    formData.append('isOnSale', document.getElementById('productOnSale').checked);
    formData.append('isComingSoon', document.getElementById('productComingSoon').checked);
    formData.append('status', document.getElementById('productStatus').value);
    
    // Add images
    const imageFiles = document.getElementById('productImages').files;
    for (let i = 0; i < imageFiles.length; i++) {
        formData.append('images', imageFiles[i]);
    }
    
    try {
        const url = mode === 'add' ? `${API_BASE}/admin/products` : `${API_BASE}/admin/products/${productId}`;
        const method = mode === 'add' ? 'POST' : 'PUT';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert(data.message, 'success');
            closeModal();
            loadProducts();
        } else {
            showAlert(data.message || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        console.error('Error saving product:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

async function deleteProduct(productId) {
    if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/admin/products/${productId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert(data.message, 'success');
            loadProducts();
        } else {
            showAlert(data.message || 'Không thể xóa sản phẩm', 'error');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

function clearProductFilters() {
    document.getElementById('productSearch').value = '';
    document.getElementById('productCategoryFilter').value = '';
    document.getElementById('productStatusFilter').value = '';
    loadProducts();
}

// Order functions
async function loadOrders(page = 1) {
    const search = document.getElementById('orderSearch')?.value || '';
    const status = document.getElementById('orderStatusFilter')?.value || '';
    
    const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search,
        status
    });
    
    try {
        const response = await fetch(`${API_BASE}/admin/orders?${params}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            renderOrdersTable(data.orders);
            renderPagination('ordersPagination', data.currentPage, data.totalPages, loadOrders);
        } else {
            showAlert('Không thể tải danh sách đơn hàng', 'error');
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        showAlert('Có lỗi xảy ra khi tải đơn hàng', 'error');
    }
}

function renderOrdersTable(orders) {
    const tbody = document.getElementById('ordersTableBody');
    
    tbody.innerHTML = orders.map(order => `
        <tr>
            <td>${order.orderNumber}</td>
            <td>
                <div>${order.user.fullName}</div>
                <small>${order.user.email}</small>
            </td>
            <td>${formatPrice(order.total)}</td>
            <td>
                <span class="status-badge ${order.orderStatus}">
                    ${getStatusName(order.orderStatus)}
                </span>
            </td>
            <td>${formatDate(order.createdAt)}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewOrder('${order._id}')">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteOrder('${order._id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function viewOrder(orderId) {
    try {
        const response = await fetch(`${API_BASE}/orders/${orderId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            renderOrderDetail(data.order);
            showModal('orderModal');
        } else {
            showAlert('Không thể tải chi tiết đơn hàng', 'error');
        }
    } catch (error) {
        console.error('Error loading order detail:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

function renderOrderDetail(order) {
    const orderDetail = document.getElementById('orderDetail');
    
    orderDetail.innerHTML = `
        <div class="order-info">
            <div class="info-section">
                <h4>Thông tin đơn hàng</h4>
                <div class="info-item">
                    <span>Mã đơn hàng:</span>
                    <span>${order.orderNumber}</span>
                </div>
                <div class="info-item">
                    <span>Ngày đặt:</span>
                    <span>${formatDate(order.createdAt)}</span>
                </div>
                <div class="info-item">
                    <span>Trạng thái:</span>
                    <span class="status-badge ${order.orderStatus}">${getStatusName(order.orderStatus)}</span>
                </div>
                <div class="info-item">
                    <span>Phương thức thanh toán:</span>
                    <span>${order.paymentMethod === 'cod' ? 'COD' : 'Chuyển khoản'}</span>
                </div>
                <div class="info-item">
                    <span>Trạng thái thanh toán:</span>
                    <span class="status-badge ${order.paymentStatus}">${getStatusName(order.paymentStatus)}</span>
                </div>
            </div>
            
            <div class="info-section">
                <h4>Thông tin khách hàng</h4>
                <div class="info-item">
                    <span>Tên:</span>
                    <span>${order.user.fullName}</span>
                </div>
                <div class="info-item">
                    <span>Email:</span>
                    <span>${order.user.email}</span>
                </div>
                <div class="info-item">
                    <span>Số điện thoại:</span>
                    <span>${order.user.phone}</span>
                </div>
            </div>
            
            <div class="info-section">
                <h4>Địa chỉ giao hàng</h4>
                <div class="info-item">
                    <span>Người nhận:</span>
                    <span>${order.shippingAddress.fullName}</span>
                </div>
                <div class="info-item">
                    <span>Số điện thoại:</span>
                    <span>${order.shippingAddress.phone}</span>
                </div>
                <div class="info-item">
                    <span>Địa chỉ:</span>
                    <span>${order.shippingAddress.street}, ${order.shippingAddress.ward}, ${order.shippingAddress.district}, ${order.shippingAddress.province}</span>
                </div>
            </div>
        </div>
        
        <div class="order-items">
            <h4>Sản phẩm đặt hàng</h4>
            ${order.items.map(item => `
                <div class="order-item">
                    <div class="item-image">
                        <img src="${item.image}" alt="${item.name}">
                    </div>
                    <div class="item-info">
                        <div class="item-name">${item.name}</div>
                        <div class="item-details">
                            ${item.size ? `Size: ${item.size}` : ''} 
                            ${item.color ? `Màu: ${item.color}` : ''}
                        </div>
                        <div class="item-price">${formatPrice(item.price)} x ${item.quantity}</div>
                    </div>
                    <div class="item-total">
                        ${formatPrice(item.price * item.quantity)}
                    </div>
                </div>
            `).join('')}
        </div>
        
        <div class="order-summary">
            <div class="info-item">
                <span>Tạm tính:</span>
                <span>${formatPrice(order.subtotal)}</span>
            </div>
            <div class="info-item">
                <span>Phí vận chuyển:</span>
                <span>${formatPrice(order.shippingFee)}</span>
            </div>
            <div class="info-item" style="font-weight: bold; font-size: 16px;">
                <span>Tổng cộng:</span>
                <span>${formatPrice(order.total)}</span>
            </div>
        </div>
        
        <div class="status-update">
            <h4>Cập nhật trạng thái</h4>
            <form onsubmit="updateOrderStatus(event, '${order._id}')">
                <div class="form-group">
                    <label>Trạng thái:</label>
                    <select name="status" required>
                        <option value="pending" ${order.orderStatus === 'pending' ? 'selected' : ''}>Chờ xử lý</option>
                        <option value="confirmed" ${order.orderStatus === 'confirmed' ? 'selected' : ''}>Đã xác nhận</option>
                        <option value="processing" ${order.orderStatus === 'processing' ? 'selected' : ''}>Đang xử lý</option>
                        <option value="shipping" ${order.orderStatus === 'shipping' ? 'selected' : ''}>Đang giao</option>
                        <option value="delivered" ${order.orderStatus === 'delivered' ? 'selected' : ''}>Đã giao</option>
                        <option value="cancelled" ${order.orderStatus === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Mã vận đơn:</label>
                    <input type="text" name="trackingNumber" value="${order.trackingNumber || ''}">
                </div>
                <button type="submit" class="btn btn-primary">Cập nhật</button>
            </form>
        </div>
    `;
}

async function updateOrderStatus(e, orderId) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        status: formData.get('status'),
        trackingNumber: formData.get('trackingNumber')
    };
    
    try {
        const response = await fetch(`${API_BASE}/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Cập nhật trạng thái thành công', 'success');
            closeModal();
            loadOrders();
        } else {
            showAlert(result.message || 'Không thể cập nhật trạng thái', 'error');
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

function clearOrderFilters() {
    document.getElementById('orderSearch').value = '';
    document.getElementById('orderStatusFilter').value = '';
    loadOrders();
}

// User functions
async function loadUsers(page = 1) {
    const search = document.getElementById('userSearch')?.value || '';
    const status = document.getElementById('userStatusFilter')?.value || '';
    
    const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search,
        status
    });
    
    try {
        const response = await fetch(`${API_BASE}/admin/users?${params}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            renderUsersTable(data.users);
            renderPagination('usersPagination', data.currentPage, data.totalPages, loadUsers);
        } else {
            showAlert('Không thể tải danh sách người dùng', 'error');
        }
    } catch (error) {
        console.error('Error loading users:', error);
        showAlert('Có lỗi xảy ra khi tải người dùng', 'error');
    }
}

function renderUsersTable(users) {
    const tbody = document.getElementById('usersTableBody');
    
    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.fullName}</td>
            <td>${user.email}</td>
            <td>${user.phone}</td>
            <td>${formatDate(user.createdAt)}</td>
            <td>
                <span class="status-badge ${user.isActive ? 'active' : 'inactive'}">
                    ${user.isActive ? 'Hoạt động' : 'Không hoạt động'}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewUser('${user._id}')">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteUser('${user._id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function clearUserFilters() {
    document.getElementById('userSearch').value = '';
    document.getElementById('userStatusFilter').value = '';
    loadUsers();
}

// Admin functions
async function loadAdmins() {
    try {
        const response = await fetch(`${API_BASE}/admin/admins`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            renderAdminsTable(data.admins);
        } else {
            showAlert('Không thể tải danh sách admin', 'error');
        }
    } catch (error) {
        console.error('Error loading admins:', error);
        showAlert('Có lỗi xảy ra khi tải admin', 'error');
    }
}

function renderAdminsTable(admins) {
    const tbody = document.getElementById('adminsTableBody');
    
    tbody.innerHTML = admins.map(admin => `
        <tr>
            <td>${admin.fullName}</td>
            <td>${admin.email}</td>
            <td>
                <span class="status-badge ${admin.role === 'super_admin' ? 'confirmed' : 'processing'}">
                    ${admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                </span>
            </td>
            <td>${formatDate(admin.createdAt)}</td>
            <td>
                ${currentAdmin.role === 'super_admin' && admin._id !== currentAdmin._id ? `
                    <button class="btn btn-sm btn-primary" onclick="editAdmin('${admin._id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteAdmin('${admin._id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                ` : ''}
            </td>
        </tr>
    `).join('');
}

function showAddAdmin() {
    if (currentAdmin.role !== 'super_admin') {
        showAlert('Bạn không có quyền thêm admin', 'error');
        return;
    }
    
    document.getElementById('addAdminForm').reset();
    showModal('addAdminModal');
}

async function handleAddAdmin(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        fullName: formData.get('fullName'),
        email: formData.get('email'),
        password: formData.get('password'),
        role: formData.get('role')
    };
    
    try {
        const response = await fetch(`${API_BASE}/admin/admins`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Thêm admin thành công', 'success');
            closeModal();
            loadAdmins();
        } else {
            showAlert(result.message || 'Không thể thêm admin', 'error');
        }
    } catch (error) {
        console.error('Error adding admin:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

async function deleteAdmin(adminId) {
    if (!confirm('Bạn có chắc chắn muốn xóa admin này?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/admin/admins/${adminId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Xóa admin thành công', 'success');
            loadAdmins();
        } else {
            showAlert(data.message || 'Không thể xóa admin', 'error');
        }
    } catch (error) {
        console.error('Error deleting admin:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

// Settings functions
async function loadSettings() {
    try {
        const response = await fetch(`${API_BASE}/settings`);
        const settings = await response.json();
        
        // Load general settings
        if (settings.general) {
            document.getElementById('freeShippingThreshold').value = settings.general.freeShippingThreshold || '';
            if (settings.general.supportInfo) {
                document.getElementById('supportPhone').value = settings.general.supportInfo.phone || '';
                document.getElementById('supportEmail').value = settings.general.supportInfo.email || '';
                document.getElementById('supportAddress').value = settings.general.supportInfo.address || '';
                document.getElementById('workingHours').value = settings.general.supportInfo.workingHours || '';
            }
        }
        
        // Load bank settings
        if (settings.bank) {
            document.getElementById('bankName').value = settings.bank.bankName || '';
            document.getElementById('accountNumber').value = settings.bank.accountNumber || '';
            document.getElementById('accountName').value = settings.bank.accountName || '';
        }
        
        // Load shipping settings
        if (settings.shipping) {
            renderShippingTable(settings.shipping.provinces || []);
        }
        
        // Load banners
        if (settings.banners) {
            renderBannersGrid(settings.banners.banners || []);
        }
        
        // Load categories
        if (settings.categories) {
            renderCategoriesList(settings.categories.categories || []);
        }
        
    } catch (error) {
        console.error('Error loading settings:', error);
        showAlert('Có lỗi xảy ra khi tải cài đặt', 'error');
    }
}

function switchSettingsTab(e) {
    const tab = e.target.dataset.tab;
    
    // Update tabs
    document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'));
    e.target.classList.add('active');
    
    // Update content
    document.querySelectorAll('.settings-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tab}-settings`).classList.add('active');
}

async function handleGeneralSettings(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        freeShippingThreshold: formData.get('freeShippingThreshold'),
        supportInfo: {
            phone: formData.get('supportPhone'),
            email: formData.get('supportEmail'),
            address: formData.get('supportAddress'),
            workingHours: formData.get('workingHours')
        }
    };
    
    try {
        const response = await fetch(`${API_BASE}/settings/general`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Cập nhật cài đặt thành công', 'success');
        } else {
            showAlert(result.message || 'Không thể cập nhật cài đặt', 'error');
        }
    } catch (error) {
        console.error('Error updating general settings:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

async function handleBankSettings(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        bankName: formData.get('bankName'),
        accountNumber: formData.get('accountNumber'),
        accountName: formData.get('accountName')
    };
    
    try {
        const response = await fetch(`${API_BASE}/settings/bank`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Cập nhật thông tin ngân hàng thành công', 'success');
        } else {
            showAlert(result.message || 'Không thể cập nhật thông tin ngân hàng', 'error');
        }
    } catch (error) {
        console.error('Error updating bank settings:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

async function handleBannerUpload(e) {
    const files = e.target.files;
    if (files.length === 0) return;
    
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
        formData.append('banners', files[i]);
    }
    
    try {
        const response = await fetch(`${API_BASE}/settings/banner`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Upload banner thành công', 'success');
            loadSettings(); // Reload settings
        } else {
            showAlert(result.message || 'Không thể upload banner', 'error');
        }
    } catch (error) {
        console.error('Error uploading banner:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

function renderShippingTable(provinces) {
    const tbody = document.getElementById('shippingTableBody');
    
    tbody.innerHTML = provinces.map(province => `
        <tr>
            <td>${province.name}</td>
            <td>${formatPrice(province.fee)}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editShipping('${province.name}', ${province.fee})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteShipping('${province.name}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function renderBannersGrid(banners) {
    const grid = document.getElementById('bannersGrid');
    
    grid.innerHTML = banners.map((banner, index) => `
        <div class="banner-item">
            <img src="${banner.url}" alt="${banner.title}" class="banner-image">
            <div class="banner-info">
                <h4>${banner.title || 'Banner ' + (index + 1)}</h4>
                <div class="banner-actions">
                    <button class="btn btn-sm btn-primary" onclick="editBanner(${index})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteBanner(${index})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function renderCategoriesList(categories) {
    const list = document.getElementById('categoriesList');
    
    list.innerHTML = categories.map(category => `
        <div class="category-item">
            <img src="${category.image}" alt="${category.name}" class="category-image">
            <div class="category-name">${category.name}</div>
            <div class="category-subcategories">
                Danh mục con: ${category.subcategories.join(', ')}
            </div>
        </div>
    `).join('');
}

// Utility functions
function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(price);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('vi-VN');
}

function getCategoryName(category) {
    const names = {
        'quan-ao-nam': 'Quần áo nam',
        'quan-ao-nu': 'Quần áo nữ',
        'phu-kien': 'Phụ kiện'
    };
    return names[category] || category;
}

function getStatusName(status) {
    const names = {
        active: 'Hoạt động',
        inactive: 'Không hoạt động',
        out_of_stock: 'Hết hàng',
        pending: 'Chờ xử lý',
        confirmed: 'Đã xác nhận',
        processing: 'Đang xử lý',
        shipping: 'Đang giao',
        delivered: 'Đã giao',
        cancelled: 'Đã hủy',
        paid: 'Đã thanh toán'
    };
    return names[status] || status;
}

function renderPagination(containerId, currentPage, totalPages, loadFunction) {
    const container = document.getElementById(containerId);
    
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    paginationHTML += `
        <button onclick="${loadFunction.name}(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-chevron-left"></i>
        </button>
    `;
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            paginationHTML += `
                <button onclick="${loadFunction.name}(${i})" class="${i === currentPage ? 'active' : ''}">
                    ${i}
                </button>
            `;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            paginationHTML += '<span>...</span>';
        }
    }
    
    // Next button
    paginationHTML += `
        <button onclick="${loadFunction.name}(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>
            <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    container.innerHTML = paginationHTML;
}

function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '10001';
    alertDiv.style.maxWidth = '300px';
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
}

function showModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

function closeModal() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Export functions
function exportOrders() {
    window.open(`${API_BASE}/admin/orders/export`, '_blank');
}

function exportUsers() {
    window.open(`${API_BASE}/admin/users/export`, '_blank');
}