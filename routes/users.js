const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Lấy giỏ hàng
router.get('/cart', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate('cart.product', 'name images originalPrice salePrice stock');

    res.json({ cart: user.cart });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật giỏ hàng
router.put('/cart/:itemId', protect, async (req, res) => {
  try {
    const { quantity } = req.body;
    const { itemId } = req.params;
    const userId = req.user.userId;

    const user = await User.findById(userId);
    const cartItem = user.cart.id(itemId);
    
    if (!cartItem) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm trong giỏ hàng' });
    }

    if (quantity <= 0) {
      // Xóa sản phẩm khỏi giỏ hàng
      user.cart = user.cart.filter(item => item._id.toString() !== itemId);
    } else {
      cartItem.quantity = quantity;
    }

    await user.save();
    res.json({ message: 'Cập nhật giỏ hàng thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa sản phẩm khỏi giỏ hàng
router.delete('/cart/:itemId', protect, async (req, res) => {
  try {
    const { itemId } = req.params;
    const userId = req.user.userId;

    const user = await User.findById(userId);
    user.cart = user.cart.filter(item => item._id.toString() !== itemId);
    
    await user.save();
    res.json({ message: 'Xóa sản phẩm thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy danh sách yêu thích
router.get('/wishlist', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate('wishlist', 'name images originalPrice salePrice averageRating');

    res.json({ wishlist: user.wishlist });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa tất cả giỏ hàng
router.delete('/cart', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.userId, { cart: [] });
    res.json({ message: 'Xóa giỏ hàng thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;