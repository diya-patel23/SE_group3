import mongoose from 'mongoose';

const recordSchema = new mongoose.Schema({
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DoctorProfile',
    required: true,
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PatientProfile',
    required: true,
  },
  recordedAt: {
    type: Date,
    default: Date.now,
  },
  issueOrProblem: {
    type: String,
    trim: true,
  },
  reportFiles: [{
    type: String, // Cloudinary URLs
  }],
  prescriptionText: {
    type: String,
    trim: true,
  },
  prescriptionFile: {
    type: String, // Cloudinary URL
    default: null,
  },
  visibleToPatient: {
    type: Boolean,
    default: false,
  },
});

recordSchema.index({ doctorId: 1, patientId: 1 });

export default mongoose.model('Record', recordSchema);
