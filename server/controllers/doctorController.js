import DoctorProfile from '../models/DoctorProfile.js';
import PatientProfile from '../models/PatientProfile.js';
import TimeSlot from '../models/TimeSlot.js';
import Appointment from '../models/Appointment.js';
import Record from '../models/Record.js';
import Announcement from '../models/Announcement.js';
import { uploadToCloudinary } from '../middleware/upload.js';
import { sendAppointmentConfirmation, sendAppointmentDeclined } from '../utils/email.js';
import Razorpay from 'razorpay';

let razorpay = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
} else {
  console.warn('Razorpay keys not configured — payment features will not work');
}

// GET /api/doctor/profile
export const getProfile = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    res.json({ profile });
  } catch (error) {
    console.error('getProfile doctor error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

// POST /api/doctor/profile — Create profile (first time)
export const createProfile = async (req, res) => {
  try {
    const { name, specialization, qualifications, experience, clinicName, clinicAddress, consultationFee, bio, availableDays, languagesSpoken } = req.body;
    
    let photoUrl = null;
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, { folder: 'doctor_photos' });
      photoUrl = result.secure_url;
    }

    const profileData = {
      userId: req.user._id,
      name,
      photo: photoUrl,
      specialization,
      qualifications,
      experience: Math.max(0, parseInt(experience) || 0),
      clinicName,
      clinicAddress,
      consultationFee: Math.max(0, parseFloat(consultationFee) || 0),
      bio,
      availableDays: Object.keys(req.body).includes('availableDays') ? JSON.parse(availableDays || '[]') : [],
      languagesSpoken: Object.keys(req.body).includes('languagesSpoken') ? JSON.parse(languagesSpoken || '[]') : [],
      profileCompleted: true,
    };

    const profile = await DoctorProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: profileData },
      { new: true, upsert: true }
    );

    res.status(201).json({ profile });
  } catch (error) {
    console.error('Create profile error:', error);
    res.status(500).json({ error: 'Failed to create profile' });
  }
};

// PUT /api/doctor/profile
export const updateProfile = async (req, res) => {
  try {
    const updates = { ...req.body };
    
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, { folder: 'doctor_photos' });
      updates.photo = result.secure_url;
    }

    if (updates.availableDays && typeof updates.availableDays === 'string') {
      updates.availableDays = JSON.parse(updates.availableDays);
    }
    if (updates.languagesSpoken && typeof updates.languagesSpoken === 'string') {
      updates.languagesSpoken = JSON.parse(updates.languagesSpoken);
    }
      updates.consultationFee = Math.max(0, parseFloat(updates.consultationFee) || 0);
    if (updates.experience !== undefined && updates.experience !== '') {
      updates.experience = Math.max(0, parseInt(updates.experience));
    }

    // Sanitize and fallback name
    if (!updates.name || updates.name.trim() === '') {
      updates.name = req.user.name || 'Doctor';
    }

    // Sanitize Gender
    if (updates.gender === '') {
      updates.gender = null;
    }

    const profile = await DoctorProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: updates },
      { new: true, upsert: true, runValidators: false }
    );

    res.json({ profile });
  } catch (error) {
    console.error('updateProfile doctor error:', error);
    res.status(500).json({ 
      error: 'Failed to update profile',
      details: error.message 
    });
  }
};

// GET /api/doctor/slots
export const getSlots = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const { startDate, endDate } = req.query;
    
    const query = { doctorId: profile._id };
    if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    const slots = await TimeSlot.find(query).sort({ date: 1, startTime: 1 });
    res.json({ slots });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch slots' });
  }
};

// POST /api/doctor/slots
export const createSlot = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const { date, startTime, endTime, fee } = req.body;

    const slot = await TimeSlot.create({
      doctorId: profile._id,
      date: new Date(date),
      startTime,
      endTime,
      fee: (fee !== undefined && fee !== '') ? Math.max(0, parseFloat(fee)) : profile.consultationFee,
    });

    res.status(201).json({ slot });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create slot' });
  }
};

// DELETE /api/doctor/slots/:id
export const deleteSlot = async (req, res) => {
  try {
    const slot = await TimeSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });
    if (slot.isBooked) return res.status(400).json({ error: 'Cannot delete a booked slot' });
    
    await TimeSlot.findByIdAndDelete(req.params.id);
    res.json({ message: 'Slot deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete slot' });
  }
};

