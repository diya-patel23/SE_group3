import Chat from '../models/Chat.js';
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import PatientProfile from '../models/PatientProfile.js';
import User from '../models/User.js';
import { uploadToCloudinary } from '../middleware/upload.js';
import https from 'https';
import http from 'http';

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

    // Server-side file type validation
    const allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp'
    ];

    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ 
        error: 'Invalid file type. Only PDF, Word documents, and images are allowed.' 
      });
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

// GET /api/chat/download — proxy download a file from Cloudinary (bypasses 401)
export const downloadChatFile = async (req, res) => {
  try {
    const { url, filename } = req.query;
    if (!url) return res.status(400).json({ error: 'No URL provided' });

    // Only allow Cloudinary URLs for security
    if (!url.includes('cloudinary.com')) {
      return res.status(400).json({ error: 'Invalid URL' });
    }

    // Extract public_id and resource_type from URL to generate a signed URL
    // Pattern: .../res.cloudinary.com/<cloud_name>/<res_type>/<type>/v<version>/<public_id>
    const urlParts = url.split('/');
    const uploadIndex = urlParts.indexOf('upload');
    
    let signedUrl = url;
    if (uploadIndex !== -1 && uploadIndex > 0) {
      const resourceType = urlParts[uploadIndex - 1]; // e.g. 'image', 'raw'
      
      // Public ID is everything after the version (v1234567) or after 'upload'
      let publicIdWithExt = urlParts.slice(uploadIndex + 1).join('/');
      // Remove version if present (starts with 'v' followed by digits)
      if (publicIdWithExt.match(/^v\d+\//)) {
        publicIdWithExt = publicIdWithExt.replace(/^v\d+\//, '');
      }
      
      // Remove extension for public_id
      const publicId = publicIdWithExt.replace(/\.[^/.]+$/, '');

      // Generate signed URL
      signedUrl = cloudinary.url(publicId, {
        sign_url: true,
        resource_type: resourceType,
        secure: true
      });
    }

    const safeFilename = (filename || 'download').replace(/[^a-zA-Z0-9._\-]/g, '_');

    const downloadWithRedirect = (targetUrl, depth = 0) => {
      if (depth > 5) return res.status(500).json({ error: 'Too many redirects' });
      
      const protocol = targetUrl.startsWith('https') ? https : http;
      protocol.get(targetUrl, (fileStream) => {
        // Handle Redirects (301, 302, 307, 308)
        if ([301, 302, 307, 308].includes(fileStream.statusCode) && fileStream.headers.location) {
          return downloadWithRedirect(fileStream.headers.location, depth + 1);
        }

        if (fileStream.statusCode === 401 || fileStream.statusCode === 403) {
          return res.status(403).json({ error: 'File access denied' });
        }

        if (fileStream.statusCode >= 400) {
          return res.status(fileStream.statusCode).json({ error: `Cloudinary returned error: ${fileStream.statusCode}` });
        }

        res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
        res.setHeader('Content-Type', fileStream.headers['content-type'] || 'application/octet-stream');
        if (fileStream.headers['content-length']) {
          res.setHeader('Content-Length', fileStream.headers['content-length']);
        }
        fileStream.pipe(res);
      }).on('error', (err) => {
        console.error('Proxy download error:', err);
        res.status(500).json({ error: 'Failed to download file' });
      });
    };

    downloadWithRedirect(signedUrl);
  } catch (error) {
    console.error('Download proxy error:', error);
    res.status(500).json({ error: 'Failed to download file' });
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
