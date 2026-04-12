import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import doctorRoutes from './routes/doctor.js';
import patientRoutes from './routes/patient.js';
import paymentRoutes from './routes/payment.js';
import chatRoutes from './routes/chat.js';
import adminRoutes from './routes/admin.js';
import Chat from './models/Chat.js';


const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 5000;

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: true, // Allow all origins in dev for multi-device support
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10000,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin-x7k9m2', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Track online users
const onlineUsers = new Map();

// Socket.io events
io.on('connection', (socket) => {
  // User comes online
  socket.on('user_online', (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('online_status', { userId, online: true });
  });

  // Join a chat room
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
  });

  // Send message
  socket.on('send_message', async (data) => {
    const { roomId, senderId, senderRole, messageType, content, fileUrl, fileName, fileSize, participantIds } = data;

    const message = {
      senderId,
      senderRole,
      messageType: messageType || 'text',
      content: content || '',
      fileUrl: fileUrl || null,
      fileName: fileName || null,
      fileSize: fileSize || null,
      timestamp: new Date(),
      read: false,
    };

    try {
      // Save to DB
      const chat = await Chat.findOneAndUpdate(
        { participants: { $all: participantIds } },
        {
          $push: { messages: message },
          $set: { lastMessageAt: new Date() },
          $setOnInsert: { participants: participantIds },
        },
        { new: true, upsert: true }
      );

      const savedMessage = chat.messages[chat.messages.length - 1];

      // Emit to room
      io.to(roomId).emit('receive_message', {
        ...savedMessage.toObject(),
        roomId,
      });
    } catch (error) {
      console.error('Send message error:', error);
      socket.emit('message_error', { error: 'Failed to send message' });
    }
  });

  // Typing indicators
  socket.on('typing', ({ roomId, userId }) => {
    socket.to(roomId).emit('typing', { userId });
  });

  socket.on('stop_typing', ({ roomId, userId }) => {
    socket.to(roomId).emit('stop_typing', { userId });
  });

  // Check online status of a specific user
  socket.on('check_online', (targetUserId) => {
    const isOnline = onlineUsers.has(targetUserId);
    socket.emit('online_status', { userId: targetUserId, online: isOnline });
  });

  // Mark messages as read
  socket.on('mark_read', async ({ participantIds, readerId }) => {
    try {
      await Chat.findOneAndUpdate(
        { participants: { $all: participantIds } },
        { $set: { 'messages.$[elem].read': true } },
        { arrayFilters: [{ 'elem.senderId': { $ne: readerId }, 'elem.read': false }] }
      );

      // Notify the other participant
      const otherParticipant = participantIds.find(id => id !== readerId);
      const otherSocketId = onlineUsers.get(otherParticipant);
      if (otherSocketId) {
        io.to(otherSocketId).emit('messages_read', { readerId });
      }
    } catch (error) {
      console.error('Mark read error:', error);
    }
  });

  // Disconnect
  socket.on('disconnect', () => {
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        io.emit('online_status', { userId, online: false });
        break;
      }
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
