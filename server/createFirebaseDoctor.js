import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || 'AIzaSyDhmX5ZJsSvrvh79WYTEhN1GDaWW-O1Swk',
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || 'clinic-management-system-ca48b.firebaseapp.com',
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'clinic-management-system-ca48b',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const userSchema = new mongoose.Schema({
  email: { type: String, required: true },
  role: { type: String, enum: ['patient', 'doctor', 'admin'] },
  name: { type: String },
  firebaseUID: { type: String }
}, { strict: false });

const User = mongoose.model('User', userSchema);
const DoctorProfile = (await import('./models/DoctorProfile.js')).default;

async function run() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    
    const email = 'dr.smith@test.com';
    const password = 'Password@123';
    
    // 1. Create in Firebase
    console.log('Creating Firebase Auth user...');
    let userCredential;
    try {
      userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log('Created Firebase User:', userCredential.user.uid);
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') {
        console.log('Email already exists in Firebase. We will use the existing DB user.');
      } else {
        throw e;
      }
    }
    
    // 2. Create in MongoDB
    console.log('Updating MongoDB...');
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({
        email,
        name: 'Dr. Smith',
        role: 'doctor',
        firebaseUID: userCredential ? userCredential.user.uid : 'unknown'
      });
      await user.save();
    } else {
      user.role = 'doctor';
      await user.save();
    }
    
    // 3. Create DoctorProfile
    let profile = await DoctorProfile.findOne({ userId: user._id });
    if (!profile) {
      profile = new DoctorProfile({
        userId: user._id,
        name: 'Dr. Smith',
        specialization: 'General Cardiology',
        consultationFee: 750
      });
      await profile.save();
    }
    
    console.log('========================================');
    console.log('SUCCESS! NEW DOCTOR ACCOUNT CREATED:');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log('========================================');
  } catch (err) {
    console.error('Script Error:', err);
  } finally {
    process.exit(0);
  }
}
run();
