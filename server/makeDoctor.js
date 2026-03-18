import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: '../.env' });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true },
  role: { type: String, enum: ['patient', 'doctor', 'admin'] },
  name: { type: String }
}, { strict: false });

const User = mongoose.model('User', userSchema);

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    
    const email = 'dhruval.b@ahduni.edu.in'; // upgrading this one!
    
    let user = await User.findOne({ email });
    if (!user) {
      console.log(`User ${email} not found.`);
      process.exit(1);
    }
    
    user.role = 'doctor';
    await user.save();
    console.log(`User ${email} is now a doctor.`);
    
    // Ensure profile exists
    const DoctorProfile = (await import('./models/DoctorProfile.js')).default;
    let profile = await DoctorProfile.findOne({ userId: user._id });
    if (!profile) {
      profile = new DoctorProfile({
        userId: user._id,
        name: user.name || 'Dr. Dhruval',
        specialization: 'General Physician',
        consultationFee: 500
      });
      await profile.save();
      console.log('Created doctor profile.');
    } else {
      console.log('Doctor profile already exists.');
    }

  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
run();
