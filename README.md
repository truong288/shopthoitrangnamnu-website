# Fashion Shop - Trang Web Thời Trang

## Mô tả

Fashion Shop là một trang web thương mại điện tử hoàn chỉnh chuyên về quần áo nam, nữ và phụ kiện. Dự án được xây dựng với Node.js, Express, MongoDB và vanilla JavaScript, hỗ trợ đầy đủ các tính năng của một cửa hàng trực tuyến hiện đại.

## Tính năng chính

### Dành cho khách hàng:
- **Đăng ký/Đăng nhập**: Hệ thống xác thực người dùng an toàn
- **Xem sản phẩm**: Duyệt danh sách sản phẩm với bộ lọc và tìm kiếm
- **Chi tiết sản phẩm**: Xem thông tin chi tiết, hình ảnh, đánh giá
- **Đánh giá sản phẩm**: Viết đánh giá và xem đánh giá của người khác
- **Yêu thích**: Thêm sản phẩm vào danh sách yêu thích
- **Chia sẻ**: Chia sẻ sản phẩm lên mạng xã hội
- **Giỏ hàng**: Thêm, sửa, xóa sản phẩm trong giỏ hàng
- **Đặt hàng**: Quy trình đặt hàng hoàn chỉnh
- **Thanh toán**: Hỗ trợ COD và chuyển khoản ngân hàng
- **Địa chỉ giao hàng**: Chọn tỉnh/thành → quận/huyện → phường/xã
- **Thông báo hết hàng**: Hiển thị trạng thái tồn kho

### Dành cho admin:
- **Dashboard**: Tổng quan với biểu đồ và thống kê
- **Quản lý sản phẩm**: CRUD sản phẩm với upload ảnh
- **Quản lý đơn hàng**: Xem, cập nhật trạng thái đơn hàng
- **Quản lý người dùng**: Xem danh sách và thông tin khách hàng
- **Quản lý admin**: Thêm/xóa tài khoản quản trị
- **Cài đặt hệ thống**: 
  - Cài đặt chung (phí ship miễn phí, thông tin hỗ trợ)
  - Phí vận chuyển theo địa phương
  - Thông tin ngân hàng
  - Quản lý banner
  - Quản lý danh mục

### Tính năng kỹ thuật:
- **Responsive Design**: Tương thích với máy tính và điện thoại
- **RESTful API**: Thiết kế API chuẩn REST
- **Authentication**: JWT token cho bảo mật
- **File Upload**: Upload và quản lý hình ảnh
- **Address System**: Hệ thống địa chỉ Việt Nam đầy đủ
- **Real-time Updates**: Cập nhật trạng thái đơn hàng real-time
- **Export Data**: Xuất dữ liệu Excel

## Công nghệ sử dụng

### Backend:
- **Node.js** - Runtime JavaScript
- **Express.js** - Web framework
- **MongoDB** - Database NoSQL
- **Mongoose** - ODM cho MongoDB
- **JWT** - JSON Web Token cho authentication
- **Bcrypt** - Mã hóa mật khẩu
- **Multer** - Upload file
- **Helmet** - Bảo mật HTTP headers
- **Compression** - Nén response
- **CORS** - Cross-origin resource sharing
- **Rate Limiting** - Giới hạn request

### Frontend:
- **HTML5** - Markup language
- **CSS3** - Styling với Flexbox và Grid
- **Vanilla JavaScript** - ES6+ features
- **Chart.js** - Biểu đồ dashboard
- **Font Awesome** - Icons
- **Google Fonts** - Typography

## Cài đặt và chạy dự án

### Yêu cầu hệ thống:
- Node.js v14 trở lên
- MongoDB v4.4 trở lên
- npm hoặc yarn

### Các bước cài đặt:

1. **Clone repository:**
```bash
git clone <repository-url>
cd fashion-shop
```

2. **Cài đặt dependencies:**
```bash
npm install
```

3. **Tạo file .env:**
```bash
cp .env.example .env
```

4. **Cấu hình .env:**
```env
# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/fashion-shop?retryWrites=true&w=majority

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-here

# Server
PORT=3000
NODE_ENV=development

# Upload
UPLOAD_PATH=./public/uploads
MAX_FILE_SIZE=5000000

# Admin
ADMIN_EMAIL=admin@fashionshop.com
ADMIN_PASSWORD=admin123
```

5. **Tạo thư mục uploads:**
```bash
mkdir -p public/uploads
```

