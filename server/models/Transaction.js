import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true,
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PatientProfile',
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  razorpayOrderId: {
    type: String,
    required: true,
  },
  razorpayPaymentId: {
    type: String,
    default: null,
  },
  status: {
    type: String,
    enum: ['paid', 'refunded', 'failed'],
    default: 'paid',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

transactionSchema.index({ appointmentId: 1 });

export default mongoose.model('Transaction', transactionSchema);
