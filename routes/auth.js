// routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../src/db');

const router = express.Router();

router.get('/signup', (req, res) => {
  res.render('signup', { title: 'Create your account', error: null, form: {} });
});

router.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.render('signup', { title: 'Create your account', error: 'Please fill in every field.', form: req.body });
  }
  if (password.length < 6) {
    return res.render('signup', { title: 'Create your account', error: 'Password must be at least 6 characters.', form: req.body });
  }
  if (db.getUserByEmail(email)) {
    return res.render('signup', { title: 'Create your account', error: 'An account with that email already exists.', form: req.body });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = db.createUser({ name, email, passwordHash, isAdmin: false });
  req.session.userId = user.id;
  res.redirect('/library');
});

router.get('/login', (req, res) => {
  res.render('login', { title: 'Log in', error: null, form: {} });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.getUserByEmail(email || '');

  if (!user) {
    return res.render('login', { title: 'Log in', error: 'No account found with that email.', form: req.body });
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.render('login', { title: 'Log in', error: 'Incorrect password.', form: req.body });
  }

  req.session.userId = user.id;
  const redirectTo = req.session.redirectTo || (user.isAdmin ? '/admin' : '/library');
  delete req.session.redirectTo;
  res.redirect(redirectTo);
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

module.exports = router;
