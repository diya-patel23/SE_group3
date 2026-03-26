import express from 'express';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import {
  getProfile,
  updateProfile,
  createProfile,
  getSlots,
  createSlot,
  deleteSlot,
  getAppointments,
  updateAppointmentStatus,
  getRecords,
  createRecord,
  updateRecordVisibility,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  getInviteCode,
  getAppointmentHistory,
  searchPatients,
  getSuggestions,
} from '../controllers/doctorController.js';

const router = express.Router();

// All doctor routes require auth + doctor role
router.use(authMiddleware, requireRole('doctor'));

// Profile
router.get('/profile', getProfile);
router.put('/profile', upload.single('photo'), updateProfile);
router.post('/profile', upload.single('photo'), createProfile);

// Slots
router.get('/slots', getSlots);
router.post('/slots', createSlot);
router.delete('/slots/:id', deleteSlot);

// Appointments
router.get('/appointments', getAppointments);
router.put('/appointments/:id/status', updateAppointmentStatus);
router.get('/appointments/history', getAppointmentHistory);

// Records
router.get('/records', getRecords);
router.post('/records', upload.array('reportFiles', 5), createRecord);
router.put('/records/:id/visibility', updateRecordVisibility);

// Announcements
router.get('/announcements', getAnnouncements);
router.post('/announcements', upload.array('mediaFiles', 5), createAnnouncement);
router.put('/announcements/:id', upload.array('mediaFiles', 5), updateAnnouncement);
router.delete('/announcements/:id', deleteAnnouncement);

// Invite code
router.get('/invite-code', getInviteCode);

// Search patients
router.get('/search-patients', searchPatients);

// Suggestions for auto-complete
router.get('/suggestions', getSuggestions);

export default router;
