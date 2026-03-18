import mongoose from 'mongoose';

const timeSlotSchema = new mongoose.Schema({
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DoctorProfile',
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  startTime: {
    type: String,
    required: true,
  },
  endTime: {
    type: String,
    required: true,
  },
  fee: {
    type: Number,
    required: true,
    min: 0,
  },
  isBooked: {
    type: Boolean,
    default: false,
  },
  bookedByPatientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PatientProfile',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

timeSlotSchema.index({ doctorId: 1, date: 1 });

export default mongoose.model('TimeSlot', timeSlotSchema);
