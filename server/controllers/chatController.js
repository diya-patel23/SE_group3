import Chat from '../models/Chat.js';
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import PatientProfile from '../models/PatientProfile.js';
import User from '../models/User.js';
import { uploadToCloudinary } from '../middleware/upload.js';

// GET /api/chat/:participantId — fetch chat history between current user and participant
export const getChatHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const { participantId } = req.params;

    let chat = await Chat.findOne({
      participants: { $all: [userId, participantId] },
    });

    if (!chat) {
      chat = await Chat.create({
        participants: [userId, participantId],
        messages: [],
      });
    }

    res.json({ chat });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
};

// POST /api/chat/upload — upload file/image to Cloudinary
export const uploadChatFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const result = await uploadToCloudinary(req.file.buffer, {
      folder: 'chat_files',
      resource_type: 'auto',
    });

    const fileSizeBytes = req.file.size;
    let fileSize;
    if (fileSizeBytes >= 1024 * 1024) {
      fileSize = `${(fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`;
    } else {
      fileSize = `${(fileSizeBytes / 1024).toFixed(1)} KB`;
    }

    res.json({
      fileUrl: result.secure_url,
      fileName: req.file.originalname,
      fileSize,
    });
  } catch (error) {
    console.error('Chat file upload error:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
};

// GET /api/chat/patients — get patients with active chat access (for doctor sidebar)
export const getChatPatients = async (req, res) => {
  try {
    const doctorProfile = await DoctorProfile.findOne({ userId: req.user._id });
    if (!doctorProfile) return res.json({ patients: [] });

    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Find appointments confirmed (or scheduled for) within the last 7 days
    const appointments = await Appointment.find({
      doctorId: doctorProfile._id,
      status: 'confirmed',
      $or: [
        { confirmedAt: { $gte: oneWeekAgo } },
        { date: { $gte: oneWeekAgo } }
      ]
    }).populate('patientId', 'name photo userId');

    // Deduplicate by patient, keep most recent
    const patientMap = new Map();
    for (const apt of appointments) {
      if (apt.patientId && !patientMap.has(apt.patientId._id.toString())) {
        patientMap.set(apt.patientId._id.toString(), {
          _id: apt.patientId._id,
          name: apt.patientId.name,
          photo: apt.patientId.photo,
          userId: apt.patientId.userId,
          confirmedAt: apt.confirmedAt || apt.date,
          expiresAt: new Date((apt.confirmedAt || apt.date).getTime() + 7 * 24 * 60 * 60 * 1000),
        });
      }
    }

    res.json({ patients: [...patientMap.values()] });
  } catch (error) {
    console.error('Get chat patients error:', error);
    res.status(500).json({ error: 'Failed to fetch chat patients' });
  }
};

// GET /api/chat/eligibility — check if patient has active chat access
export const getChatEligibility = async (req, res) => {
  try {
    const patientProfile = await PatientProfile.findOne({ userId: req.user._id });
    if (!patientProfile || !patientProfile.connectedDoctorId) {
      return res.json({ eligible: false, reason: 'Not connected to a doctor' });
    }

    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const appointment = await Appointment.findOne({
      patientId: patientProfile._id,
      status: 'confirmed',
      $or: [
        { confirmedAt: { $gte: oneWeekAgo } },
        { date: { $gte: oneWeekAgo } }
      ]
    }).sort({ confirmedAt: -1, date: -1 });

    if (!appointment) {
      return res.json({ eligible: false, reason: 'No confirmed appointment within the last 7 days' });
    }

    const refDate = appointment.confirmedAt || appointment.date;
    const expiresAt = new Date(refDate.getTime() + 7 * 24 * 60 * 60 * 1000);

    res.json({
      eligible: true,
      expiresAt,
      confirmedAt: refDate,
    });
  } catch (error) {
    console.error('Chat eligibility error:', error);
    res.status(500).json({ error: 'Failed to check chat eligibility' });
  }
};
