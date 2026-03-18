import express from 'express';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import {
  getProfile,
  updateProfile,
  connectDoctor,
  getSlots,
  createAppointment,
  getAppointments,
  cancelAppointment,
  getRecords,
  getAnnouncements,
  getAppointmentHistory,
  searchDoctors,
} from '../controllers/patientController.js';

const router = express.Router();

// All patient routes require auth + patient role
router.use(authMiddleware, requireRole('patient'));

// Profile
router.get('/profile', getProfile);
router.put('/profile', upload.single('photo'), updateProfile);

// Connect doctor
router.post('/connect-doctor', connectDoctor);

// Search doctors
router.get('/search-doctors', searchDoctors);

// Slots
router.get('/slots/:doctorId', getSlots);

// Appointments
router.post('/appointments', createAppointment);
router.get('/appointments', getAppointments);
router.put('/appointments/:id/cancel', cancelAppointment);
router.get('/appointments/history', getAppointmentHistory);

// Records
router.get('/records', getRecords);

// Announcements
router.get('/announcements', getAnnouncements);

export default router;