6. **Khởi tạo dữ liệu mặc định:**
```bash
# Truy cập endpoint khởi tạo
curl -X POST http://localhost:3000/api/settings/init
```

7. **Chạy ứng dụng:**

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

8. **Truy cập ứng dụng:**
- Website khách hàng: http://localhost:3000
- Admin panel: http://localhost:3000/admin

## Cấu trúc thư mục

```
fashion-shop/
├── models/                 # Database models
│   ├── User.js
│   ├── Product.js
│   ├── Order.js
│   └── Settings.js
├── routes/                 # API routes
│   ├── auth.js
│   ├── products.js
│   ├── orders.js
│   ├── users.js
│   ├── admin.js
│   └── settings.js
├── middleware/             # Custom middleware
│   └── auth.js
├── public/                 # Static files
│   ├── css/
│   │   ├── style.css
│   │   ├── responsive.css
│   │   └── admin.css
│   ├── js/
│   │   ├── app.js
│   │   └── admin.js
│   ├── data/
│   │   └── vietnam-address.json
│   ├── uploads/            # Uploaded images
│   ├── index.html          # Customer website
│   └── admin.html          # Admin panel
├── server.js               # Main server file
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

## API Documentation

### Authentication Endpoints:
- `POST /api/auth/register` - Đăng ký tài khoản
- `POST /api/auth/login` - Đăng nhập
- `GET /api/auth/me` - Lấy thông tin user hiện tại
- `PUT /api/auth/profile` - Cập nhật thông tin cá nhân
- `PUT /api/auth/change-password` - Đổi mật khẩu

### Product Endpoints:
- `GET /api/products` - Lấy danh sách sản phẩm
- `GET /api/products/:id` - Lấy chi tiết sản phẩm
- `POST /api/products/:id/review` - Đánh giá sản phẩm
- `POST /api/products/:id/wishlist` - Thêm/xóa yêu thích
- `POST /api/products/:id/cart` - Thêm vào giỏ hàng

### Order Endpoints:
- `POST /api/orders` - Tạo đơn hàng
- `GET /api/orders/my-orders` - Lấy đơn hàng của user
- `GET /api/orders/:id` - Chi tiết đơn hàng
- `PUT /api/orders/:id/cancel` - Hủy đơn hàng

### User Endpoints:
- `GET /api/users/cart` - Lấy giỏ hàng
- `PUT /api/users/cart/:itemId` - Cập nhật giỏ hàng
- `DELETE /api/users/cart/:itemId` - Xóa khỏi giỏ hàng
- `GET /api/users/wishlist` - Lấy danh sách yêu thích

### Admin Endpoints:
- `GET /api/admin/dashboard` - Dashboard data
- `GET /api/admin/products` - Quản lý sản phẩm
- `POST /api/admin/products` - Thêm sản phẩm
- `PUT /api/admin/products/:id` - Sửa sản phẩm
- `DELETE /api/admin/products/:id` - Xóa sản phẩm
- `GET /api/admin/orders` - Quản lý đơn hàng
- `PUT /api/admin/orders/:id/status` - Cập nhật trạng thái
- `GET /api/admin/users` - Quản lý người dùng
- `GET /api/admin/admins` - Quản lý admin
- `POST /api/admin/admins` - Thêm admin

### Settings Endpoints:
- `GET /api/settings` - Lấy tất cả cài đặt
- `GET /api/settings/:type` - Lấy cài đặt theo loại
- `PUT /api/settings/general` - Cài đặt chung
- `PUT /api/settings/bank` - Thông tin ngân hàng
- `PUT /api/settings/shipping` - Phí vận chuyển
- `POST /api/settings/banner` - Upload banner
- `POST /api/settings/init` - Khởi tạo dữ liệu

## Database Schema

### User Model:
```javascript
{
  fullName: String,
  email: String (unique),
  password: String (hashed),
  phone: String,
  address: {
    street: String,
    ward: String,
    district: String,
    province: String
  },
  role: ['customer', 'admin', 'super_admin'],
  isActive: Boolean,
  wishlist: [ProductId],
  cart: [{
    product: ProductId,
    quantity: Number,
    size: String,
    color: String
  }]
}
```

### Product Model:
```javascript
{
  name: String,
  slug: String,
  description: String,
  category: ['quan-ao-nam', 'quan-ao-nu', 'phu-kien'],
  subCategory: String,
  originalPrice: Number,
  salePrice: Number,
  stock: Number,
  images: [String],
  sizes: [String],
  colors: [String],
  tags: [String],
  status: ['active', 'inactive', 'out_of_stock'],
  isFeatured: Boolean,
  isOnSale: Boolean,
  isComingSoon: Boolean,
  ratings: [{
    user: UserId,
    rating: Number,
    comment: String,
    createdAt: Date
  }],
  averageRating: Number,
  totalRatings: Number,
  views: Number,
  sold: Number
}
```

### Order Model:
```javascript
{
  orderNumber: String (unique),
  user: UserId,
  items: [{
    product: ProductId,
    name: String,
    price: Number,
    quantity: Number,
    size: String,
    color: String,
    image: String
  }],
  shippingAddress: {
    fullName: String,
    phone: String,
    street: String,
    ward: String,
    district: String,
    province: String
  },
  paymentMethod: ['cod', 'bank_transfer'],
  paymentStatus: ['pending', 'paid', 'failed'],
  orderStatus: ['pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled'],
  subtotal: Number,
  shippingFee: Number,
  total: Number,
  notes: String,
  trackingNumber: String,
  estimatedDelivery: Date,
  deliveredAt: Date,
  cancelReason: String
}
```

## Triển khai lên Production

### 1. Chuẩn bị server:
- Server Linux (Ubuntu/CentOS)
- Node.js v14+
- MongoDB
- Nginx (reverse proxy)
- PM2 (process manager)

### 2. Cài đặt dependencies:
```bash
# Cài đặt Node.js
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# Cài đặt PM2
npm install -g pm2

