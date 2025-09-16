const express = require('express');
const Product = require('../models/Product');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Lấy danh sách sản phẩm với filter và phân trang
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      subCategory,
      minPrice,
      maxPrice,
      search,
      sort = 'createdAt',
      order = 'desc',
      featured,
      sale
    } = req.query;

    const query = { status: 'active' };

    // Lọc theo danh mục
    if (category) query.category = category;
    if (subCategory) query.subCategory = subCategory;

    // Lọc theo giá
    if (minPrice || maxPrice) {
      query.$or = [];
      if (minPrice && maxPrice) {
        query.$or.push(
          { salePrice: { $gte: parseInt(minPrice), $lte: parseInt(maxPrice) } },
          { $and: [{ salePrice: { $exists: false } }, { originalPrice: { $gte: parseInt(minPrice), $lte: parseInt(maxPrice) } }] }
        );
      } else if (minPrice) {
        query.$or.push(
          { salePrice: { $gte: parseInt(minPrice) } },
          { $and: [{ salePrice: { $exists: false } }, { originalPrice: { $gte: parseInt(minPrice) } }] }
        );
      } else if (maxPrice) {
        query.$or.push(
          { salePrice: { $lte: parseInt(maxPrice) } },
          { $and: [{ salePrice: { $exists: false } }, { originalPrice: { $lte: parseInt(maxPrice) } }] }
        );
      }
    }

    // Tìm kiếm theo tên
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    // Lọc sản phẩm nổi bật
    if (featured === 'true') query.isFeatured = true;

    // Lọc sản phẩm giảm giá
    if (sale === 'true') query.isOnSale = true;

    // Sắp xếp
    const sortObj = {};
    sortObj[sort] = order === 'asc' ? 1 : -1;

    const products = await Product.find(query)
      .sort(sortObj)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-ratings');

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

// Lấy chi tiết sản phẩm
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('ratings.user', 'fullName avatar');

    if (!product) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    // Tăng lượt xem
    product.views += 1;
    await product.save();

    res.json({ product });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Đánh giá sản phẩm
router.post('/:id/review', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const productId = req.params.id;
    const userId = req.user.userId;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    // Kiểm tra đã đánh giá chưa
    const existingReview = product.ratings.find(r => r.user.toString() === userId);
    if (existingReview) {
      return res.status(400).json({ message: 'Bạn đã đánh giá sản phẩm này rồi' });
    }

    // Thêm đánh giá mới
    product.ratings.push({
      user: userId,
      rating: parseInt(rating),
      comment
    });

    // Tính lại điểm trung bình
    const totalRatings = product.ratings.length;
    const averageRating = product.ratings.reduce((acc, item) => item.rating + acc, 0) / totalRatings;

    product.averageRating = Math.round(averageRating * 10) / 10;
    product.totalRatings = totalRatings;

    await product.save();

    res.json({ message: 'Đánh giá thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Thêm vào yêu thích
router.post('/:id/wishlist', protect, async (req, res) => {
  try {
    const productId = req.params.id;
    const userId = req.user.userId;

    const user = await User.findById(userId);
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    // Kiểm tra đã có trong wishlist chưa
    const isInWishlist = user.wishlist.includes(productId);

    if (isInWishlist) {
      // Xóa khỏi wishlist
      user.wishlist = user.wishlist.filter(id => id.toString() !== productId);
      await user.save();
      res.json({ message: 'Đã xóa khỏi danh sách yêu thích', inWishlist: false });
    } else {
      // Thêm vào wishlist
      user.wishlist.push(productId);
      await user.save();
      res.json({ message: 'Đã thêm vào danh sách yêu thích', inWishlist: true });
    }
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Thêm vào giỏ hàng
router.post('/:id/cart', protect, async (req, res) => {
  try {
    const { quantity = 1, size, color } = req.body;
    const productId = req.params.id;
    const userId = req.user.userId;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    if (product.stock < quantity) {
      return res.status(400).json({ message: 'Không đủ số lượng trong kho' });
    }

    const user = await User.findById(userId);
    
    // Kiểm tra sản phẩm đã có trong giỏ chưa (cùng size, color)
    const existingItem = user.cart.find(item => 
      item.product.toString() === productId && 
      item.size === size && 
      item.color === color
    );

    if (existingItem) {
      existingItem.quantity += parseInt(quantity);
    } else {
      user.cart.push({
        product: productId,
        quantity: parseInt(quantity),
        size,
        color
      });
    }

    await user.save();
    res.json({ message: 'Đã thêm vào giỏ hàng' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;