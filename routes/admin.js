// routes/admin.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('../src/db');
const { requireAdmin } = require('../src/middleware');

const router = express.Router();

// ---- File upload setup ----
const coversDir = path.join(__dirname, '..', 'uploads', 'covers');
const booksDir = path.join(__dirname, '..', 'uploads', 'books');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'cover') cb(null, coversDir);
    else cb(null, booksDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const allowedCoverTypes = ['.jpg', '.jpeg', '.png', '.webp'];
const allowedBookTypes = ['.pdf', '.epub'];

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max per file
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === 'cover' && !allowedCoverTypes.includes(ext)) {
      return cb(new Error('Cover image must be a JPG, PNG, or WEBP file.'));
    }
    if (file.fieldname === 'ebookFile' && !allowedBookTypes.includes(ext)) {
      return cb(new Error('Ebook file must be a PDF or EPUB.'));
    }
    cb(null, true);
  }
});

router.use(requireAdmin);

router.get('/admin', (req, res) => {
  const books = db.getBooks();
  const paidOrders = db.getAllPaidOrders();
  const revenue = paidOrders.reduce((sum, o) => sum + Number(o.amount), 0);
  res.render('admin/dashboard', { title: 'Admin dashboard', books, paidOrders, revenue });
});

router.get('/admin/books/new', (req, res) => {
  res.render('admin/new-book', { title: 'Add a new ebook', error: null, form: {} });
});

router.post(
  '/admin/books/new',
  (req, res, next) => {
    upload.fields([{ name: 'cover', maxCount: 1 }, { name: 'ebookFile', maxCount: 1 }])(req, res, err => {
      if (err) return res.render('admin/new-book', { title: 'Add a new ebook', error: err.message, form: req.body });
      next();
    });
  },
  (req, res) => {
    const { title, author, description, price } = req.body;
    const coverFile = req.files.cover ? req.files.cover[0] : null;
    const ebookFile = req.files.ebookFile ? req.files.ebookFile[0] : null;

    if (!title || !price || !ebookFile) {
      return res.render('admin/new-book', {
        title: 'Add a new ebook',
        error: 'Title, price, and the ebook file are required.',
        form: req.body
      });
    }

    db.createBook({
      title,
      author: author || '',
      description: description || '',
      price: Number(price),
      coverFileName: coverFile ? coverFile.filename : null,
      fileName: ebookFile.filename,
      originalFileName: ebookFile.originalname
    });

    res.redirect('/admin');
  }
);

router.post('/admin/books/:id/delete', (req, res) => {
  const book = db.deleteBook(req.params.id);
  if (book) {
    if (book.coverFileName) {
      const coverPath = path.join(coversDir, book.coverFileName);
      if (fs.existsSync(coverPath)) fs.unlinkSync(coverPath);
    }
    if (book.fileName) {
      const filePath = path.join(booksDir, book.fileName);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  }
  res.redirect('/admin');
});

module.exports = router;
