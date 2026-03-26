import Chat from '../models/Chat.js';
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
