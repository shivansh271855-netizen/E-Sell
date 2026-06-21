// src/db.js
// A tiny, dependency-free JSON file database.
// Good enough for a single-server ebook store. If your catalog and order
// volume grow a lot, you can later swap this for Postgres/MySQL without
// changing much outside this file.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

function ensureDB() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = { users: [], books: [], orders: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
  }
}

function readDB() {
  ensureDB();
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function newId() {
  return crypto.randomUUID();
}

// ---------- Users ----------
function getUserByEmail(email) {
  const db = readDB();
  return db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
}

function getUserById(id) {
  const db = readDB();
  return db.users.find(u => u.id === id);
}

function createUser({ name, email, passwordHash, isAdmin = false }) {
  const db = readDB();
  const user = {
    id: newId(),
    name,
    email,
    passwordHash,
    isAdmin,
    createdAt: new Date().toISOString()
  };
  db.users.push(user);
  writeDB(db);
  return user;
}

// ---------- Books ----------
function getBooks() {
  const db = readDB();
  return db.books.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getBookById(id) {
  const db = readDB();
  return db.books.find(b => b.id === id);
}

function createBook(book) {
  const db = readDB();
  const newBook = {
    id: newId(),
    createdAt: new Date().toISOString(),
    ...book
  };
  db.books.push(newBook);
  writeDB(db);
  return newBook;
}

function deleteBook(id) {
  const db = readDB();
  const book = db.books.find(b => b.id === id);
  db.books = db.books.filter(b => b.id !== id);
  writeDB(db);
  return book;
}

// ---------- Orders ----------
function createOrder(order) {
  const db = readDB();
  const newOrder = {
    id: newId(),
    createdAt: new Date().toISOString(),
    status: 'created',
    ...order
  };
  db.orders.push(newOrder);
  writeDB(db);
  return newOrder;
}

function getOrderById(id) {
  const db = readDB();
  return db.orders.find(o => o.id === id);
}

function getOrderByRazorpayId(razorpayOrderId) {
  const db = readDB();
  return db.orders.find(o => o.razorpayOrderId === razorpayOrderId);
}

function updateOrder(id, updates) {
  const db = readDB();
  const idx = db.orders.findIndex(o => o.id === id);
  if (idx === -1) return null;
  db.orders[idx] = { ...db.orders[idx], ...updates };
  writeDB(db);
  return db.orders[idx];
}

function getOrdersByUser(userId) {
  const db = readDB();
  return db.orders
    .filter(o => o.userId === userId && o.status === 'paid')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getAllPaidOrders() {
  const db = readDB();
  return db.orders.filter(o => o.status === 'paid');
}

// Has this user purchased this book? (used to gate downloads)
function userOwnsBook(userId, bookId) {
  if (!userId) return false;
  const paidOrders = getOrdersByUser(userId);
  return paidOrders.some(o => o.items.some(i => i.bookId === bookId));
}

module.exports = {
  ensureDB,
  getUserByEmail,
  getUserById,
  createUser,
  getBooks,
  getBookById,
  createBook,
  deleteBook,
  createOrder,
  getOrderById,
  getOrderByRazorpayId,
  updateOrder,
  getOrdersByUser,
  getAllPaidOrders,
  userOwnsBook
};
