const mongoose = require('mongoose');
const User = require('./models/User');
const Product = require('./models/Product');
const Settings = require('./models/Settings');
require('dotenv').config();

async function initDatabase() {
    try {
        // Kết nối MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fashion-shop', {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('✅ Kết nối MongoDB thành công');

        // Tạo tài khoản super admin
        const existingAdmin = await User.findOne({ email: 'admin@fashionshop.com' });
        if (!existingAdmin) {
            const superAdmin = new User({
                fullName: 'Super Admin',
                email: 'admin@fashionshop.com',
                password: 'admin123',
                phone: '0999999999',
                role: 'super_admin',
                isActive: true
            });
            await superAdmin.save();
            console.log('✅ Tạo tài khoản Super Admin thành công');
            console.log('📧 Email: admin@fashionshop.com');
            console.log('🔑 Password: admin123');
        } else {
            console.log('ℹ️  Tài khoản Super Admin đã tồn tại');
        }

        // Khởi tạo cài đặt mặc định
        await initDefaultSettings();

        // Tạo sản phẩm mẫu
        await createSampleProducts();

        console.log('🎉 Khởi tạo database hoàn tất!');
        console.log('\n📝 Thông tin truy cập:');
        console.log('🌐 Website: http://localhost:3000');
        console.log('⚙️  Admin Panel: http://localhost:3000/admin');
        console.log('👤 Admin Email: admin@fashionshop.com');
        console.log('🔐 Admin Password: admin123');

    } catch (error) {
        console.error('❌ Lỗi khởi tạo database:', error);
    } finally {
        mongoose.connection.close();
    }
}

async function initDefaultSettings() {
    console.log('🔧 Đang khởi tạo cài đặt mặc định...');

    // Cài đặt chung
    await Settings.findOneAndUpdate(
        { type: 'general' },
        {
            data: {
                freeShippingThreshold: 500000,
                supportInfo: {
                    phone: '1900-1234',
                    email: 'support@fashionshop.com',
                    address: '123 Nguyễn Trãi, Quận 1, TP.HCM',
                    workingHours: '8:00 - 22:00 (T2-CN)'
                }
            }
        },
        { upsert: true, new: true }
    );

    // Phí vận chuyển
    await Settings.findOneAndUpdate(
        { type: 'shipping' },
        {
            data: {
                provinces: [
                    { name: 'Hồ Chí Minh', fee: 25000 },
                    { name: 'Hà Nội', fee: 25000 },
                    { name: 'Đà Nẵng', fee: 30000 },
                    { name: 'Cần Thơ', fee: 30000 },
                    { name: 'Biên Hòa', fee: 30000 },
                    { name: 'Hải Phòng', fee: 35000 },
                    { name: 'Nha Trang', fee: 35000 },
                    { name: 'Huế', fee: 35000 },
                    { name: 'Vũng Tàu', fee: 35000 },
                    { name: 'Tỉnh khác', fee: 40000 }
                ]
            }
        },
        { upsert: true, new: true }
    );

    // Thông tin ngân hàng
    await Settings.findOneAndUpdate(
        { type: 'bank' },
        {
            data: {
                bankName: 'Vietcombank',
                accountNumber: '1234567890',
                accountName: 'FASHION SHOP',
                qrCode: '/images/qr-code.png'
            }
        },
        { upsert: true, new: true }
    );

    // Danh mục
    await Settings.findOneAndUpdate(
        { type: 'categories' },
        {
            data: {
                categories: [
                    {
                        id: 'quan-ao-nam',
                        name: 'Quần Áo Nam',
                        image: '/images/category-men.jpg',
                        subcategories: ['Áo Thun', 'Áo Sơ Mi', 'Quần Jean', 'Quần Kaki', 'Áo Khoác', 'Áo Polo', 'Quần Short']
                    },
                    {
                        id: 'quan-ao-nu',
                        name: 'Quần Áo Nữ',
                        image: '/images/category-women.jpg',
                        subcategories: ['Áo Thun', 'Đầm', 'Chân Váy', 'Quần Jean', 'Áo Blazer', 'Áo Kiểu', 'Quần Tây']
                    },
                    {
                        id: 'phu-kien',
                        name: 'Phụ Kiện',
                        image: '/images/category-accessories.jpg',
                        subcategories: ['Túi Xách', 'Giày Dép', 'Mũ Nón', 'Đồng Hồ', 'Kính Mắt', 'Thắt Lưng', 'Ví']
                    }
                ]
            }
        },
        { upsert: true, new: true }
    );

    // Banner mặc định
    await Settings.findOneAndUpdate(
        { type: 'banners' },
        {
            data: {
                banners: [
                    {
                        url: '/images/banner-1.jpg',
                        title: 'Thời trang mới nhất 2025',
                        link: '#'
                    },
                    {
                        url: '/images/banner-2.jpg',
                        title: 'Sale up to 50%',
                        link: '#'
                    },
                    {
                        url: '/images/banner-3.jpg',
                        title: 'Bộ sưu tập mùa hè',
                        link: '#'
                    }
                ]
            }
        },
        { upsert: true, new: true }
    );

    console.log('✅ Khởi tạo cài đặt mặc định thành công');
}

