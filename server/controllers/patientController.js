import PatientProfile from '../models/PatientProfile.js';
import DoctorProfile from '../models/DoctorProfile.js';
import TimeSlot from '../models/TimeSlot.js';
import Appointment from '../models/Appointment.js';
import Record from '../models/Record.js';
import Announcement from '../models/Announcement.js';
import User from '../models/User.js';
import { uploadToCloudinary } from '../middleware/upload.js';
import { sendAppointmentCancelled } from '../utils/email.js';

// GET /api/patient/profile
export const getProfile = async (req, res) => {
  try {
    const profile = await PatientProfile.findOne({ userId: req.user._id })
      .populate('connectedDoctorId', 'name photo specialization consultationFee userId');
    res.json({ profile });
  } catch (error) {
    console.error('getProfile patient error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

// PUT /api/patient/profile
export const updateProfile = async (req, res) => {
  try {
    const updates = { ...req.body };

    if (req.file) {
      try {
        const result = await uploadToCloudinary(req.file.buffer, { folder: 'patient_photos' });
        updates.photo = result.secure_url;
      } catch (error) {
        console.error('Photo upload error:', error);
        return res.status(500).json({ error: 'Failed to upload photo' });
      }
    }

    // Map frontend field 'dateOfBirth' to backend 'dob'
    if (updates.dateOfBirth !== undefined) {
      updates.dob = updates.dateOfBirth === '' ? null : updates.dateOfBirth;
      delete updates.dateOfBirth;
    }

    // Ensure dob is not an empty string
    if (updates.dob === '') {
      updates.dob = null;
    }

    // Sanitize photo URL
    if (!updates.photo || updates.photo === '' || updates.photo === 'undefined' || updates.photo === 'null') {
      updates.photo = null;
    }

    // Sanitize Gender
    if (updates.gender === '') {
      updates.gender = null;
    }

    // Separation of concerns: Use $set carefully
    const allowedUpdates = ['name', 'phone', 'dob', 'gender', 'photo', 'bloodGroup', 'allergies', 'emergencyContact'];
    const filteredUpdates = {};
    Object.keys(updates).forEach(key => {
      if (allowedUpdates.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    });

    // Name fallback for validation
    if (!filteredUpdates.name || filteredUpdates.name.trim() === '') {
      filteredUpdates.name = req.user?.name || 'Patient';
    }

    const profile = await PatientProfile.findOneAndUpdate(
      { userId: req.user?._id },
      { $set: filteredUpdates },
      { new: true, upsert: true, runValidators: false }
    );

    res.json({ profile });
  } catch (error) {
    console.error('updateProfile error:', error);
    res.status(500).json({ error: 'Failed to save profile' });
  }
};

// POST /api/patient/connect-doctor
export const connectDoctor = async (req, res) => {
  try {
    const { inviteCode, doctorId } = req.body;
    let doctor = null;

    if (inviteCode) {
      doctor = await DoctorProfile.findOne({ inviteCode: inviteCode.toUpperCase() });
    } else if (doctorId) {
      doctor = await DoctorProfile.findById(doctorId);
    }

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found. Please check the invite code or ID.' });
    }

    const profile = await PatientProfile.findOneAndUpdate(
      { userId: req.user._id },
      { connectedDoctorId: doctor._id },
      { new: true, upsert: true }
    ).populate('connectedDoctorId', 'name photo specialization consultationFee userId');

    res.json({ profile, doctor });
  } catch (error) {
    console.error('connectDoctor error:', error);
    res.status(500).json({ error: 'Failed to connect to doctor' });
  }
};

// GET /api/patient/search-doctors
export const searchDoctors = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ doctors: [] });

    const doctors = await DoctorProfile.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { inviteCode: q.toUpperCase() },
      ],
      profileCompleted: true,
    }).select('name photo specialization consultationFee clinicName').limit(10);

    res.json({ doctors });
  } catch (error) {
    console.error('searchDoctors error:', error);
    res.status(500).json({ error: 'Failed to search doctors' });
  }
};

// GET /api/patient/slots/:doctorId
export const getSlots = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    const query = { doctorId, isBooked: false };
    if (date) {
      const d = new Date(date);
      query.date = {
        $gte: new Date(d.setHours(0, 0, 0, 0)),
        $lte: new Date(d.setHours(23, 59, 59, 999)),
      };
    }

    const slots = await TimeSlot.find(query).sort({ startTime: 1 });
    res.json({ slots });
  } catch (error) {
    console.error('getSlots error:', error);
    res.status(500).json({ error: 'Failed to fetch slots' });
  }
};

