// src/razorpay.js
const Razorpay = require('razorpay');
const crypto = require('crypto');

function getClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error(
      'Razorpay keys are missing. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your .env file.'
    );
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
}

// amountInPaise: Razorpay expects amounts in the smallest currency unit
// (paise for INR), e.g. ₹299 -> 29900
async function createRazorpayOrder(amountInPaise, receipt) {
  const instance = getClient();
  return instance.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt,
    payment_capture: 1
  });
}

// Verifies the signature Razorpay sends back after a successful checkout.
// This is the standard HMAC SHA256 verification recommended by Razorpay.
function verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expectedSignature === razorpay_signature;
}

module.exports = { createRazorpayOrder, verifyPaymentSignature };
