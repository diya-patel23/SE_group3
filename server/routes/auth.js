import express from 'express';
import {
  registerPatient,
  loginUser,
  googleAuth,
  logoutUser,
} from '../controllers/authController.js';

const router = express.Router();

router.post('/register', registerPatient);
router.post('/login', loginUser);
router.post('/google', googleAuth);
router.post('/logout', logoutUser);

export default router;
