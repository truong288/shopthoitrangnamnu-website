const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Settings = require('../models/Settings');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Tạo đơn hàng
router.post('/', protect, async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, notes } = req.body;
    const userId = req.user.userId;

    // Kiểm tra giỏ hàng có sản phẩm không
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Giỏ hàng trống' });
    }

    let subtotal = 0;
    const orderItems = [];

    // Kiểm tra và tính tổng tiền
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ message: `Sản phẩm ${item.product} không tồn tại` });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({ message: `Sản phẩm ${product.name} không đủ số lượng` });
      }

      const price = product.salePrice || product.originalPrice;
      const itemTotal = price * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        product: product._id,
        name: product.name,
        price: price,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        image: product.images[0]
      });
    }

    // Tính phí ship
    const shippingSettings = await Settings.findOne({ type: 'shipping' });
    let shippingFee = 30000; // Mặc định 30k
    
    if (shippingSettings) {
      const provinceShipping = shippingSettings.data.provinces.find(
        p => p.name === shippingAddress.province
      );
      if (provinceShipping) {
        shippingFee = provinceShipping.fee;
      }
    }

    // Kiểm tra miễn phí ship
    const generalSettings = await Settings.findOne({ type: 'general' });
    const freeShippingThreshold = generalSettings?.data?.freeShippingThreshold || 500000;
    
    if (subtotal >= freeShippingThreshold) {
      shippingFee = 0;
    }

    const total = subtotal + shippingFee;

    // Tạo đơn hàng
    const order = new Order({
      user: userId,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      subtotal,
      shippingFee,
      total,
      notes
    });

    await order.save();

    // Giảm số lượng tồn kho
    for (const item of items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: -item.quantity, sold: item.quantity } }
      );
    }

    // Xóa giỏ hàng
    await User.findByIdAndUpdate(userId, { cart: [] });

    res.status(201).json({
      message: 'Đặt hàng thành công',
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        total: order.total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy danh sách đơn hàng của user
router.get('/my-orders', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { user: req.user.userId };
    
    if (status) query.orderStatus = status;

    const orders = await Order.find(query)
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

// Lấy chi tiết đơn hàng
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.product', 'name images')
      .populate('user', 'fullName email phone');

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    // Kiểm tra quyền truy cập
    if (order.user._id.toString() !== req.user.userId && 
        req.user.role !== 'admin' && 
        req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Không có quyền truy cập' });
    }

    res.json({ order });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Hủy đơn hàng
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const { cancelReason } = req.body;
    
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    // Kiểm tra quyền
    if (order.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Không có quyền hủy đơn hàng này' });
    }

    // Chỉ có thể hủy khi đơn hàng ở trạng thái pending hoặc confirmed
    if (!['pending', 'confirmed'].includes(order.orderStatus)) {
      return res.status(400).json({ message: 'Không thể hủy đơn hàng này' });
    }

    order.orderStatus = 'cancelled';
    order.cancelReason = cancelReason;
    await order.save();

    // Hoàn trả số lượng tồn kho
    for (const item of order.items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: item.quantity, sold: -item.quantity } }
      );
    }

    res.json({ message: 'Hủy đơn hàng thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;