async function createSampleProducts() {
    console.log('📦 Đang tạo sản phẩm mẫu...');

    const sampleProducts = [
        // Quần áo nam
        {
            name: 'Áo Thun Nam Basic',
            description: 'Áo thun nam chất liệu cotton 100%, thoải mái và thấm hút mồ hôi tốt. Thiết kế đơn giản, phù hợp mọi hoàn cảnh.',
            category: 'quan-ao-nam',
            subCategory: 'Áo Thun',
            originalPrice: 199000,
            salePrice: 149000,
            stock: 50,
            images: ['/images/sample-product-1.jpg'],
            sizes: ['S', 'M', 'L', 'XL'],
            colors: ['Trắng', 'Đen', 'Xám', 'Navy'],
            tags: ['basic', 'cotton', 'nam'],
            isFeatured: true,
            isOnSale: true,
            status: 'active'
        },
        {
            name: 'Quần Jean Nam Slim Fit',
            description: 'Quần jean nam form slim fit hiện đại, chất liệu denim cao cấp. Phù hợp với nhiều phong cách thời trang.',
            category: 'quan-ao-nam',
            subCategory: 'Quần Jean',
            originalPrice: 450000,
            stock: 30,
            images: ['/images/sample-product-2.jpg'],
            sizes: ['28', '29', '30', '31', '32', '33', '34'],
            colors: ['Xanh Đậm', 'Xanh Nhạt', 'Đen'],
            tags: ['jean', 'slim-fit', 'nam'],
            isFeatured: true,
            status: 'active'
        },
        {
            name: 'Áo Sơ Mi Nam Công Sở',
            description: 'Áo sơ mi nam công sở chất liệu cotton pha, form regular fit. Thiết kế lịch lãm, phù hợp cho môi trường công việc.',
            category: 'quan-ao-nam',
            subCategory: 'Áo Sơ Mi',
            originalPrice: 350000,
            salePrice: 280000,
            stock: 25,
            images: ['/images/sample-product-3.jpg'],
            sizes: ['S', 'M', 'L', 'XL', 'XXL'],
            colors: ['Trắng', 'Xanh Nhạt', 'Hồng Nhạt'],
            tags: ['sơ-mi', 'công-sở', 'nam'],
            isOnSale: true,
            status: 'active'
        },

        // Quần áo nữ
        {
            name: 'Đầm Midi Nữ Thanh Lịch',
            description: 'Đầm midi nữ thiết kế thanh lịch, chất liệu voan mềm mại. Phù hợp cho các buổi tiệc và dự sự kiện.',
            category: 'quan-ao-nu',
            subCategory: 'Đầm',
            originalPrice: 520000,
            stock: 20,
            images: ['/images/sample-product-4.jpg'],
            sizes: ['S', 'M', 'L'],
            colors: ['Đỏ', 'Đen', 'Navy', 'Hồng'],
            tags: ['đầm', 'midi', 'nữ', 'thanh-lịch'],
            isFeatured: true,
            status: 'active'
        },
        {
            name: 'Áo Kiểu Nữ Tay Dài',
            description: 'Áo kiểu nữ tay dài chất liệu chiffon, thiết kế nữ tính với họa tiết hoa nhỏ. Dễ phối đồ.',
            category: 'quan-ao-nu',
            subCategory: 'Áo Kiểu',
            originalPrice: 280000,
            salePrice: 210000,
            stock: 35,
            images: ['/images/sample-product-5.jpg'],
            sizes: ['S', 'M', 'L', 'XL'],
            colors: ['Trắng', 'Hồng', 'Xanh Mint'],
            tags: ['áo-kiểu', 'nữ', 'chiffon'],
            isOnSale: true,
            status: 'active'
        },
        {
            name: 'Quần Jean Nữ Skinny',
            description: 'Quần jean nữ form skinny ôm vừa vặn, tôn dáng. Chất liệu denim co giãn thoải mái khi mặc.',
            category: 'quan-ao-nu',
            subCategory: 'Quần Jean',
            originalPrice: 420000,
            stock: 40,
            images: ['/images/sample-product-6.jpg'],
            sizes: ['25', '26', '27', '28', '29', '30'],
            colors: ['Xanh Đậm', 'Xanh Nhạt', 'Đen', 'Trắng'],
            tags: ['jean', 'skinny', 'nữ'],
            status: 'active'
        },

        // Phụ kiện
        {
            name: 'Túi Xách Nữ Da Thật',
            description: 'Túi xách nữ chất liệu da thật cao cấp, thiết kế sang trọng với nhiều ngăn tiện lợi.',
            category: 'phu-kien',
            subCategory: 'Túi Xách',
            originalPrice: 890000,
            salePrice: 670000,
            stock: 15,
            images: ['/images/sample-product-7.jpg'],
            sizes: ['One Size'],
            colors: ['Đen', 'Nâu', 'Hồng', 'Trắng'],
            tags: ['túi-xách', 'da-thật', 'nữ'],
            isFeatured: true,
            isOnSale: true,
            status: 'active'
        },
        {
            name: 'Đồng Hồ Nam Thể Thao',
            description: 'Đồng hồ nam thể thao chống nước, thiết kế mạnh mẽ với nhiều tính năng hữu ích.',
            category: 'phu-kien',
            subCategory: 'Đồng Hồ',
            originalPrice: 650000,
            stock: 12,
            images: ['/images/sample-product-8.jpg'],
            sizes: ['One Size'],
            colors: ['Đen', 'Xanh', 'Đỏ'],
            tags: ['đồng-hồ', 'thể-thao', 'nam'],
            status: 'active'
        },
        {
            name: 'Giày Sneaker Unisex',
            description: 'Giày sneaker unisex phong cách thể thao, đế êm ái và bền bỉ. Phù hợp cho cả nam và nữ.',
            category: 'phu-kien',
            subCategory: 'Giày Dép',
            originalPrice: 750000,
            salePrice: 600000,
            stock: 0, // Hết hàng để test tính năng
            images: ['/images/sample-product-9.jpg'],
            sizes: ['36', '37', '38', '39', '40', '41', '42', '43'],
            colors: ['Trắng', 'Đen', 'Xám', 'Xanh'],
            tags: ['giày', 'sneaker', 'unisex'],
            isOnSale: true,
            status: 'out_of_stock'
        },
        {
            name: 'Kính Mắt Thời Trang',
            description: 'Kính mắt thời trang chống tia UV, thiết kế hiện đại và phong cách. Phù hợp cho mọi khuôn mặt.',
            category: 'phu-kien',
            subCategory: 'Kính Mắt',
            originalPrice: 320000,
            stock: 25,
            images: ['/images/sample-product-10.jpg'],
            sizes: ['One Size'],
            colors: ['Đen', 'Nâu', 'Vàng'],
            tags: ['kính-mắt', 'thời-trang', 'UV'],
            isComingSoon: true,
            status: 'active'
        }
    ];

    // Xóa sản phẩm cũ (nếu có)
    await Product.deleteMany({});

    // Thêm sản phẩm mẫu
    for (const productData of sampleProducts) {
        const product = new Product(productData);
        await product.save();
    }

    console.log(`✅ Tạo ${sampleProducts.length} sản phẩm mẫu thành công`);
}

// Chạy script khởi tạo
if (require.main === module) {
    initDatabase();
}

module.exports = {
    initDatabase,
    initDefaultSettings,
    createSampleProducts
};