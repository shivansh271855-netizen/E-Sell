// routes/library.js
const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('../src/db');
const { requireLogin } = require('../src/middleware');

const router = express.Router();

router.get('/library', requireLogin, (req, res) => {
  const paidOrders = db.getOrdersByUser(req.session.userId);
  const bookIds = new Set();
  paidOrders.forEach(o => o.items.forEach(i => bookIds.add(i.bookId)));

  const books = [...bookIds].map(id => db.getBookById(id)).filter(Boolean);
  res.render('library', { title: 'My library', books });
});

router.get('/download/:bookId', requireLogin, (req, res) => {
  const book = db.getBookById(req.params.bookId);
  if (!book) {
    return res.status(404).render('error', { title: 'Not found', message: "We couldn't find that book." });
  }

  const owns = db.userOwnsBook(req.session.userId, book.id);
  if (!owns) {
    return res.status(403).render('error', { title: 'Not yet purchased', message: 'Buy this book to unlock the download.' });
  }

  const filePath = path.join(__dirname, '..', 'uploads', 'books', book.fileName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).render('error', { title: 'File missing', message: 'This file is missing on the server. Please contact support.' });
  }

  const downloadName = `${book.title}${path.extname(book.fileName)}`;
  res.download(filePath, downloadName);
});

module.exports = router;