// GET /api/doctor/appointments
export const getAppointments = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const { status, date } = req.query;
    
    const query = { doctorId: profile._id };
    if (status) query.status = status;
    if (date) {
      const d = new Date(date);
      query.date = {
        $gte: new Date(d.setHours(0, 0, 0, 0)),
        $lte: new Date(d.setHours(23, 59, 59, 999)),
      };
    }

    const appointments = await Appointment.find(query)
      .populate('patientId', 'name photo patientId')
      .populate('slotId')
      .sort({ date: -1, time: -1 });

    res.json({ appointments });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
};

// PUT /api/doctor/appointments/:id/status
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body; // 'confirmed' or 'declined'
    const appointment = await Appointment.findById(req.params.id)
      .populate('patientId')
      .populate('slotId');

    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });

    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const patientProfile = appointment.patientId;
    const patientUser = await (await import('../models/User.js')).default.findById(patientProfile.userId);

    appointment.status = status;
    if (status === 'confirmed') {
      appointment.confirmedAt = new Date();
    }
    await appointment.save();

    if (status === 'declined') {
      // Free the slot
      await TimeSlot.findByIdAndUpdate(appointment.slotId._id, {
        isBooked: false,
        bookedByPatientId: null,
      });

      // Auto-refund via Razorpay
      if (appointment.paymentId) {
        try {
          await razorpay.payments.refund(appointment.paymentId, {
            amount: appointment.fee * 100, // paise
          });
          
          // Update transaction
          const Transaction = (await import('../models/Transaction.js')).default;
          await Transaction.findOneAndUpdate(
            { appointmentId: appointment._id },
            { status: 'refunded' }
          );
        } catch (refundError) {
          console.error('Razorpay refund error:', refundError);
        }
      }

      // Send decline email
      if (patientUser?.email) {
        await sendAppointmentDeclined(patientUser.email, {
          doctorName: profile.name,
          date: appointment.date.toLocaleDateString(),
          time: appointment.time,
          fee: appointment.fee,
        });
      }
    } else if (status === 'confirmed') {
      // Send confirmation email
      if (patientUser?.email) {
        await sendAppointmentConfirmation(patientUser.email, {
          doctorName: profile.name,
          date: appointment.date.toLocaleDateString(),
          time: appointment.time,
          consultationType: appointment.consultationType,
          fee: appointment.fee,
        });
      }
    }

    res.json({ appointment });
  } catch (error) {
    console.error('Update appointment status error:', error);
    res.status(500).json({ error: 'Failed to update appointment status' });
  }
};

// GET /api/doctor/appointments/history
export const getAppointmentHistory = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const appointments = await Appointment.find({ doctorId: profile._id })
      .populate('patientId', 'name photo patientId')
      .populate('slotId')
      .sort({ date: -1 });

    res.json({ appointments });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch appointment history' });
  }
};

// GET /api/doctor/records
export const getRecords = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const { patientId, walkinName, search } = req.query;
    
    const query = { doctorId: profile._id };
    if (patientId) query.patientId = patientId;
    if (walkinName) {
      query.isRegisteredPatient = false;
      query.walkinPatientName = { $regex: `^${walkinName}$`, $options: 'i' };
    }

    let records = await Record.find(query)
      .populate('patientId', 'name photo patientId')
      .sort({ recordedAt: -1 });

    if (search) {
      const searchLower = search.toLowerCase();
      const includeIssues = req.query.includeIssues === 'true';
      records = records.filter(r => {
        const patientName = r.isRegisteredPatient ? r.patientId?.name : r.walkinPatientName;
        const nameMatch = patientName?.toLowerCase().includes(searchLower);
        if (includeIssues) {
          return nameMatch || r.issueOrProblem?.toLowerCase().includes(searchLower);
        }
        return nameMatch;
      });
    }

    res.json({ records });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch records' });
  }
};

