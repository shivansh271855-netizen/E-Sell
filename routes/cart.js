// routes/cart.js
const express = require('express');
const db = require('../src/db');

const router = express.Router();

router.post('/cart/add/:id', (req, res) => {
  const book = db.getBookById(req.params.id);
  if (!book) return res.status(404).render('error', { title: 'Not found', message: "We couldn't find that book." });

  if (!req.session.cart) req.session.cart = [];
  if (!req.session.cart.includes(book.id)) {
    req.session.cart.push(book.id);
  }
  res.redirect('/cart');
});

router.post('/cart/remove/:id', (req, res) => {
  if (req.session.cart) {
    req.session.cart = req.session.cart.filter(id => id !== req.params.id);
  }
  res.redirect('/cart');
});

router.get('/cart', (req, res) => {
  const ids = req.session.cart || [];
  const items = ids.map(id => db.getBookById(id)).filter(Boolean);
  const total = items.reduce((sum, b) => sum + b.price, 0);
  res.render('cart', { title: 'Your cart', items, total });
});

module.exports = router;
