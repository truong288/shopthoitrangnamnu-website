// Global variables
let currentUser = null;
let cart = [];
let wishlist = [];
let products = [];
let currentPage = 1;
let totalPages = 1;
let currentFilters = {};
let vietnamAddress = [];

// API Base URL
const API_BASE = '/api';

// DOM Elements
const elements = {
    // Auth
    loginBtn: document.getElementById('loginBtn'),
    registerBtn: document.getElementById('registerBtn'),
    profileBtn: document.getElementById('profileBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    loginModal: document.getElementById('loginModal'),
    registerModal: document.getElementById('registerModal'),
    loginForm: document.getElementById('loginForm'),
    registerForm: document.getElementById('registerForm'),
    
    // Search & Navigation
    searchInput: document.getElementById('searchInput'),
    searchBtn: document.getElementById('searchBtn'),
    navLinks: document.querySelectorAll('.nav-link'),
    
    // Filters
    categoryFilter: document.getElementById('categoryFilter'),
    priceFilter: document.getElementById('priceFilter'),
    sortFilter: document.getElementById('sortFilter'),
    clearFilters: document.getElementById('clearFilters'),
    
    // Products
    productsGrid: document.getElementById('productsGrid'),
    pagination: document.getElementById('pagination'),
    viewBtns: document.querySelectorAll('.view-btn'),
    
    // Cart & Wishlist
    cartBtn: document.getElementById('cartBtn'),
    wishlistBtn: document.getElementById('wishlistBtn'),
    cartCount: document.getElementById('cartCount'),
    wishlistCount: document.getElementById('wishlistCount'),
    cartModal: document.getElementById('cartModal'),
    
    // Product Detail
    productModal: document.getElementById('productModal'),
    
    // Checkout
    checkoutModal: document.getElementById('checkoutModal'),
    checkoutForm: document.getElementById('checkoutForm'),
    
    // Banner
    bannerSlider: document.getElementById('bannerSlider')
};

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    try {
        // Load initial data
        await Promise.all([
            loadVietnameseAddress(),
            loadSettings(),
            checkAuthStatus(),
            loadProducts(),
            loadBanners()
        ]);
        
        // Setup event listeners
        setupEventListeners();
        
        // Update UI
        updateCartCount();
        updateWishlistCount();
        
        console.log('App initialized successfully');
    } catch (error) {
        console.error('Error initializing app:', error);
        showAlert('Có lỗi xảy ra khi tải trang', 'error');
    }
}

// Load Vietnamese address data
async function loadVietnameseAddress() {
    try {
        const response = await fetch('/data/vietnam-address.json');
        vietnamAddress = await response.json();
    } catch (error) {
        console.error('Error loading Vietnamese address:', error);
    }
}

// Load settings
async function loadSettings() {
    try {
        const response = await fetch(`${API_BASE}/settings`);
        const settings = await response.json();
        
        // Apply settings to UI
        if (settings.general) {
            updateSupportInfo(settings.general.supportInfo);
        }
        
        if (settings.categories) {
            updateCategoryMenu(settings.categories.categories);
        }
        
        return settings;
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Check authentication status
async function checkAuthStatus() {
    const token = localStorage.getItem('token');
    if (!token) {
        updateAuthUI(false);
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
            currentUser = data.user;
            cart = data.user.cart || [];
            wishlist = data.user.wishlist || [];
            updateAuthUI(true);
        } else {
            localStorage.removeItem('token');
            updateAuthUI(false);
        }
    } catch (error) {
        console.error('Error checking auth status:', error);
        updateAuthUI(false);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Auth events
    elements.loginBtn?.addEventListener('click', () => showModal('loginModal'));
    elements.registerBtn?.addEventListener('click', () => showModal('registerModal'));
    elements.logoutBtn?.addEventListener('click', logout);
    elements.loginForm?.addEventListener('submit', handleLogin);
    elements.registerForm?.addEventListener('submit', handleRegister);
    
    // Modal events
    document.querySelectorAll('.modal .close').forEach(closeBtn => {
        closeBtn.addEventListener('click', closeModals);
    });
    
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModals();
        });
    });
    
    // Switch between login and register
    document.getElementById('switchToRegister')?.addEventListener('click', (e) => {
        e.preventDefault();
        hideModal('loginModal');
        showModal('registerModal');
    });
    
    document.getElementById('switchToLogin')?.addEventListener('click', (e) => {
        e.preventDefault();
        hideModal('registerModal');
        showModal('loginModal');
    });
    
    // Search events
    elements.searchBtn?.addEventListener('click', handleSearch);
    elements.searchInput?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    // Navigation events
    elements.navLinks.forEach(link => {
        link.addEventListener('click', handleNavigation);
    });
    
    // Filter events
    elements.categoryFilter?.addEventListener('change', applyFilters);
    elements.priceFilter?.addEventListener('change', applyFilters);
    elements.sortFilter?.addEventListener('change', applyFilters);
    elements.clearFilters?.addEventListener('click', clearFilters);
    
    // View toggle events
    elements.viewBtns.forEach(btn => {
        btn.addEventListener('click', toggleView);
    });
    
    // Cart and wishlist events
    elements.cartBtn?.addEventListener('click', () => showCart());
    elements.wishlistBtn?.addEventListener('click', () => showWishlist());
    
    // Checkout events
    elements.checkoutForm?.addEventListener('submit', handleCheckout);
    
    // Address selection events
    document.getElementById('shippingProvince')?.addEventListener('change', loadDistricts);
    document.getElementById('shippingDistrict')?.addEventListener('change', loadWards);
    
    // Payment method events
    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
        radio.addEventListener('change', toggleBankInfo);
    });
}

