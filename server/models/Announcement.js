import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DoctorProfile',
    required: true,
  },
  message: {
    type: String,
    required: true,
    trim: true,
  },
  mediaFiles: [{
    type: String, // Cloudinary URLs
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
});

announcementSchema.index({ doctorId: 1, createdAt: -1 });

export default mongoose.model('Announcement', announcementSchema);
