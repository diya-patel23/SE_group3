import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';

// Middleware: verify admin secret key
export const verifyAdminKey = (req, res, next) => {
  const key = req.headers['x-admin-key'];
  const expectedKey = process.env.ADMIN_SECRET_KEY || 'se-group3-admin-2026';
  if (!key || key !== expectedKey) {
    return res.status(403).json({ error: 'Forbidden: Invalid admin key.' });
  }
  next();
};

// GET /api/admin-x7k9m2/users — list all users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}, 'email role createdAt firebaseUID').sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
};

// POST /api/admin-x7k9m2/assign-doctor — promote a user to doctor
export const assignDoctor = async (req, res) => {
  try {
    const { email, name, specialization, consultationFee } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({
        error: `No registered user found with email: ${email}. They must sign up first.`,
      });
    }

    if (user.role === 'doctor') {
      return res.status(409).json({ error: `User ${email} is already a doctor.` });
    }

    // Promote role
    user.role = 'doctor';
    await user.save();

    // Create or update DoctorProfile
    let profile = await DoctorProfile.findOne({ userId: user._id });
    if (!profile) {
      profile = new DoctorProfile({
        userId: user._id,
        name: name || email.split('@')[0],
        specialization: specialization || 'General Physician',
        consultationFee: consultationFee ? Number(consultationFee) : 500,
        profileCompleted: false,
      });
      await profile.save();
    }

    res.json({
      success: true,
      message: `✅ ${email} has been promoted to doctor.`,
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
      },
      profile: {
        name: profile.name,
        specialization: profile.specialization,
        consultationFee: profile.consultationFee,
      },
    });
  } catch (error) {
    console.error('Assign doctor error:', error);
    res.status(500).json({ error: 'Failed to assign doctor role.' });
  }
};

// POST /api/admin-x7k9m2/revoke-doctor — demote doctor back to patient
export const revokeDoctor = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ error: `No user found with email: ${email}` });
    }
    if (user.role !== 'doctor') {
      return res.status(409).json({ error: `User ${email} is not a doctor.` });
    }

    user.role = 'patient';
    await user.save();

    res.json({
      success: true,
      message: `✅ ${email} has been reverted to patient.`,
    });
  } catch (error) {
    console.error('Revoke doctor error:', error);
    res.status(500).json({ error: 'Failed to revoke doctor role.' });
  }
};
