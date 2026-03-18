import Razorpay from 'razorpay';
import crypto from 'crypto';
import Transaction from '../models/Transaction.js';
import Appointment from '../models/Appointment.js';

let razorpay = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
} else {
  console.warn('Razorpay keys not configured — payment features will not work');
}

// POST /api/payment/create-order
export const createOrder = async (req, res) => {
  try {
    const { amount, appointmentId } = req.body;

    const options = {
      amount: Math.round(amount * 100), // Convert to paise
      currency: 'INR',
      receipt: `receipt_${appointmentId || Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error) {
    console.error('Razorpay create order error:', error);
    res.status(500).json({ error: 'Failed to create payment order' });
  }
};

// POST /api/payment/verify
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, appointmentId } = req.body;

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: 'Payment verification failed' });
    }

    // Update appointment with payment info
    if (appointmentId) {
      await Appointment.findByIdAndUpdate(appointmentId, {
        paymentId: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
      });
    }

    // Create transaction record
    const appointment = await Appointment.findById(appointmentId);
    if (appointment) {
      await Transaction.create({
        appointmentId: appointment._id,
        patientId: appointment.patientId,
        amount: appointment.fee,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        status: 'paid',
      });
    }

    res.json({ message: 'Payment verified successfully', paymentId: razorpay_payment_id });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ error: 'Payment verification failed' });
  }
};

// POST /api/payment/refund
export const refundPayment = async (req, res) => {
  try {
    const { paymentId, amount } = req.body;

    const refund = await razorpay.payments.refund(paymentId, {
      amount: Math.round(amount * 100), // paise
    });

    // Update transaction
    await Transaction.findOneAndUpdate(
      { razorpayPaymentId: paymentId },
      { status: 'refunded' }
    );

    res.json({ refund, message: 'Refund initiated successfully' });
  } catch (error) {
    console.error('Refund error:', error);
    res.status(500).json({ error: 'Refund failed' });
  }
};
