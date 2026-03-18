import mongoose from 'mongoose';

const generatePatientId = () => {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `#PT-${num}`;
};

const patientProfileSchema = new mongoose.Schema({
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
  phone: {
    type: String,
    trim: true,
  },
  dob: {
    type: Date,
    default: null,
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    default: null,
  },
  bloodGroup: {
    type: String,
    trim: true,
  },
  allergies: {
    type: String,
    trim: true,
  },
  emergencyContact: {
    type: String,
    trim: true,
  },
  patientId: {
    type: String,
    unique: true,
    default: generatePatientId,
  },
  connectedDoctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DoctorProfile',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('PatientProfile', patientProfileSchema);
