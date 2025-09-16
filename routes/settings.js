const express = require('express');
const Settings = require('../models/Settings');
const { protect, adminOnly } = require('../middleware/auth');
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
  limits: { fileSize: 5000000 },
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

// Lấy tất cả cài đặt
router.get('/', async (req, res) => {
  try {
    const settings = await Settings.find();
    const settingsObj = {};
    
    settings.forEach(setting => {
      settingsObj[setting.type] = setting.data;
    });

    res.json(settingsObj);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy cài đặt theo loại
router.get('/:type', async (req, res) => {
  try {
    const setting = await Settings.findOne({ type: req.params.type });
    res.json(setting ? setting.data : {});
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật cài đặt chung
router.put('/general', protect, adminOnly, async (req, res) => {
  try {
    const { freeShippingThreshold, supportInfo } = req.body;
    
    const settingData = {
      freeShippingThreshold: parseInt(freeShippingThreshold),
      supportInfo
    };

    await Settings.findOneAndUpdate(
      { type: 'general' },
      { data: settingData },
      { upsert: true, new: true }
    );

    res.json({ message: 'Cập nhật cài đặt chung thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật thông tin ngân hàng
router.put('/bank', protect, adminOnly, async (req, res) => {
  try {
    const { bankName, accountNumber, accountName, qrCode } = req.body;
    
    const settingData = {
      bankName,
      accountNumber,
      accountName,
      qrCode
    };

    await Settings.findOneAndUpdate(
      { type: 'bank' },
      { data: settingData },
      { upsert: true, new: true }
    );

    res.json({ message: 'Cập nhật thông tin ngân hàng thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật phí vận chuyển
router.put('/shipping', protect, adminOnly, async (req, res) => {
  try {
    const { provinces } = req.body;
    
    const settingData = {
      provinces: provinces.map(p => ({
        name: p.name,
        fee: parseInt(p.fee)
      }))
    };

    await Settings.findOneAndUpdate(
      { type: 'shipping' },
      { data: settingData },
      { upsert: true, new: true }
    );

    res.json({ message: 'Cập nhật phí vận chuyển thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Upload banner
router.post('/banner', protect, adminOnly, upload.array('banners', 10), async (req, res) => {
  try {
    const banners = req.files.map(file => ({
      url: `/uploads/${file.filename}`,
      title: '',
      link: ''
    }));

    // Lấy banner hiện tại
    const currentSetting = await Settings.findOne({ type: 'banners' });
    const existingBanners = currentSetting ? currentSetting.data.banners : [];

    const settingData = {
      banners: [...existingBanners, ...banners]
    };

    await Settings.findOneAndUpdate(
      { type: 'banners' },
      { data: settingData },
      { upsert: true, new: true }
    );

    res.json({ message: 'Upload banner thành công', banners });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật thông tin banner
router.put('/banners', protect, adminOnly, async (req, res) => {
  try {
    const { banners } = req.body;
    
    const settingData = { banners };

    await Settings.findOneAndUpdate(
      { type: 'banners' },
      { data: settingData },
      { upsert: true, new: true }
    );

    res.json({ message: 'Cập nhật banner thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa banner
router.delete('/banners/:index', protect, adminOnly, async (req, res) => {
  try {
    const index = parseInt(req.params.index);
    
    const setting = await Settings.findOne({ type: 'banners' });
    if (!setting || !setting.data.banners[index]) {
      return res.status(404).json({ message: 'Không tìm thấy banner' });
    }

    setting.data.banners.splice(index, 1);
    await setting.save();

    res.json({ message: 'Xóa banner thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Upload ảnh danh mục
router.post('/categories', protect, adminOnly, upload.array('categoryImages', 10), async (req, res) => {
  try {
    const { categoryData } = req.body;
    const categories = JSON.parse(categoryData);
    
    // Gán ảnh cho từng danh mục
    req.files.forEach((file, index) => {
      if (categories[index]) {
        categories[index].image = `/uploads/${file.filename}`;
      }
    });

    const settingData = { categories };

    await Settings.findOneAndUpdate(
      { type: 'categories' },
      { data: settingData },
      { upsert: true, new: true }
    );

    res.json({ message: 'Cập nhật danh mục thành công', categories });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Khởi tạo dữ liệu cài đặt mặc định
router.post('/init', async (req, res) => {
  try {
    // Cài đặt chung
    await Settings.findOneAndUpdate(
      { type: 'general' },
      {
        data: {
          freeShippingThreshold: 500000,
          supportInfo: {
            phone: '1900-xxxx',
            email: 'support@fashionshop.com',
            address: '123 Nguyễn Trãi, Q1, TP.HCM',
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
              subcategories: ['Ao Thun', 'Ao So Mi', 'Quan Jean', 'Quan Kaki', 'Ao Khoac']
            },
            {
              id: 'quan-ao-nu',
              name: 'Quần Áo Nữ',
              image: '/images/category-women.jpg',
              subcategories: ['Ao Thun', 'Dam', 'Chan Vay', 'Quan Jean', 'Ao Blazer']
            },
            {
              id: 'phu-kien',
              name: 'Phụ Kiện',
              image: '/images/category-accessories.jpg',
              subcategories: ['Tui Xach', 'Giay Dep', 'Mu Non', 'Dong Ho', 'Kinh Mat']
            }
          ]
        }
      },
      { upsert: true, new: true }
    );

    res.json({ message: 'Khởi tạo cài đặt thành công' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;