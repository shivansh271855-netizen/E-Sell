// server.js
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcryptjs');

const db = require('./src/db');
const { attachUser } = require('./src/middleware');

const authRoutes = require('./routes/auth');
const bookRoutes = require('./routes/books');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const libraryRoutes = require('./routes/library');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

db.ensureDB();

// Create the first admin account automatically from .env, if none exists yet.
(async () => {
  const dbData = JSON.parse(require('fs').readFileSync(path.join(__dirname, 'data', 'db.json'), 'utf-8'));
  const hasAdmin = dbData.users.some(u => u.isAdmin);
  if (!hasAdmin && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
    db.createUser({
      name: process.env.ADMIN_NAME || 'Admin',
      email: process.env.ADMIN_EMAIL,
      passwordHash,
      isAdmin: true
    });
    console.log(`Admin account created for ${process.env.ADMIN_EMAIL}`);
  }
})();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/covers', express.static(path.join(__dirname, 'uploads', 'covers')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'change-this-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 } // 7 days
  })
);

app.use(attachUser);

app.use(bookRoutes);
app.use(authRoutes);
app.use(cartRoutes);
app.use(orderRoutes);
app.use(libraryRoutes);
app.use(adminRoutes);

app.use((req, res) => {
  res.status(404).render('error', { title: 'Page not found', message: "That page doesn't exist." });
});

app.listen(PORT, () => {
  console.log(`Ebook store running at http://localhost:${PORT}`);
});