// Authentication functions
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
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
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateAuthUI(true);
            hideModal('loginModal');
            showAlert('Đăng nhập thành công!', 'success');
            
            // Reload user data
            await checkAuthStatus();
        } else {
            showAlert(data.message || 'Đăng nhập thất bại', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert('Có lỗi xảy ra khi đăng nhập', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const fullName = document.getElementById('registerFullName').value;
    const email = document.getElementById('registerEmail').value;
    const phone = document.getElementById('registerPhone').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    
    if (password !== confirmPassword) {
        showAlert('Mật khẩu xác nhận không khớp', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ fullName, email, phone, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateAuthUI(true);
            hideModal('registerModal');
            showAlert('Đăng ký thành công!', 'success');
        } else {
            showAlert(data.message || 'Đăng ký thất bại', 'error');
        }
    } catch (error) {
        console.error('Register error:', error);
        showAlert('Có lỗi xảy ra khi đăng ký', 'error');
    }
}

function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    cart = [];
    wishlist = [];
    updateAuthUI(false);
    updateCartCount();
    updateWishlistCount();
    showAlert('Đã đăng xuất thành công', 'success');
}

function updateAuthUI(isLoggedIn) {
    if (isLoggedIn && currentUser) {
        elements.loginBtn.style.display = 'none';
        elements.registerBtn.style.display = 'none';
        elements.profileBtn.style.display = 'inline-block';
        elements.logoutBtn.style.display = 'inline-block';
        elements.profileBtn.textContent = currentUser.fullName;
    } else {
        elements.loginBtn.style.display = 'inline-block';
        elements.registerBtn.style.display = 'inline-block';
        elements.profileBtn.style.display = 'none';
        elements.logoutBtn.style.display = 'none';
    }
}

// Product functions
async function loadProducts(page = 1, filters = {}) {
    try {
        showLoading(elements.productsGrid);
        
        const params = new URLSearchParams({
            page: page.toString(),
            limit: '12',
            ...filters
        });
        
        const response = await fetch(`${API_BASE}/products?${params}`);
        const data = await response.json();
        
        if (response.ok) {
            products = data.products;
            currentPage = data.currentPage;
            totalPages = data.totalPages;
            
            renderProducts(products);
            renderPagination();
        } else {
            showAlert('Không thể tải sản phẩm', 'error');
        }
    } catch (error) {
        console.error('Error loading products:', error);
        showAlert('Có lỗi xảy ra khi tải sản phẩm', 'error');
    }
}

function renderProducts(products) {
    if (!elements.productsGrid) return;
    
    if (products.length === 0) {
        elements.productsGrid.innerHTML = `
            <div class="no-products">
                <h3>Không tìm thấy sản phẩm nào</h3>
                <p>Hãy thử thay đổi bộ lọc hoặc tìm kiếm khác</p>
            </div>
        `;
        return;
    }
    
    elements.productsGrid.innerHTML = products.map(product => `
        <div class="product-card ${product.stock === 0 ? 'out-of-stock' : ''}" onclick="showProductDetail('${product._id}')">
            <div class="product-image">
                <img src="${product.images[0]}" alt="${product.name}" loading="lazy">
                ${product.isOnSale ? '<span class="product-badge sale">Sale</span>' : ''}
                ${product.isFeatured ? '<span class="product-badge featured">Nổi bật</span>' : ''}
                ${product.stock === 0 ? '<span class="product-badge">Hết hàng</span>' : ''}
                
                <div class="product-actions">
                    <button class="action-btn" onclick="event.stopPropagation(); toggleWishlist('${product._id}')" title="Thêm vào yêu thích">
                        <i class="fas fa-heart ${wishlist.some(item => item._id === product._id) ? 'text-red' : ''}"></i>
                    </button>
                    <button class="action-btn" onclick="event.stopPropagation(); shareProduct('${product._id}')" title="Chia sẻ">
                        <i class="fas fa-share-alt"></i>
                    </button>
                </div>
            </div>
            
            <div class="product-info">
                <h3 class="product-title">${product.name}</h3>
                
                <div class="product-rating">
                    <div class="stars">
                        ${renderStars(product.averageRating)}
                    </div>
                    <span class="rating-count">(${product.totalRatings})</span>
                </div>
                
                <div class="product-price">
                    <span class="current-price">${formatPrice(product.salePrice || product.originalPrice)}</span>
                    ${product.salePrice ? `<span class="original-price">${formatPrice(product.originalPrice)}</span>` : ''}
                    ${product.salePrice ? `<span class="discount-percentage">-${Math.round(((product.originalPrice - product.salePrice) / product.originalPrice) * 100)}%</span>` : ''}
                </div>
                
                <button class="add-to-cart" onclick="event.stopPropagation(); quickAddToCart('${product._id}')" ${product.stock === 0 ? 'disabled' : ''}>
                    ${product.stock === 0 ? 'Hết hàng' : 'Thêm vào giỏ'}
                </button>
            </div>
        </div>
    `).join('');
}

function renderStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    return `
        ${'<i class="fas fa-star"></i>'.repeat(fullStars)}
        ${hasHalfStar ? '<i class="fas fa-star-half-alt"></i>' : ''}
        ${'<i class="far fa-star"></i>'.repeat(emptyStars)}
    `;
}