# Cài đặt Nginx
sudo apt install nginx
```

### 3. Upload code và cài đặt:
```bash
# Upload code lên server
git clone <repository-url>
cd fashion-shop
npm install --production

# Tạo file .env production
cp .env.example .env
# Cấu hình .env với thông tin production
```

### 4. Cấu hình PM2:
```bash
# Tạo file ecosystem.config.js
module.exports = {
  apps: [{
    name: 'fashion-shop',
    script: 'server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
};

# Chạy với PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 5. Cấu hình Nginx:
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 6. Cài đặt SSL với Let's Encrypt:
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

## Bảo mật

### Các biện pháp bảo mật đã áp dụng:
- **Helmet.js**: Bảo vệ HTTP headers
- **Rate Limiting**: Giới hạn số request
- **JWT Authentication**: Xác thực an toàn
- **Password Hashing**: Mã hóa mật khẩu với bcrypt
- **Input Validation**: Kiểm tra dữ liệu đầu vào
- **CORS**: Kiểm soát cross-origin requests
- **File Upload Security**: Giới hạn loại file và kích thước

### Khuyến nghị bổ sung:
- Sử dụng HTTPS trong production
- Cập nhật dependencies thường xuyên
- Backup database định kỳ
- Monitor logs và performance
- Sử dụng environment variables cho sensitive data

## Troubleshooting

### Lỗi thường gặp:

**1. Không kết nối được MongoDB:**
```bash
# Kiểm tra MongoDB connection string
# Đảm bảo MongoDB service đang chạy
sudo systemctl status mongod
```

**2. Upload file không hoạt động:**
```bash
# Kiểm tra quyền thư mục uploads
chmod 755 public/uploads
```

**3. CORS errors:**
```javascript
// Cấu hình CORS trong server.js
app.use(cors({
  origin: ['http://localhost:3000', 'https://yourdomain.com'],
  credentials: true
}));
```

**4. JWT token expired:**
```javascript
// Kiểm tra JWT_SECRET trong .env
// Đảm bảo token chưa hết hạn
```

## Contributing

1. Fork dự án
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

## License

Dự án được phát hành dưới MIT License. Xem file `LICENSE` để biết thêm chi tiết.

## Liên hệ

- Email: support@fashionshop.com
- Website: https://fashionshop.com
- GitHub: https://github.com/username/fashion-shop

## Changelog

### Version 1.0.0 (2025-01-XX)
- Phiên bản đầu tiên
- Đầy đủ tính năng cơ bản
- Responsive design
- Admin panel hoàn chỉnh
- Hệ thống thanh toán
- Quản lý địa chỉ Việt Nam

---

**Tác giả:** MiniMax Agent  
**Ngày tạo:** 2025  
**Phiên bản:** 1.0.0