import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { getChatHistory, uploadChatFile } from '../controllers/chatController.js';

const router = express.Router();

// All chat routes require auth (both doctor and patient can access)
router.use(authMiddleware);

// Chat history
router.get('/:participantId', getChatHistory);

// File upload
router.post('/upload', upload.single('file'), uploadChatFile);

export default router;
