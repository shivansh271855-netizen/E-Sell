// routes/books.js
const express = require('express');
const db = require('../src/db');

const router = express.Router();

router.get('/', (req, res) => {
  const books = db.getBooks();
  res.render('index', { title: 'Ebooks', books });
});

router.get('/books/:id', (req, res) => {
  const book = db.getBookById(req.params.id);
  if (!book) {
    return res.status(404).render('error', { title: 'Not found', message: "We couldn't find that book." });
  }
  const owned = res.locals.user ? db.userOwnsBook(res.locals.user.id, book.id) : false;
  const inCart = (req.session.cart || []).includes(book.id);
  res.render('book', { title: book.title, book, owned, inCart });
});

module.exports = router;
