import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config({ path: '../.env' });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
  name: { type: String, required: true }
}, { strict: false });

const User = mongoose.model('User', userSchema);

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');
    
    let doctor = await User.findOne({ email: 'doctor@test.com' });
    if (!doctor) {
      console.log('doctor@test.com not found. Exiting.');
      process.exit(1);
    }
    
    // Ensure profile exists
    const DoctorProfile = (await import('./models/DoctorProfile.js')).default;
    let profile = await DoctorProfile.findOne({ userId: doctor._id });
    if (!profile) {
      profile = new DoctorProfile({
        userId: doctor._id,
        name: doctor.name,
        specialization: 'General Physician',
        consultationFee: 500
      });
      await profile.save();
      console.log('Created doctor profile for test doctor.');
    } else {
      console.log('Doctor profile already exists.');
    }
    
    console.log('Ready to login as: doctor@test.com - password123');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    process.exit(0);
  }
}

run();