// POST /api/patient/appointments
export const createAppointment = async (req, res) => {
  try {
    const { slotId, consultationType, paymentId, razorpayOrderId } = req.body;
    let patientProfile = await PatientProfile.findOne({ userId: req.user._id });

    // Fallback: Create profile if missing
    if (!patientProfile && req.user.role === 'patient') {
      patientProfile = await PatientProfile.create({
        userId: req.user._id,
        name: req.user.email.split('@')[0],
      });
    }

    if (!patientProfile) {
      return res.status(404).json({ error: 'Patient profile not found' });
    }

    const slot = await TimeSlot.findById(slotId);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });
    if (slot.isBooked) return res.status(400).json({ error: 'Slot already booked' });

    slot.isBooked = true;
    slot.bookedByPatientId = patientProfile._id;
    await slot.save();

    const appointment = await Appointment.create({
      doctorId: slot.doctorId,
      patientId: patientProfile._id,
      slotId: slot._id,
      date: slot.date,
      time: `${slot.startTime} - ${slot.endTime}`,
      consultationType,
      fee: slot.fee,
      status: 'pending',
      paymentId,
      razorpayOrderId,
    });

    res.status(201).json({ appointment });
  } catch (error) {
    console.error('createAppointment error:', error);
    res.status(500).json({ error: 'Failed to create appointment' });
  }
};

// GET /api/patient/appointments
export const getAppointments = async (req, res) => {
  try {
    let patientProfile = await PatientProfile.findOne({ userId: req.user._id });
    if (!patientProfile && req.user.role === 'patient') {
      patientProfile = await PatientProfile.create({
        userId: req.user._id,
        name: req.user.email.split('@')[0],
      });
    }
    if (!patientProfile) return res.json({ appointments: [] });

    const { status } = req.query;
    const query = { patientId: patientProfile._id };
    if (status) query.status = status;

    const appointments = await Appointment.find(query)
      .populate({
        path: 'doctorId',
        select: 'name photo specialization',
      })
      .populate('slotId')
      .sort({ date: -1 });

    res.json({ appointments });
  } catch (error) {
    console.error('getAppointments error:', error);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
};

// PUT /api/patient/appointments/:id/cancel
export const cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });

    if (appointment.status !== 'confirmed') {
      return res.status(400).json({ error: 'Only confirmed appointments can be cancelled' });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    await TimeSlot.findByIdAndUpdate(appointment.slotId, {
      isBooked: false,
      bookedByPatientId: null,
    });

    const patientProfile = await PatientProfile.findById(appointment.patientId);
    const patientUser = await User.findById(patientProfile.userId);
    const doctorProfile = await DoctorProfile.findById(appointment.doctorId);

    if (patientUser?.email) {
      await sendAppointmentCancelled(patientUser.email, {
        doctorName: doctorProfile.name,
        date: appointment.date.toLocaleDateString(),
        time: appointment.time,
      });
    }

    res.json({ appointment, message: 'Appointment cancelled' });
  } catch (error) {
    console.error('cancelAppointment error:', error);
    res.status(500).json({ error: 'Failed to cancel appointment' });
  }
};

// GET /api/patient/appointments/history
export const getAppointmentHistory = async (req, res) => {
  try {
    let patientProfile = await PatientProfile.findOne({ userId: req.user._id });
    if (!patientProfile && req.user.role === 'patient') {
      patientProfile = await PatientProfile.create({
        userId: req.user._id,
        name: req.user.email.split('@')[0],
      });
    }
    if (!patientProfile) return res.json({ appointments: [] });

    const appointments = await Appointment.find({ patientId: patientProfile._id })
      .populate({
        path: 'doctorId',
        select: 'name photo specialization',
      })
      .sort({ date: -1 });

    res.json({ appointments });
  } catch (error) {
    console.error('getAppointmentHistory error:', error);
    res.status(500).json({ error: 'Failed to fetch appointment history' });
  }
};

// GET /api/patient/records
export const getRecords = async (req, res) => {
  try {
    let patientProfile = await PatientProfile.findOne({ userId: req.user._id });
    if (!patientProfile && req.user.role === 'patient') {
      patientProfile = await PatientProfile.create({
        userId: req.user._id,
        name: req.user.email.split('@')[0],
      });
    }
    if (!patientProfile) return res.json({ records: [] });

    const records = await Record.find({
      patientId: patientProfile._id,
      visibleToPatient: true,
    })
      .populate({
        path: 'doctorId',
        select: 'name photo specialization',
      })
      .sort({ recordedAt: -1 });

    res.json({ records });
  } catch (error) {
    console.error('getRecords error:', error);
    res.status(500).json({ error: 'Failed to fetch records' });
  }
};

// GET /api/patient/announcements
export const getAnnouncements = async (req, res) => {
  try {
    const patientProfile = await PatientProfile.findOne({ userId: req.user._id });
    if (!patientProfile?.connectedDoctorId) {
      return res.json({ announcements: [] });
    }

    const announcements = await Announcement.find({
      doctorId: patientProfile.connectedDoctorId,
      isActive: true,
    }).sort({ createdAt: -1 });

    res.json({ announcements });
  } catch (error) {
    console.error('getAnnouncements error:', error);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
};
