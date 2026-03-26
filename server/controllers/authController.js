import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import PatientProfile from '../models/PatientProfile.js';

// POST /api/auth/register — Patient registration
export const registerPatient = async (req, res) => {
  try {
    const { firebaseUID, email, name, phone, dob, gender } = req.body;

    // Check if user already exists
    let existingUser = await User.findOne({ firebaseUID });
    if (existingUser) {
      return res.status(400).json({ error: 'User already registered' });
    }

    // Create user
    const user = await User.create({
      email,
      role: 'patient',
      firebaseUID,
      language: 'en',
    });

    // Create patient profile
    const patientProfile = await PatientProfile.create({
      userId: user._id,
      name,
      phone,
      dob: dob ? new Date(dob) : null,
      gender,
    });

    res.status(201).json({
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        firebaseUID: user.firebaseUID,
        profile: patientProfile,
        patientId: patientProfile.patientId,
        profileCompleted: true,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
};

// POST /api/auth/login — Email/Password login
export const loginUser = async (req, res) => {
  try {
    const { firebaseUID, email, name } = req.body;

    let user = await User.findOne({ firebaseUID });

    if (!user) {
      // First time login via Google might reach here
      // Create user if they don't exist
      return res.status(404).json({ error: 'User not found. Please register first.' });
    }

    // Get profile based on role
    let profile = null;
    let profileCompleted = false;

    if (user.role === 'doctor') {
      profile = await DoctorProfile.findOne({ userId: user._id });
      profileCompleted = profile?.profileCompleted || false;
    } else {
      profile = await PatientProfile.findOne({ userId: user._id }).populate('connectedDoctorId', 'name photo specialization consultationFee userId');
      profileCompleted = !!profile;
    }

    res.json({
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        firebaseUID: user.firebaseUID,
        language: user.language,
        darkMode: user.darkMode,
        profile,
        profileCompleted,
        connectedDoctorId: profile?.connectedDoctorId || null,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
};

// POST /api/auth/google — Google Auth
export const googleAuth = async (req, res) => {
  try {
    const { firebaseUID, email, name, photo } = req.body;

    let user = await User.findOne({ firebaseUID });

    if (!user) {
      // New user via Google — auto-register as patient
      user = await User.create({
        email,
        role: 'patient',
        firebaseUID,
        language: 'en',
      });

      // Create patient profile
      const patientProfile = await PatientProfile.create({
        userId: user._id,
        name: name || email.split('@')[0],
        photo,
      });

      return res.status(201).json({
        user: {
          _id: user._id,
          email: user.email,
          role: user.role,
          firebaseUID: user.firebaseUID,
          profile: patientProfile,
          profileCompleted: true,
          isNewUser: true,
        },
      });
    }

    // Existing user — fetch profile
    let profile = null;
    let profileCompleted = false;

    if (user.role === 'doctor') {
      profile = await DoctorProfile.findOne({ userId: user._id });
      profileCompleted = profile?.profileCompleted || false;
    } else {
      profile = await PatientProfile.findOne({ userId: user._id }).populate('connectedDoctorId', 'name photo specialization consultationFee userId');
      profileCompleted = !!profile;
    }

    res.json({
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        firebaseUID: user.firebaseUID,
        language: user.language,
        darkMode: user.darkMode,
        profile,
        profileCompleted,
        connectedDoctorId: profile?.connectedDoctorId || null,
      },
    });
  } catch (error) {
    console.error('Google auth error:', error);
    res.status(500).json({ error: 'Google authentication failed' });
  }
};

// POST /api/auth/logout
export const logoutUser = async (req, res) => {
  try {
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Logout failed' });
  }
};
