const express = require('express');
const Book = require('../models/Book');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/books
// @desc    Sabhi books dekhna + search (title/author) aur genre filter
router.get('/', async (req, res) => {
  try {
    const { search, genre } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
      ];
    }

    if (genre && genre !== 'All') {
      filter.genre = genre;
    }

    const books = await Book.find(filter).sort({ createdAt: -1 });
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: 'Books fetch karne mein error aaya', error: error.message });
  }
});

// @route   GET /api/books/:id
// @desc    Ek single book ki detail dekhna
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book nahi mili' });
    }
    res.json(book);
  } catch (error) {
    res.status(500).json({ message: 'Invalid book ID ya server error', error: error.message });
  }
});

// @route   POST /api/books
// @desc    Nayi book add karna (Sirf Admin ke liye)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const book = await Book.create(req.body);
    res.status(201).json({ message: 'Book add ho gayi', book });
  } catch (error) {
    res.status(400).json({ message: 'Book add karne mein error aaya', error: error.message });
  }
});

// @route   PUT /api/books/:id
// @desc    Book update karna (Sirf Admin ke liye)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const updatedBook = await Book.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updatedBook) {
      return res.status(404).json({ message: 'Book nahi mili' });
    }
    res.json({ message: 'Book update ho gayi', book: updatedBook });
  } catch (error) {
    res.status(400).json({ message: 'Book update karne mein error aaya', error: error.message });
  }
});

// @route   DELETE /api/books/:id
// @desc    Book delete karna (Sirf Admin ke liye)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const deletedBook = await Book.findByIdAndDelete(req.params.id);
    if (!deletedBook) {
      return res.status(404).json({ message: 'Book nahi mili' });
    }
    res.json({ message: 'Book delete ho gayi' });
  } catch (error) {
    res.status(500).json({ message: 'Book delete karne mein error aaya', error: error.message });
  }
});

module.exports = router;