function renderPagination() {
    if (!elements.pagination || totalPages <= 1) {
        elements.pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    paginationHTML += `
        <button onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-chevron-left"></i> Trước
        </button>
    `;
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            paginationHTML += `
                <button onclick="changePage(${i})" class="${i === currentPage ? 'active' : ''}">
                    ${i}
                </button>
            `;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            paginationHTML += '<span>...</span>';
        }
    }
    
    // Next button
    paginationHTML += `
        <button onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>
            Sau <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    elements.pagination.innerHTML = paginationHTML;
}

function changePage(page) {
    if (page >= 1 && page <= totalPages && page !== currentPage) {
        loadProducts(page, currentFilters);
    }
}

// Product detail functions
async function showProductDetail(productId) {
    try {
        const response = await fetch(`${API_BASE}/products/${productId}`);
        const data = await response.json();
        
        if (response.ok) {
            renderProductDetail(data.product);
            showModal('productModal');
        } else {
            showAlert('Không thể tải thông tin sản phẩm', 'error');
        }
    } catch (error) {
        console.error('Error loading product detail:', error);
        showAlert('Có lỗi xảy ra khi tải sản phẩm', 'error');
    }
}

function renderProductDetail(product) {
    const productDetail = document.getElementById('productDetail');
    
    productDetail.innerHTML = `
        <div class="product-detail">
            <div class="product-gallery">
                <div class="main-image">
                    <img src="${product.images[0]}" alt="${product.name}" id="mainProductImage">
                </div>
                <div class="thumbnail-images">
                    ${product.images.map((image, index) => `
                        <div class="thumbnail ${index === 0 ? 'active' : ''}" onclick="changeMainImage('${image}', this)">
                            <img src="${image}" alt="${product.name}">
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div class="product-detail-info">
                <h2>${product.name}</h2>
                
                <div class="product-detail-rating">
                    <div class="stars">
                        ${renderStars(product.averageRating)}
                    </div>
                    <span>(${product.totalRatings} đánh giá)</span>
                    <span class="views">${product.views} lượt xem</span>
                </div>
                
                <div class="product-detail-price">
                    <span class="current-price">${formatPrice(product.salePrice || product.originalPrice)}</span>
                    ${product.salePrice ? `<span class="original-price">${formatPrice(product.originalPrice)}</span>` : ''}
                    ${product.salePrice ? `<span class="discount-percentage">-${Math.round(((product.originalPrice - product.salePrice) / product.originalPrice) * 100)}%</span>` : ''}
                </div>
                
                <div class="stock-info">
                    <span class="stock-count">Còn lại: ${product.stock} sản phẩm</span>
                    <span class="sold-count">Đã bán: ${product.sold}</span>
                </div>
                
                <div class="product-options">
                    ${product.sizes && product.sizes.length > 0 ? `
                        <div class="option-group">
                            <label>Kích thước:</label>
                            <div class="option-buttons">
                                ${product.sizes.map(size => `
                                    <button class="option-btn" data-type="size" data-value="${size}">${size}</button>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    
                    ${product.colors && product.colors.length > 0 ? `
                        <div class="option-group">
                            <label>Màu sắc:</label>
                            <div class="option-buttons">
                                ${product.colors.map(color => `
                                    <button class="option-btn" data-type="color" data-value="${color}">${color}</button>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
                
                <div class="product-actions">
                    <div class="quantity-selector">
                        <button onclick="changeQuantity(-1)">-</button>
                        <input type="number" id="productQuantity" value="1" min="1" max="${product.stock}">
                        <button onclick="changeQuantity(1)">+</button>
                    </div>
                    
                    <button class="btn btn-primary" onclick="addToCartFromDetail('${product._id}')" ${product.stock === 0 ? 'disabled' : ''}>
                        ${product.stock === 0 ? 'Hết hàng' : 'Thêm vào giỏ'}
                    </button>
                    
                    <button class="btn btn-secondary" onclick="toggleWishlist('${product._id}')">
                        <i class="fas fa-heart"></i> Yêu thích
                    </button>
                </div>
                
                <div class="share-buttons">
                    <a href="#" class="share-btn" onclick="shareProduct('${product._id}', 'facebook')">
                        <i class="fab fa-facebook"></i> Facebook
                    </a>
                    <a href="#" class="share-btn" onclick="shareProduct('${product._id}', 'twitter')">
                        <i class="fab fa-twitter"></i> Twitter
                    </a>
                    <a href="#" class="share-btn" onclick="copyProductLink('${product._id}')">
                        <i class="fas fa-link"></i> Copy link
                    </a>
                </div>
                
                <div class="product-description">
                    <h3>Mô tả sản phẩm</h3>
                    <p>${product.description}</p>
                </div>
                
                <div class="reviews-section">
                    <h3>Đánh giá sản phẩm</h3>
                    ${currentUser ? `
                        <div class="review-form">
                            <h4>Viết đánh giá</h4>
                            <form onsubmit="submitReview(event, '${product._id}')">
                                <div class="rating-input">
                                    ${[1,2,3,4,5].map(star => `
                                        <span class="rating-star" data-rating="${star}" onclick="selectRating(${star})">★</span>
                                    `).join('')}
                                </div>
                                <textarea placeholder="Nhập đánh giá của bạn..." required></textarea>
                                <button type="submit" class="btn btn-primary">Gửi đánh giá</button>
                            </form>
                        </div>
                    ` : '<p>Vui lòng đăng nhập để viết đánh giá</p>'}
                    
                    <div class="reviews-list">
                        ${product.ratings.map(rating => `
                            <div class="review-item">
                                <div class="review-header">
                                    <span class="reviewer-name">${rating.user.fullName}</span>
                                    <span class="review-date">${formatDate(rating.createdAt)}</span>
                                </div>
                                <div class="review-rating">
                                    ${renderStars(rating.rating)}
                                </div>
                                <div class="review-comment">${rating.comment}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Setup option buttons
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const type = this.dataset.type;
            document.querySelectorAll(`[data-type="${type}"]`).forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// Cart functions
async function quickAddToCart(productId) {
    if (!currentUser) {
        showAlert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng', 'warning');
        showModal('loginModal');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/products/${productId}/cart`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ quantity: 1 })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Đã thêm sản phẩm vào giỏ hàng', 'success');
            await updateUserData();
        } else {
            showAlert(data.message || 'Không thể thêm vào giỏ hàng', 'error');
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        showAlert('Có lỗi xảy ra khi thêm vào giỏ hàng', 'error');
    }
}

async function addToCartFromDetail(productId) {
    if (!currentUser) {
        showAlert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng', 'warning');
        showModal('loginModal');
        return;
    }
    
    const quantity = parseInt(document.getElementById('productQuantity').value);
    const selectedSize = document.querySelector('[data-type="size"].active')?.dataset.value;
    const selectedColor = document.querySelector('[data-type="color"].active')?.dataset.value;
    
    try {
        const response = await fetch(`${API_BASE}/products/${productId}/cart`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                quantity,
                size: selectedSize,
                color: selectedColor
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Đã thêm sản phẩm vào giỏ hàng', 'success');
            await updateUserData();
            hideModal('productModal');
        } else {
            showAlert(data.message || 'Không thể thêm vào giỏ hàng', 'error');
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        showAlert('Có lỗi xảy ra khi thêm vào giỏ hàng', 'error');
    }
}

async function showCart() {
    if (!currentUser) {
        showAlert('Vui lòng đăng nhập để xem giỏ hàng', 'warning');
        showModal('loginModal');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/users/cart`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            renderCart(data.cart);
            showModal('cartModal');
        } else {
            showAlert('Không thể tải giỏ hàng', 'error');
        }
    } catch (error) {
        console.error('Error loading cart:', error);
        showAlert('Có lỗi xảy ra khi tải giỏ hàng', 'error');
    }
}

function renderCart(cartItems) {
    const cartItemsContainer = document.getElementById('cartItems');
    
    if (cartItems.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="empty-cart">
                <h3>Giỏ hàng trống</h3>
                <p>Hãy thêm sản phẩm vào giỏ hàng để tiếp tục mua sắm</p>
            </div>
        `;
        document.getElementById('cartSubtotal').textContent = '0đ';
        document.getElementById('cartTotal').textContent = '0đ';
        return;
    }
    
    let subtotal = 0;
    
    cartItemsContainer.innerHTML = cartItems.map(item => {
        const price = item.product.salePrice || item.product.originalPrice;
        const itemTotal = price * item.quantity;
        subtotal += itemTotal;
        
        return `
            <div class="cart-item">
                <div class="cart-item-image">
                    <img src="${item.product.images[0]}" alt="${item.product.name}">
                </div>
                
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.product.name}</div>
                    <div class="cart-item-details">
                        ${item.size ? `Kích thước: ${item.size}` : ''}
                        ${item.color ? `Màu sắc: ${item.color}` : ''}
                    </div>
                    <div class="cart-item-price">${formatPrice(price)}</div>
                </div>
                
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="updateCartQuantity('${item._id}', ${item.quantity - 1})">-</button>
                    <input class="quantity-input" value="${item.quantity}" readonly>
                    <button class="quantity-btn" onclick="updateCartQuantity('${item._id}', ${item.quantity + 1})">+</button>
                </div>
                
                <div class="item-total">
                    ${formatPrice(itemTotal)}
                </div>
                
                <button class="remove-item" onclick="removeFromCart('${item._id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }).join('');
    
    document.getElementById('cartSubtotal').textContent = formatPrice(subtotal);
    document.getElementById('cartTotal').textContent = formatPrice(subtotal); // Will be updated with shipping fee
    
    // Setup checkout button
    document.getElementById('checkoutBtn').onclick = () => {
        hideModal('cartModal');
        showCheckout();
    };
}

// Wishlist functions
async function toggleWishlist(productId) {
    if (!currentUser) {
        showAlert('Vui lòng đăng nhập để sử dụng tính năng yêu thích', 'warning');
        showModal('loginModal');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/products/${productId}/wishlist`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert(data.message, 'success');
            await updateUserData();
        } else {
            showAlert(data.message || 'Có lỗi xảy ra', 'error');
        }
    } catch (error) {
        console.error('Error toggling wishlist:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

// Search and filter functions
function handleSearch() {
    const query = elements.searchInput.value.trim();
    currentFilters.search = query;
    loadProducts(1, currentFilters);
}

function handleNavigation(e) {
    e.preventDefault();
    
    // Update active nav link
    elements.navLinks.forEach(link => link.classList.remove('active'));
    e.target.classList.add('active');
    
    // Apply filter
    const category = e.target.dataset.category;
    const filter = e.target.dataset.filter;
    
    currentFilters = {};
    
    if (category && category !== 'all') {
        currentFilters.category = category;
    }
    
    if (filter) {
        currentFilters[filter] = 'true';
    }
    
    loadProducts(1, currentFilters);
}

function applyFilters() {
    currentFilters = {};
    
    const category = elements.categoryFilter.value;
    const price = elements.priceFilter.value;
    const sort = elements.sortFilter.value;
    
    if (category) currentFilters.category = category;
    
    if (price) {
        const [min, max] = price.split('-');
        if (min) currentFilters.minPrice = min;
        if (max) currentFilters.maxPrice = max;
    }
    
    if (sort) {
        const [field, order] = sort.split('-');
        currentFilters.sort = field;
        currentFilters.order = order;
    }
    
    loadProducts(1, currentFilters);
}

function clearFilters() {
    currentFilters = {};
    elements.categoryFilter.value = '';
    elements.priceFilter.value = '';
    elements.sortFilter.value = 'createdAt-desc';
    elements.searchInput.value = '';
    
    // Reset active nav link
    elements.navLinks.forEach(link => link.classList.remove('active'));
    document.querySelector('[data-category="all"]').classList.add('active');
    
    loadProducts(1, {});
}

// View toggle
function toggleView(e) {
    const viewType = e.target.closest('.view-btn').dataset.view;
    
    elements.viewBtns.forEach(btn => btn.classList.remove('active'));
    e.target.closest('.view-btn').classList.add('active');
    
    if (viewType === 'list') {
        elements.productsGrid.classList.add('list-view');
    } else {
        elements.productsGrid.classList.remove('list-view');
    }
}

// Checkout functions
async function showCheckout() {
    if (!currentUser) {
        showAlert('Vui lòng đăng nhập để đặt hàng', 'warning');
        showModal('loginModal');
        return;
    }
    
    // Load user cart
    try {
        const response = await fetch(`${API_BASE}/users/cart`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok && data.cart.length > 0) {
            await setupCheckoutForm();
            renderCheckoutItems(data.cart);
            showModal('checkoutModal');
        } else {
            showAlert('Giỏ hàng trống', 'warning');
        }
    } catch (error) {
        console.error('Error loading checkout:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

async function setupCheckoutForm() {
    // Load provinces
    const provinceSelect = document.getElementById('shippingProvince');
    provinceSelect.innerHTML = '<option value="">Chọn tỉnh/thành</option>';
    
    vietnamAddress.forEach(province => {
        provinceSelect.innerHTML += `<option value="${province.name}">${province.name}</option>`;
    });
    
    // Pre-fill user info if available
    if (currentUser) {
        document.getElementById('shippingFullName').value = currentUser.fullName || '';
        document.getElementById('shippingPhone').value = currentUser.phone || '';
        
        if (currentUser.address) {
            document.getElementById('shippingProvince').value = currentUser.address.province || '';
            document.getElementById('shippingStreet').value = currentUser.address.street || '';
            
            if (currentUser.address.province) {
                await loadDistricts();
                document.getElementById('shippingDistrict').value = currentUser.address.district || '';
                
                if (currentUser.address.district) {
                    await loadWards();
                    document.getElementById('shippingWard').value = currentUser.address.ward || '';
                }
            }
        }
    }
    
    // Load bank info
    try {
        const response = await fetch(`${API_BASE}/settings/bank`);
        const bankInfo = await response.json();
        
        if (bankInfo && Object.keys(bankInfo).length > 0) {
            document.querySelector('.bank-details').innerHTML = `
                <p><strong>Ngân hàng:</strong> ${bankInfo.bankName}</p>
                <p><strong>Số tài khoản:</strong> ${bankInfo.accountNumber}</p>
                <p><strong>Chủ tài khoản:</strong> ${bankInfo.accountName}</p>
                ${bankInfo.qrCode ? `<img src="${bankInfo.qrCode}" alt="QR Code" style="max-width: 200px;">` : ''}
            `;
        }
    } catch (error) {
        console.error('Error loading bank info:', error);
    }
}

async function loadDistricts() {
    const provinceName = document.getElementById('shippingProvince').value;
    const districtSelect = document.getElementById('shippingDistrict');
    const wardSelect = document.getElementById('shippingWard');
    
    districtSelect.innerHTML = '<option value="">Chọn quận/huyện</option>';
    wardSelect.innerHTML = '<option value="">Chọn phường/xã</option>';
    
    if (provinceName) {
        const province = vietnamAddress.find(p => p.name === provinceName);
        if (province) {
            province.districts.forEach(district => {
                districtSelect.innerHTML += `<option value="${district.name}">${district.name}</option>`;
            });
        }
    }
    
    calculateShippingFee();
}

async function loadWards() {
    const provinceName = document.getElementById('shippingProvince').value;
    const districtName = document.getElementById('shippingDistrict').value;
    const wardSelect = document.getElementById('shippingWard');
    
    wardSelect.innerHTML = '<option value="">Chọn phường/xã</option>';
    
    if (provinceName && districtName) {
        const province = vietnamAddress.find(p => p.name === provinceName);
        if (province) {
            const district = province.districts.find(d => d.name === districtName);
            if (district) {
                district.wards.forEach(ward => {
                    wardSelect.innerHTML += `<option value="${ward.name}">${ward.name}</option>`;
                });
            }
        }
    }
}

async function calculateShippingFee() {
    const provinceName = document.getElementById('shippingProvince').value;
    
    if (!provinceName) {
        document.getElementById('checkoutShippingFee').textContent = '0đ';
        updateCheckoutTotal();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/settings/shipping`);
        const shippingSettings = await response.json();
        
        let shippingFee = 30000; // Default fee
        
        if (shippingSettings && shippingSettings.provinces) {
            const provinceShipping = shippingSettings.provinces.find(p => p.name === provinceName);
            if (provinceShipping) {
                shippingFee = provinceShipping.fee;
            }
        }
        
        // Check for free shipping threshold
        const generalResponse = await fetch(`${API_BASE}/settings/general`);
        const generalSettings = await generalResponse.json();
        const freeShippingThreshold = generalSettings?.freeShippingThreshold || 500000;
        
        const subtotal = parseInt(document.getElementById('checkoutSubtotal').textContent.replace(/[^\d]/g, ''));
        
        if (subtotal >= freeShippingThreshold) {
            shippingFee = 0;
        }
        
        document.getElementById('checkoutShippingFee').textContent = formatPrice(shippingFee);
        updateCheckoutTotal();
        
    } catch (error) {
        console.error('Error calculating shipping fee:', error);
    }
}

function updateCheckoutTotal() {
    const subtotal = parseInt(document.getElementById('checkoutSubtotal').textContent.replace(/[^\d]/g, ''));
    const shippingFee = parseInt(document.getElementById('checkoutShippingFee').textContent.replace(/[^\d]/g, ''));
    const total = subtotal + shippingFee;
    
    document.getElementById('checkoutTotal').textContent = formatPrice(total);
}

function toggleBankInfo() {
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    const bankInfo = document.getElementById('bankInfo');
    
    if (paymentMethod === 'bank_transfer') {
        bankInfo.style.display = 'block';
    } else {
        bankInfo.style.display = 'none';
    }
}

async function handleCheckout(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const orderData = {
        shippingAddress: {
            fullName: formData.get('shippingFullName') || document.getElementById('shippingFullName').value,
            phone: formData.get('shippingPhone') || document.getElementById('shippingPhone').value,
            province: document.getElementById('shippingProvince').value,
            district: document.getElementById('shippingDistrict').value,
            ward: document.getElementById('shippingWard').value,
            street: document.getElementById('shippingStreet').value
        },
        paymentMethod: document.querySelector('input[name="paymentMethod"]:checked').value,
        notes: document.getElementById('orderNotes').value,
        items: cart.map(item => ({
            product: item.product._id,
            quantity: item.quantity,
            size: item.size,
            color: item.color
        }))
    };
    
    try {
        const response = await fetch(`${API_BASE}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(orderData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            hideModal('checkoutModal');
            showAlert('Đặt hàng thành công! Mã đơn hàng: ' + data.order.orderNumber, 'success');
            await updateUserData();
        } else {
            showAlert(data.message || 'Đặt hàng thất bại', 'error');
        }
    } catch (error) {
        console.error('Error placing order:', error);
        showAlert('Có lỗi xảy ra khi đặt hàng', 'error');
    }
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

function showLoading(element) {
    element.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <p>Đang tải...</p>
        </div>
    `;
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

function closeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
    document.body.style.overflow = 'auto';
}

async function updateUserData() {
    if (currentUser) {
        await checkAuthStatus();
        updateCartCount();
        updateWishlistCount();
    }
}

function updateCartCount() {
    const count = cart.length;
    elements.cartCount.textContent = count;
    elements.cartCount.style.display = count > 0 ? 'flex' : 'none';
}

function updateWishlistCount() {
    const count = wishlist.length;
    elements.wishlistCount.textContent = count;
    elements.wishlistCount.style.display = count > 0 ? 'flex' : 'none';
}

// Banner functions
async function loadBanners() {
    try {
        const response = await fetch(`${API_BASE}/settings/banners`);
        const data = await response.json();
        
        if (data && data.banners && data.banners.length > 0) {
            renderBanners(data.banners);
        } else {
            // Show default banner
            elements.bannerSlider.innerHTML = `
                <div class="banner-slide active">
                    <img src="/images/default-banner.jpg" alt="Fashion Shop">
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading banners:', error);
    }
}

function renderBanners(banners) {
    elements.bannerSlider.innerHTML = banners.map((banner, index) => `
        <div class="banner-slide ${index === 0 ? 'active' : ''}">
            <img src="${banner.url}" alt="${banner.title}">
            ${banner.title ? `<div class="banner-content"><h2>${banner.title}</h2></div>` : ''}
        </div>
    `).join('');
    
    // Start banner slideshow
    if (banners.length > 1) {
        startBannerSlideshow();
    }
}

function startBannerSlideshow() {
    let currentSlide = 0;
    const slides = document.querySelectorAll('.banner-slide');
    
    setInterval(() => {
        slides[currentSlide].classList.remove('active');
        currentSlide = (currentSlide + 1) % slides.length;
        slides[currentSlide].classList.add('active');
    }, 5000);
}

// Additional product functions
function changeMainImage(imageSrc, thumbnail) {
    document.getElementById('mainProductImage').src = imageSrc;
    document.querySelectorAll('.thumbnail').forEach(thumb => thumb.classList.remove('active'));
    thumbnail.classList.add('active');
}

function changeQuantity(delta) {
    const input = document.getElementById('productQuantity');
    const currentValue = parseInt(input.value);
    const newValue = Math.max(1, Math.min(currentValue + delta, parseInt(input.max)));
    input.value = newValue;
}

function selectRating(rating) {
    document.querySelectorAll('.rating-star').forEach((star, index) => {
        star.classList.toggle('active', index < rating);
    });
    document.querySelector('.rating-input').dataset.rating = rating;
}

async function submitReview(e, productId) {
    e.preventDefault();
    
    const rating = document.querySelector('.rating-input').dataset.rating;
    const comment = e.target.querySelector('textarea').value;
    
    if (!rating) {
        showAlert('Vui lòng chọn số sao đánh giá', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/products/${productId}/review`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ rating, comment })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Đánh giá thành công!', 'success');
            e.target.reset();
            document.querySelectorAll('.rating-star').forEach(star => star.classList.remove('active'));
            // Reload product detail
            showProductDetail(productId);
        } else {
            showAlert(data.message || 'Không thể gửi đánh giá', 'error');
        }
    } catch (error) {
        console.error('Error submitting review:', error);
        showAlert('Có lỗi xảy ra khi gửi đánh giá', 'error');
    }
}

async function updateCartQuantity(itemId, newQuantity) {
    if (newQuantity <= 0) {
        removeFromCart(itemId);
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/users/cart/${itemId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ quantity: newQuantity })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            await updateUserData();
            showCart(); // Reload cart
        } else {
            showAlert(data.message || 'Không thể cập nhật giỏ hàng', 'error');
        }
    } catch (error) {
        console.error('Error updating cart:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

async function removeFromCart(itemId) {
    try {
        const response = await fetch(`${API_BASE}/users/cart/${itemId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            await updateUserData();
            showCart(); // Reload cart
            showAlert('Đã xóa sản phẩm khỏi giỏ hàng', 'success');
        } else {
            showAlert(data.message || 'Không thể xóa sản phẩm', 'error');
        }
    } catch (error) {
        console.error('Error removing from cart:', error);
        showAlert('Có lỗi xảy ra', 'error');
    }
}

function shareProduct(productId, platform) {
    const url = `${window.location.origin}/#product/${productId}`;
    const text = 'Xem sản phẩm này tại Fashion Shop';
    
    if (platform === 'facebook') {
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
    } else if (platform === 'twitter') {
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
    }
}

function copyProductLink(productId) {
    const url = `${window.location.origin}/#product/${productId}`;
    navigator.clipboard.writeText(url).then(() => {
        showAlert('Đã copy link sản phẩm', 'success');
    });
}

function renderCheckoutItems(cartItems) {
    let subtotal = 0;
    
    const checkoutItemsHTML = cartItems.map(item => {
        const price = item.product.salePrice || item.product.originalPrice;
        const itemTotal = price * item.quantity;
        subtotal += itemTotal;
        
        return `
            <div class="checkout-item">
                <img src="${item.product.images[0]}" alt="${item.product.name}" style="width: 50px; height: 50px; object-fit: cover;">
                <div class="item-info">
                    <span>${item.product.name}</span>
                    ${item.size ? `<small>Size: ${item.size}</small>` : ''}
                    ${item.color ? `<small>Màu: ${item.color}</small>` : ''}
                </div>
                <div class="item-quantity">x${item.quantity}</div>
                <div class="item-price">${formatPrice(itemTotal)}</div>
            </div>
        `;
    }).join('');
    
    document.getElementById('checkoutItems').innerHTML = checkoutItemsHTML;
    document.getElementById('checkoutSubtotal').textContent = formatPrice(subtotal);
    
    // Calculate shipping fee
    calculateShippingFee();
}

// Update support info
function updateSupportInfo(supportInfo) {
    if (supportInfo) {
        document.querySelectorAll('.contact-info').forEach(el => {
            if (supportInfo.phone) {
                el.querySelector('span:first-child').innerHTML = `<i class="fas fa-phone"></i> ${supportInfo.phone}`;
            }
            if (supportInfo.email) {
                el.querySelector('span:last-child').innerHTML = `<i class="fas fa-envelope"></i> ${supportInfo.email}`;
            }
        });
        
        // Update footer
        const footerContact = document.querySelector('.footer .contact-info');
        if (footerContact && supportInfo) {
            footerContact.innerHTML = `
                ${supportInfo.address ? `<p><i class="fas fa-map-marker-alt"></i> ${supportInfo.address}</p>` : ''}
                ${supportInfo.phone ? `<p><i class="fas fa-phone"></i> ${supportInfo.phone}</p>` : ''}
                ${supportInfo.email ? `<p><i class="fas fa-envelope"></i> ${supportInfo.email}</p>` : ''}
                ${supportInfo.workingHours ? `<p><i class="fas fa-clock"></i> ${supportInfo.workingHours}</p>` : ''}
            `;
        }
    }
}

// Update category menu
function updateCategoryMenu(categories) {
    if (categories && categories.length > 0) {
        const categoryFilter = document.getElementById('categoryFilter');
        
        // Clear existing options except "Tất cả danh mục"
        categoryFilter.innerHTML = '<option value="">Tất cả danh mục</option>';
        
        categories.forEach(category => {
            categoryFilter.innerHTML += `<option value="${category.id}">${category.name}</option>`;
        });
    }
}