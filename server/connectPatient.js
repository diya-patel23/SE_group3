import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    
    const User = (await import('./models/User.js')).default;
    const DoctorProfile = (await import('./models/DoctorProfile.js')).default;
    const PatientProfile = (await import('./models/PatientProfile.js')).default;

    // Doctor
    const docUser = await User.findOne({ email: 'dhruval.b@ahduni.edu.in' });
    const doctor = await DoctorProfile.findOne({ userId: docUser._id });

    // Patient
    const patUser = await User.findOne({ email: 'diya.p6@ahduni.edu.in' });
    let patient = await PatientProfile.findOne({ userId: patUser._id });

    if (!patient) {
      patient = new PatientProfile({
        userId: patUser._id,
        name: patUser.name || 'Diya Patel',
        phone: '1234567890',
        dob: new Date('2000-01-01'),
        gender: 'Female',
        connectedDoctorId: doctor._id
      });
      await patient.save();
      console.log('Created patient profile and connected strictly.');
    } else {
      patient.connectedDoctorId = doctor._id;
      await patient.save();
      console.log('Connected existing patient profile to doctor.');
    }

  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}
run();
