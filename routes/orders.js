// routes/orders.js
const express = require('express');
const db = require('../src/db');
const { createRazorpayOrder, verifyPaymentSignature } = require('../src/razorpay');
const { requireLogin } = require('../src/middleware');

const router = express.Router();

// Step 1: create a Razorpay order for whatever is in the cart right now.
router.post('/checkout/create', requireLogin, async (req, res) => {
  try {
    const ids = req.session.cart || [];
    const books = ids.map(id => db.getBookById(id)).filter(Boolean);

    if (books.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    const totalRupees = books.reduce((sum, b) => sum + Number(b.price), 0);
    const amountInPaise = Math.round(totalRupees * 100);

    const localOrder = db.createOrder({
      userId: req.session.userId,
      items: books.map(b => ({ bookId: b.id, title: b.title, price: b.price })),
      amount: totalRupees,
      status: 'created'
    });

    const razorpayOrder = await createRazorpayOrder(amountInPaise, localOrder.id);

    db.updateOrder(localOrder.id, { razorpayOrderId: razorpayOrder.id });

    res.json({
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      localOrderId: localOrder.id,
      buyerName: res.locals.user.name,
      buyerEmail: res.locals.user.email
    });
  } catch (err) {
    console.error('Checkout create error:', err);
    res.status(500).json({ error: 'Could not start checkout. Please try again.' });
  }
});

// Step 2: Razorpay calls our frontend back after payment; the frontend
// sends us the payment details here so we can verify them server-side
// before unlocking the books. NEVER trust the frontend's word alone.
router.post('/checkout/verify', requireLogin, (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, localOrderId } = req.body;

  const validSignature = verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
  if (!validSignature) {
    db.updateOrder(localOrderId, { status: 'failed' });
    return res.status(400).json({ error: 'Payment verification failed.' });
  }

  db.updateOrder(localOrderId, {
    status: 'paid',
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature
  });

  // Empty the cart now that the books are owned.
  req.session.cart = [];
  res.json({ success: true });
});

router.get('/checkout/success', requireLogin, (req, res) => {
  res.render('checkout-success', { title: 'Thank you!' });
});

module.exports = router;
