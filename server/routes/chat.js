import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { getChatHistory, uploadChatFile, getChatPatients, getChatEligibility, downloadChatFile } from '../controllers/chatController.js';

const router = express.Router();

// All chat routes require auth (both doctor and patient can access)
router.use(authMiddleware);

// Chat patients list (for doctor sidebar) — must be before /:participantId
router.get('/patients', getChatPatients);

// Chat eligibility check (for patient)
router.get('/eligibility', getChatEligibility);

// File download proxy — must be before /:participantId
router.get('/download', downloadChatFile);

// Chat history
router.get('/:participantId', getChatHistory);

// File upload
router.post('/upload', upload.single('file'), uploadChatFile);

export default router;
