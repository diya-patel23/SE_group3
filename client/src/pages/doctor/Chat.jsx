import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import socket, { connectSocket, getChatRoomId } from '../../services/socket';
import { FiMessageCircle, FiSend, FiPaperclip, FiCheck, FiCheckCircle, FiUser, FiClock, FiDownload, FiFileText, FiChevronLeft, FiChevronRight } from 'react-icons/fi';

const DoctorChat = () => {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [onlineStatus, setOnlineStatus] = useState(false);
  const [showPatientList, setShowPatientList] = useState(true);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  const currentUserId = userProfile?._id;

  useEffect(() => {
    fetchChatPatients();
    if (currentUserId) {
      connectSocket(currentUserId);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!selectedPatient || !currentUserId) return;

    const patientUserId = selectedPatient.userId;
    const roomId = getChatRoomId(currentUserId, patientUserId);

    loadChatHistory(patientUserId);
    socket.emit('join_room', roomId);
    socket.emit('check_online', patientUserId);

    const handleMessage = (msg) => {
      setMessages(prev => {
        if (prev.find(m => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    };
    const handleTyping = () => setIsTyping(true);
    const handleStopTyping = () => setIsTyping(false);
    const handleOnline = ({ userId, online }) => {
      if (userId === patientUserId) setOnlineStatus(online);
    };
    const handleRead = () => {
      setMessages(prev => prev.map(m => ({ ...m, read: true })));
    };

    socket.on('receive_message', handleMessage);
    socket.on('typing', handleTyping);
    socket.on('stop_typing', handleStopTyping);
    socket.on('online_status', handleOnline);
    socket.on('messages_read', handleRead);

    return () => {
      socket.off('receive_message', handleMessage);
      socket.off('typing', handleTyping);
      socket.off('stop_typing', handleStopTyping);
      socket.off('online_status', handleOnline);
      socket.off('messages_read', handleRead);
    };
  }, [selectedPatient, currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchChatPatients = async () => {
    try {
      const { data } = await api.get('/chat/patients');
      setPatients(data.patients || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const loadChatHistory = async (patientUserId) => {
    try {
      const { data } = await api.get(`/chat/${patientUserId}`);
      setMessages(data.chat?.messages || []);
      socket.emit('mark_read', {
        participantIds: [currentUserId, patientUserId],
        readerId: currentUserId,
      });
    } catch (err) { console.error(err); }
  };

  const sendMessage = () => {
    if (!newMessage.trim() || !selectedPatient) return;
    const patientUserId = selectedPatient.userId;
    const roomId = getChatRoomId(currentUserId, patientUserId);

    socket.emit('send_message', {
      roomId,
      senderId: currentUserId,
      senderRole: 'doctor',
      messageType: 'text',
      content: newMessage.trim(),
      participantIds: [currentUserId, patientUserId],
    });
    setNewMessage('');
    socket.emit('stop_typing', { roomId, userId: currentUserId });
  };

  const handleTypingInput = (e) => {
    setNewMessage(e.target.value);
    if (!selectedPatient) return;
    const roomId = getChatRoomId(currentUserId, selectedPatient.userId);
    socket.emit('typing', { roomId, userId: currentUserId });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { roomId, userId: currentUserId });
    }, 1000);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedPatient) return;

    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    const isImage = file.type.startsWith('image/');
    const isWord = file.type.includes('word') || 
                   file.name.endsWith('.doc') || 
                   file.name.endsWith('.docx');
    
    if (!isImage && !allowedTypes.includes(file.type) && !isWord) {
      // Allow it anyway but show a warning? No, let's keep restriction but fix the check
      const fileName = file.name.toLowerCase();
      const isActuallyAllowed = fileName.endsWith('.pdf') || fileName.endsWith('.doc') || fileName.endsWith('.docx') || isImage;
      
      if (!isActuallyAllowed) {
        alert('Invalid file type. Only PDF, Word documents, and images are allowed.');
        return;
      }
    }

    const formData = new FormData();
    formData.append('file', file);

    // Reset input so the same file can be re-uploaded if needed
    e.target.value = '';

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const { data } = await api.post('/chat/upload', formData, { 
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });

      const patientUserId = selectedPatient.userId;
      const roomId = getChatRoomId(currentUserId, patientUserId);

      socket.emit('send_message', {
        roomId,
        senderId: currentUserId,
        senderRole: 'doctor',
        messageType: isImage ? 'image' : 'file',
        content: '',
        fileUrl: data.fileUrl,
        fileName: data.fileName,
        fileSize: data.fileSize,
        participantIds: [currentUserId, patientUserId],
      });
    } catch (err) { 
      console.error(err);
      alert('Failed to upload file. Please try again.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDownload = async (url, fileName) => {
    if (!url) return;
    try {
      // Use our backend proxy to fetch the file — avoids Cloudinary 401 errors
      const response = await api.get('/chat/download', {
        params: { url, filename: fileName },
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName || 'download';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Download error:', err);
      // Fallback: open in new tab
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const formatTime = (ts) => new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  const selectPatient = (patient) => {
    setSelectedPatient(patient);
    setMessages([]);
    setIsTyping(false);
    setOnlineStatus(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--color-primary)]"></div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-200px)] card overflow-hidden relative">
      {/* Exterior Toggle Button */}
      <button
        onClick={() => setShowPatientList(!showPatientList)}
        className={`absolute z-20 top-4 transition-all duration-300 flex items-center justify-center w-6 h-12 bg-white dark:bg-[var(--color-dark-card)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-r-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 text-[var(--color-text-secondary)]`}
        style={{ left: showPatientList ? '280px' : '0' }}
        title={showPatientList ? 'Hide List' : 'Show List'}
      >
        {showPatientList ? <FiChevronLeft className="w-4 h-4" /> : <FiChevronRight className="w-4 h-4" />}
      </button>

      {/* Left Sidebar: Patient List */}
      <div className={`${showPatientList ? 'w-[280px]' : 'w-0 overflow-hidden'} border-r border-[var(--color-border)] dark:border-[var(--color-dark-border)] flex flex-col transition-all duration-300 bg-white dark:bg-[var(--color-dark-card)]`}>
        <div className="p-4 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
          <h3 className="font-semibold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] truncate">{t('doctor.chatPatients') || 'Patients'}</h3>
        </div>
        <div className="flex-1 overflow-y-auto">
          {patients.length === 0 ? (
            <div className="p-4 text-center text-sm text-[var(--color-text-secondary)]">
              {t('common.noData')}
            </div>
          ) : (
            patients.map((patient) => (
              <button
                key={patient._id}
                onClick={() => selectPatient(patient)}
                className={`w-full text-left flex items-center gap-3 px-4 py-3 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] transition-colors ${
                  selectedPatient?._id === patient._id
                    ? 'bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)]'
                    : 'hover:bg-[var(--color-bg)] dark:hover:bg-[var(--color-dark-bg)]'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white font-bold flex-shrink-0">
                  {patient.photo ? (
                    <img src={patient.photo} alt={patient.name} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    patient.name?.charAt(0) || 'P'
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] truncate">
                    {patient.name}
                  </p>
                  <p className="text-[10px] text-[var(--color-text-secondary)] flex items-center gap-1">
                    <FiClock className="w-3 h-3" />
                    Expires: {new Date(patient.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right Panel: Chat Window */}
      <div className="flex-1 flex flex-col">
        {!selectedPatient ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <FiMessageCircle className="w-16 h-16 text-[var(--color-text-secondary)] mb-4 opacity-20" />
            <p className="text-sm text-[var(--color-text-secondary)]">Select a patient to start chatting</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] flex items-center justify-between bg-white dark:bg-[var(--color-dark-card)]">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white font-bold">
                    {selectedPatient.photo ? (
                      <img src={selectedPatient.photo} alt={selectedPatient.name} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      selectedPatient.name?.charAt(0) || 'P'
                    )}
                  </div>
                  {/* Online Dot */}
                  <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-[var(--color-dark-card)] ${onlineStatus ? 'bg-green-500' : 'bg-gray-400'}`} />
                </div>
                <div>
                  <p className="font-medium text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{selectedPatient.name}</p>
                  <p className="text-[10px] text-[var(--color-text-secondary)]">
                    {isTyping ? t('common.typing') : (onlineStatus ? t('common.online') : t('common.offline'))}
                  </p>
                </div>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)]">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <FiMessageCircle className="w-12 h-12 text-[var(--color-text-secondary)] mx-auto mb-3 opacity-20" />
                  <p className="text-sm text-[var(--color-text-secondary)]">{t('common.noMessages')}</p>
                </div>
              ) : (
                messages.map((msg, i) => {
                  const isMine = String(msg.senderId) === String(currentUserId);
                  return (
                    <div key={msg._id || i} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      {/* File: standalone card */}
                      {msg.messageType === 'file' && msg.fileUrl ? (
                        <div className="max-w-[75%]">
                          <div
                            className={`flex items-center gap-3 px-3 py-3 rounded-2xl border shadow-sm cursor-pointer transition-all hover:shadow-md ${
                              isMine
                                ? 'bg-[var(--color-primary)] border-[var(--color-primary)] rounded-br-md'
                                : 'bg-white dark:bg-[var(--color-dark-card)] border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-bl-md'
                            }`}
                            onClick={() => handleDownload(msg.fileUrl, msg.fileName)}
                          >
                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${isMine ? 'bg-white/20' : 'bg-[var(--color-primary)]'}`}>
                              <FiFileText className="w-5 h-5 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-semibold truncate leading-tight ${isMine ? 'text-white' : 'text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]'}`}>
                                {msg.fileName || 'File'}
                              </p>
                              {msg.fileSize && (
                                <p className={`text-xs mt-0.5 ${isMine ? 'text-white/75' : 'text-[var(--color-text-secondary)]'}`}>
                                  {msg.fileSize}
                                </p>
                              )}
                            </div>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDownload(msg.fileUrl, msg.fileName); }}
                              className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                                isMine
                                  ? 'bg-white/20 hover:bg-white/40 text-white'
                                  : 'bg-[var(--color-primary)] hover:opacity-80 text-white shadow-sm'
                              }`}
                              title="Download"
                            >
                              <FiDownload className="w-4 h-4" />
                            </button>
                          </div>
                          <div className={`flex items-center gap-1 mt-1 px-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                            <span className="text-[10px] text-[var(--color-text-secondary)]">
                              {formatTime(msg.createdAt || msg.timestamp)}
                            </span>
                            {isMine && (
                              msg.read
                                ? <FiCheckCircle className="w-3 h-3 text-[var(--color-primary)]" />
                                : <FiCheck className="w-3 h-3 text-[var(--color-text-secondary)]" />
                            )}
                          </div>
                        </div>
                      ) : (
                        /* Text / image bubble */
                        <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl ${
                          isMine
                            ? 'bg-[var(--color-primary)] text-white rounded-br-md'
                            : 'bg-white dark:bg-[var(--color-dark-card)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-bl-md'
                        }`}>
                          {msg.messageType === 'image' && msg.fileUrl && (
                            <img src={msg.fileUrl} alt="Shared" className="rounded-lg max-w-full mb-1 max-h-48 object-cover" />
                          )}
                          {msg.content && <p className="text-sm whitespace-pre-wrap">{msg.content}</p>}
                          <div className={`flex items-center gap-1 mt-1 ${isMine ? 'justify-end' : ''}`}>
                            <span className={`text-[10px] ${isMine ? 'text-white/60' : 'text-[var(--color-text-secondary)]'}`}>
                              {formatTime(msg.createdAt || msg.timestamp)}
                            </span>
                            {isMine && (
                              msg.read
                                ? <FiCheckCircle className="w-3 h-3 text-white/80" />
                                : <FiCheck className="w-3 h-3 text-white/60" />
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="px-4 py-2.5 rounded-2xl bg-white dark:bg-[var(--color-dark-card)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-[var(--color-text-secondary)] rounded-full animate-bounce"></span>
                      <span className="w-2 h-2 bg-[var(--color-text-secondary)] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                      <span className="w-2 h-2 bg-[var(--color-text-secondary)] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Input */}
            <div className="p-4 border-t border-[var(--color-border)] dark:border-[var(--color-dark-border)] relative">
              {/* Progress Bar */}
              {isUploading && (
                <div className="absolute top-0 left-0 w-full h-1 bg-gray-100 dark:bg-gray-800">
                  <div 
                    className="h-full bg-[var(--color-primary)] transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
              
              <div className="flex items-center gap-2">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*,.pdf,.doc,.docx" />
                <button onClick={() => fileInputRef.current?.click()}
                  className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors">
                  <FiPaperclip className="w-5 h-5 text-[var(--color-text-secondary)]" />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={handleTypingInput}
                  onKeyPress={handleKeyPress}
                  placeholder={t('common.typeMessage')}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]"
                />
                <button onClick={sendMessage} disabled={!newMessage.trim()}
                  className="p-2.5 rounded-xl bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] transition-colors disabled:opacity-50">
                  <FiSend className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DoctorChat;
