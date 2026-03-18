import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const generateInviteCode = () => {
  return uuidv4().replace(/-/g, '').substring(0, 8).toUpperCase();
};

const doctorProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  photo: {
    type: String,
    default: null,
  },
  specialization: {
    type: String,
    required: true,
    trim: true,
  },
  qualifications: {
    type: String,
    trim: true,
  },
  experience: {
    type: Number,
    default: 0,
  },
  clinicName: {
    type: String,
    trim: true,
  },
  clinicAddress: {
    type: String,
    trim: true,
  },
  consultationFee: {
    type: Number,
    required: true,
    min: 0,
  },
  bio: {
    type: String,
    trim: true,
  },
  availableDays: [{
    type: String,
    enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  }],
  languagesSpoken: [{
    type: String,
    trim: true,
  }],
  inviteCode: {
    type: String,
    unique: true,
    default: generateInviteCode,
  },
  profileCompleted: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

doctorProfileSchema.methods.regenerateInviteCode = function () {
  this.inviteCode = generateInviteCode();
  return this.save();
};

export default mongoose.model('DoctorProfile', doctorProfileSchema);
