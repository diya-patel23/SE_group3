import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    default: null,
  },
  role: {
    type: String,
    enum: ['doctor', 'patient'],
    required: true,
  },
  language: {
    type: String,
    enum: ['en', 'hi', 'gu'],
    default: 'en',
  },
  darkMode: {
    type: Boolean,
    default: false,
  },
  firebaseUID: {
    type: String,
    unique: true,
    sparse: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('User', userSchema);
