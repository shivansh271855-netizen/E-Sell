// src/middleware.js
const db = require('./db');

// Loads the logged-in user (if any) onto res.locals.user so every
// EJS template can use it, and computes the cart count for the header.
function attachUser(req, res, next) {
  res.locals.user = null;
  if (req.session && req.session.userId) {
    const user = db.getUserById(req.session.userId);
    if (user) {
      res.locals.user = { id: user.id, name: user.name, email: user.email, isAdmin: user.isAdmin };
    }
  }
  res.locals.cartCount = (req.session.cart || []).length;
  res.locals.storeName = process.env.STORE_NAME || 'My Ebook Store';
  next();
}

function requireLogin(req, res, next) {
  if (!req.session.userId) {
    req.session.redirectTo = req.originalUrl;
    return res.redirect('/login');
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  const user = db.getUserById(req.session.userId);
  if (!user || !user.isAdmin) {
    return res.status(403).render('error', {
      title: 'Not allowed',
      message: 'You need an admin account to view this page.'
    });
  }
  next();
}

module.exports = { attachUser, requireLogin, requireAdmin };
