import express from 'express';
import {
  verifyAdminKey,
  getAllUsers,
  assignDoctor,
  revokeDoctor,
} from '../controllers/adminController.js';

const router = express.Router();

// All routes require the admin secret key header: x-admin-key
router.use(verifyAdminKey);

router.get('/users', getAllUsers);
router.post('/assign-doctor', assignDoctor);
router.post('/revoke-doctor', revokeDoctor);

export default router;
