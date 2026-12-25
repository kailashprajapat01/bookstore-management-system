const express = require('express');
const Order = require('../models/Order');
const Book = require('../models/Book');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   POST /api/orders
// @desc    Naya order place karna aur book stock kam karna (Logged-in user)
router.post('/', protect, async (req, res) => {
  try {
    const { items, shippingAddress } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order ke liye kam se kam ek book zaroori hai' });
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const book = await Book.findById(item.bookId);
      if (!book) {
        return res.status(404).json({ message: `Book nahi mili (ID: ${item.bookId})` });
      }

      const qty = Number(item.quantity) || 1;
      if (qty <= 0) {
        return res.status(400).json({ message: 'Quantity kam se kam 1 honi chahiye' });
      }

      if (book.stock < qty) {
        return res.status(400).json({
          message: `"${book.title}" ke liye sirf ${book.stock} copies available hain`,
        });
      }

      // Stock kam karna
      book.stock -= qty;
      await book.save();

      totalAmount += book.price * qty;
      orderItems.push({
        book: book._id,
        title: book.title,
        price: book.price,
        quantity: qty,
      });
    }

    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      totalAmount,
      shippingAddress: shippingAddress || '',
      status: 'Placed',
    });

    res.status(201).json({ message: 'Order place ho gaya', order });
  } catch (error) {
    res.status(500).json({ message: 'Order place karne mein error aaya', error: error.message });
  }
});

// @route   GET /api/orders/my
// @desc    Apne khud ke orders dekhna (Logged-in user)
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate('items.book', 'title author price')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Orders fetch karne mein error aaya', error: error.message });
  }
});

// @route   GET /api/orders
// @desc    Sabhi orders dekhna (Sirf Admin ke liye)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Sabhi orders fetch karne mein error aaya', error: error.message });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Order status update karna (Sirf Admin ke liye)
router.put('/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updatedOrder) {
      return res.status(404).json({ message: 'Order nahi mila' });
    }
    res.json({ message: 'Order status update ho gaya', order: updatedOrder });
  } catch (error) {
    res.status(400).json({ message: 'Status update karne mein error aaya', error: error.message });
  }
});

module.exports = router;