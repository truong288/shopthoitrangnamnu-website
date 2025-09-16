const express = require('express');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Settings = require('../models/Settings');
const { protect, adminOnly, superAdminOnly } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const router = express.Router();

// Cấu hình multer cho upload ảnh
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5000000 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Chỉ cho phép upload ảnh!'));
    }
  }
});

// Dashboard - Tổng quan
router.get('/dashboard', protect, adminOnly, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - parseInt(days));
    
    const previousPeriod = new Date();
    previousPeriod.setDate(previousPeriod.getDate() - parseInt(days) * 2);

    // Tổng doanh thu
    const currentRevenue = await Order.aggregate([
      { $match: { createdAt: { $gte: daysAgo }, orderStatus: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    
    const previousRevenue = await Order.aggregate([
      { $match: { createdAt: { $gte: previousPeriod, $lt: daysAgo }, orderStatus: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);

    const revenueGrowth = previousRevenue[0] ? 
      ((currentRevenue[0]?.total || 0) - previousRevenue[0].total) / previousRevenue[0].total * 100 : 0;

    // Tổng đơn hàng thành công
    const currentOrders = await Order.countDocuments({ 
      createdAt: { $gte: daysAgo }, 
      orderStatus: 'delivered' 
    });
    
    const previousOrders = await Order.countDocuments({ 
      createdAt: { $gte: previousPeriod, $lt: daysAgo }, 
      orderStatus: 'delivered' 
    });
    
    const ordersGrowth = previousOrders ? (currentOrders - previousOrders) / previousOrders * 100 : 0;

    // Tổng khách hàng
    const currentCustomers = await User.countDocuments({ 
      createdAt: { $gte: daysAgo },
      role: 'customer'
    });
    
    const previousCustomers = await User.countDocuments({ 
      createdAt: { $gte: previousPeriod, $lt: daysAgo },
      role: 'customer'
    });
    
    const customersGrowth = previousCustomers ? (currentCustomers - previousCustomers) / previousCustomers * 100 : 0;

    // Tổng sản phẩm
    const totalProducts = await Product.countDocuments({ status: 'active' });

    // Tổng phí ship
    const totalShippingFee = await Order.aggregate([
      { $match: { createdAt: { $gte: daysAgo } } },
      { $group: { _id: null, total: { $sum: '$shippingFee' } } }
    ]);

    // Biểu đồ doanh thu theo ngày
    const revenueByDay = await Order.aggregate([
      { $match: { createdAt: { $gte: daysAgo }, orderStatus: 'delivered' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Sản phẩm bán chạy
    const topProducts = await Product.find()
      .sort({ sold: -1 })
      .limit(5)
      .select('name sold images');

    // Phân bố danh mục
    const categoryDistribution = await Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    // Trạng thái đơn hàng
    const orderStatus = await Order.aggregate([
      { $match: { createdAt: { $gte: daysAgo } } },
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } }
    ]);

    res.json({
      summary: {
        revenue: {
          current: currentRevenue[0]?.total || 0,
          growth: Math.round(revenueGrowth * 100) / 100
        },
        orders: {
          current: currentOrders,
          growth: Math.round(ordersGrowth * 100) / 100
        },
        customers: {
          current: currentCustomers,
          growth: Math.round(customersGrowth * 100) / 100
        },
        products: totalProducts,
        shippingFee: totalShippingFee[0]?.total || 0
      },
      charts: {
        revenueByDay,
        topProducts,
        categoryDistribution,
        orderStatus
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Quản lý sản phẩm
router.get('/products', protect, adminOnly, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      category,
      status
    } = req.query;

    const query = {};
    if (search) query.name = { $regex: search, $options: 'i' };
    if (category) query.category = category;
    if (status) query.status = status;

    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Product.countDocuments(query);

    res.json({
      products,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Thêm sản phẩm mới
router.post('/products', protect, adminOnly, upload.array('images', 5), async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      subCategory,
      originalPrice,
      salePrice,
      stock,
      sizes,
      colors,
      tags,
      status,
      isFeatured,
      isOnSale,
      isComingSoon
    } = req.body;

    const images = req.files.map(file => `/uploads/${file.filename}`);

    const product = new Product({
      name,
      description,
      category,
      subCategory,
      originalPrice: parseFloat(originalPrice),
      salePrice: salePrice ? parseFloat(salePrice) : null,
      stock: parseInt(stock),
      images,
      sizes: sizes ? JSON.parse(sizes) : [],
      colors: colors ? JSON.parse(colors) : [],
      tags: tags ? JSON.parse(tags) : [],
      status: status || 'active',
      isFeatured: isFeatured === 'true',
      isOnSale: isOnSale === 'true',
      isComingSoon: isComingSoon === 'true'
    });

    await product.save();
    res.status(201).json({ message: 'Thêm sản phẩm thành công', product });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật sản phẩm
router.put('/products/:id', protect, adminOnly, upload.array('images', 5), async (req, res) => {
  try {
    const productId = req.params.id;
    const updateData = { ...req.body };

    // Xử lý ảnh mới nếu có
    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(file => `/uploads/${file.filename}`);
    }

    // Parse JSON fields
    if (updateData.sizes) updateData.sizes = JSON.parse(updateData.sizes);
    if (updateData.colors) updateData.colors = JSON.parse(updateData.colors);
    if (updateData.tags) updateData.tags = JSON.parse(updateData.tags);

    // Convert string booleans
    updateData.isFeatured = updateData.isFeatured === 'true';
    updateData.isOnSale = updateData.isOnSale === 'true';
    updateData.isComingSoon = updateData.isComingSoon === 'true';

    const product = await Product.findByIdAndUpdate(
      productId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    res.json({ message: 'Cập nhật sản phẩm thành công', product });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa sản phẩm
router.delete('/products/:id', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }
    res.json({ message: 'Xóa sản phẩm thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Quản lý đơn hàng
router.get('/orders', protect, adminOnly, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      status
    } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { 'shippingAddress.fullName': { $regex: search, $options: 'i' } }
      ];
    }
    if (status) query.orderStatus = status;

    const orders = await Order.find(query)
      .populate('user', 'fullName email phone')
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Order.countDocuments(query);

    res.json({
      orders,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật trạng thái đơn hàng
router.put('/orders/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status, trackingNumber } = req.body;
    
    const updateData = { orderStatus: status };
    if (trackingNumber) updateData.trackingNumber = trackingNumber;
    if (status === 'delivered') updateData.deliveredAt = new Date();

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    res.json({ message: 'Cập nhật trạng thái thành công', order });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Quản lý người dùng
router.get('/users', protect, adminOnly, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      status
    } = req.query;

    const query = { role: 'customer' };
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) query.isActive = status === 'active';

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-password');

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Quản lý admin
router.get('/admins', protect, superAdminOnly, async (req, res) => {
  try {
    const admins = await User.find({ 
      role: { $in: ['admin', 'super_admin'] } 
    })
    .select('-password')
    .sort({ createdAt: -1 });

    res.json({ admins });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Thêm admin mới
router.post('/admins', protect, superAdminOnly, async (req, res) => {
  try {
    const { fullName, email, password, role = 'admin' } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email này đã được sử dụng' });
    }

    const admin = new User({
      fullName,
      email,
      password,
      role,
      phone: '0000000000' // Placeholder
    });

    await admin.save();
    res.status(201).json({ message: 'Thêm admin thành công', admin: { id: admin._id, fullName, email, role } });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa admin
router.delete('/admins/:id', protect, superAdminOnly, async (req, res) => {
  try {
    const admin = await User.findByIdAndDelete(req.params.id);
    if (!admin) {
      return res.status(404).json({ message: 'Không tìm thấy admin' });
    }
    res.json({ message: 'Xóa admin thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;