// POST /api/doctor/records
export const createRecord = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const { patientId, walkinPatientName, issueOrProblem, prescriptionText, recordedAt, visibleToPatient } = req.body;

    let reportFileUrls = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await uploadToCloudinary(file.buffer, { folder: 'records' });
        reportFileUrls.push(result.secure_url);
      }
    }

    const isRegistered = !!patientId;

    const recordData = {
      doctorId: profile._id,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
      issueOrProblem,
      reportFiles: reportFileUrls,
      prescriptionText,
      isRegisteredPatient: isRegistered,
    };

    if (isRegistered) {
      recordData.patientId = patientId;
      recordData.visibleToPatient = visibleToPatient === 'true' || visibleToPatient === true;
    } else {
      recordData.walkinPatientName = walkinPatientName || 'Walk-in Patient';
      recordData.visibleToPatient = false;
    }

    const record = await Record.create(recordData);

    const populated = await Record.findById(record._id)
      .populate('patientId', 'name photo patientId');

    res.status(201).json({ record: populated });
  } catch (error) {
    console.error('Create record error:', error);
    res.status(500).json({ error: 'Failed to create record' });
  }
};

// PUT /api/doctor/records/:id/visibility
export const updateRecordVisibility = async (req, res) => {
  try {
    const { visibleToPatient } = req.body;
    const record = await Record.findByIdAndUpdate(
      req.params.id,
      { visibleToPatient },
      { new: true }
    );
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json({ record });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update record visibility' });
  }
};

// GET /api/doctor/announcements
export const getAnnouncements = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const announcements = await Announcement.find({ doctorId: profile._id })
      .sort({ createdAt: -1 });
    res.json({ announcements });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
};

// POST /api/doctor/announcements
export const createAnnouncement = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const { message } = req.body;

    let mediaFileUrls = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await uploadToCloudinary(file.buffer, { folder: 'announcements' });
        mediaFileUrls.push(result.secure_url);
      }
    }

    const announcement = await Announcement.create({
      doctorId: profile._id,
      message,
      mediaFiles: mediaFileUrls,
    });

    res.status(201).json({ announcement });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create announcement' });
  }
};

// PUT /api/doctor/announcements/:id
export const updateAnnouncement = async (req, res) => {
  try {
    const updates = { ...req.body };

    if (req.files && req.files.length > 0) {
      const urls = [];
      for (const file of req.files) {
        const result = await uploadToCloudinary(file.buffer, { folder: 'announcements' });
        urls.push(result.secure_url);
      }
      updates.mediaFiles = urls;
    }

    const announcement = await Announcement.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });
    res.json({ announcement });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update announcement' });
  }
};

// DELETE /api/doctor/announcements/:id
export const deleteAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findByIdAndDelete(req.params.id);
    if (!announcement) return res.status(404).json({ error: 'Announcement not found' });
    res.json({ message: 'Announcement deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete announcement' });
  }
};

// GET /api/doctor/invite-code
export const getInviteCode = async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const { regenerate } = req.query;

    if (regenerate === 'true') {
      await profile.regenerateInviteCode();
    }

    res.json({ inviteCode: profile.inviteCode });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get invite code' });
  }
};

// GET /api/doctor/search-patients
export const searchPatients = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ patients: [] });

    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    const patients = await PatientProfile.find({
      connectedDoctorId: profile._id,
      name: { $regex: q, $options: 'i' },
    }).limit(10);

    // Also find matching walk-in patient names from records
    const walkinRecords = await Record.find({
      doctorId: profile._id,
      isRegisteredPatient: false,
      walkinPatientName: { $regex: q, $options: 'i' },
    }).distinct('walkinPatientName');

    const walkinPatients = walkinRecords.map(name => ({
      _id: `walkin_${name}`,
      name,
      isWalkin: true,
    }));

    res.json({ patients: [...patients, ...walkinPatients] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to search patients' });
  }
};

// GET /api/doctor/suggestions
export const getSuggestions = async (req, res) => {
  try {
    const { field, q } = req.query;
    if (!q || !field) return res.json({ suggestions: [] });

    const profile = await DoctorProfile.findOne({ userId: req.user._id });
    let suggestions = [];

    if (field === 'issue') {
      suggestions = await Record.find({
        doctorId: profile._id,
        issueOrProblem: { $regex: q, $options: 'i' },
      }).distinct('issueOrProblem');
    } else if (field === 'walkinName') {
      suggestions = await Record.find({
        doctorId: profile._id,
        isRegisteredPatient: false,
        walkinPatientName: { $regex: q, $options: 'i' },
      }).distinct('walkinPatientName');
    }

    res.json({ suggestions: suggestions.slice(0, 10) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
};
