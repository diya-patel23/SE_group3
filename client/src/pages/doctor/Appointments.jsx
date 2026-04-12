import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import socket, { connectSocket, getChatRoomId } from '../../services/socket';
import { FiPlus, FiCheck, FiX, FiChevronLeft, FiChevronRight, FiSend, FiPaperclip, FiMessageCircle, FiCheckCircle, FiClock, FiVideo } from 'react-icons/fi';

const Appointments = () => {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const [slots, setSlots] = useState([]);
  const [requests, setRequests] = useState([]);
  const [confirmedVideoApts, setConfirmedVideoApts] = useState([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [slotForm, setSlotForm] = useState({ date: '', startTime: '', endTime: '', fee: '' });
  const [loading, setLoading] = useState(false);
  // Chat state
  const [chatPatients, setChatPatients] = useState([]);
  const [selectedChatPatient, setSelectedChatPatient] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [onlineStatus, setOnlineStatus] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  const currentUserId = userProfile?._id;

  const getWeekDates = () => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  };

  const weekDates = getWeekDates();
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  useEffect(() => { fetchSlots(); fetchRequests(); fetchConfirmedVideoApts(); }, [weekOffset]);

  useEffect(() => {
    if (currentUserId) {
      connectSocket(currentUserId);
      fetchChatPatients();
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!selectedChatPatient || !currentUserId) return;

    const patientUserId = selectedChatPatient.userId;
    if (!patientUserId) return;

    const roomId = getChatRoomId(currentUserId, patientUserId);
    loadChat(selectedChatPatient);
    socket.emit('join_room', roomId);

    const handleMessage = (msg) => {
      setChatMessages(prev => {
        if (prev.find(m => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    };
    const handleTypingEvt = () => setIsTyping(true);
    const handleStopTyping = () => setIsTyping(false);
    const handleOnline = ({ userId, online }) => {
      if (userId === patientUserId) setOnlineStatus(online);
    };
    const handleRead = () => {
      setChatMessages(prev => prev.map(m => ({ ...m, read: true })));
    };

    socket.on('receive_message', handleMessage);
    socket.on('typing', handleTypingEvt);
    socket.on('stop_typing', handleStopTyping);
    socket.on('online_status', handleOnline);
    socket.on('messages_read', handleRead);

    return () => {
      socket.off('receive_message', handleMessage);
      socket.off('typing', handleTypingEvt);
      socket.off('stop_typing', handleStopTyping);
      socket.off('online_status', handleOnline);
      socket.off('messages_read', handleRead);
    };
  }, [selectedChatPatient, currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const fetchSlots = async () => {
    try {
      const s = weekDates[0].toLocaleDateString('en-CA'); // YYYY-MM-DD in local timezone
      const e = weekDates[6].toLocaleDateString('en-CA');
      const { data } = await api.get(`/doctor/slots?startDate=${s}&endDate=${e}`);
      setSlots(data.slots || []);
    } catch (err) { console.error(err); }
  };

  const fetchRequests = async () => {
    try {
      const { data } = await api.get('/doctor/appointments?status=pending');
      setRequests(data.appointments || []);
    } catch (err) { console.error(err); }
  };

  const fetchConfirmedVideoApts = async () => {
    try {
      const { data } = await api.get('/doctor/appointments?status=confirmed');
      const videoApts = (data.appointments || []).filter(a => a.consultationType === 'video');
      // Filter out past appointments (only show today's upcoming/active or future)
      const now = new Date();
      const activeVideoApts = videoApts.filter(a => {
        const aptDate = new Date(a.date);
        // Future date — always show
        if (aptDate.toDateString() !== now.toDateString()) return aptDate > now;
        // Same day — check if the time window has passed
        const timeParts = a.time?.split(' - ') || [];
        if (timeParts.length === 0) return false;
        let endMinutes;
        if (timeParts[1]) {
          const [endH, endM] = timeParts[1].split(':').map(Number);
          endMinutes = endH * 60 + endM + 15; // 15 min buffer after end
        } else {
          const [startH, startM] = timeParts[0].split(':').map(Number);
          endMinutes = startH * 60 + startM + 45; // default 30 min + 15 buffer
        }
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        return nowMinutes <= endMinutes;
      });
      setConfirmedVideoApts(activeVideoApts);
    } catch (err) { console.error(err); }
  };

  // Check if current time is within the appointment window (15 min before start through end)
  const isCallJoinable = (apt) => {
    const now = new Date();
    const aptDate = new Date(apt.date);
    // Check if same day
    if (now.toDateString() !== aptDate.toDateString()) return false;
    // Parse time range like "09:00 - 09:30" or "09:00"
    const timeParts = apt.time?.split(' - ') || [];
    if (timeParts.length === 0) return false;
    const [startH, startM] = timeParts[0].split(':').map(Number);
    const startMinutes = startH * 60 + startM - 15; // 15 min buffer before
    let endMinutes;
    if (timeParts[1]) {
      const [endH, endM] = timeParts[1].split(':').map(Number);
      endMinutes = endH * 60 + endM + 15; // 15 min buffer after
    } else {
      endMinutes = startH * 60 + startM + 45; // default 30 min + 15 buffer
    }
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
  };

  const fetchChatPatients = async () => {
    try {
      const { data } = await api.get('/chat/patients');
      setChatPatients(data.patients || []);
    } catch (err) { console.error(err); }
  };

  const loadChat = async (patient) => {
    if (!patient.userId) return;
    try {
      const { data } = await api.get(`/chat/${patient.userId}`);
      setChatMessages(data.chat?.messages || []);
      socket.emit('mark_read', {
        participantIds: [currentUserId, patient.userId],
        readerId: currentUserId,
      });
    } catch (err) { console.error(err); }
  };

  const sendMessage = () => {
    if (!newMessage.trim() || !selectedChatPatient?.userId) return;
    const roomId = getChatRoomId(currentUserId, selectedChatPatient.userId);
    socket.emit('send_message', {
      roomId,
      senderId: currentUserId,
      senderRole: 'doctor',
      messageType: 'text',
      content: newMessage.trim(),
      participantIds: [currentUserId, selectedChatPatient.userId],
    });
    setNewMessage('');
    socket.emit('stop_typing', { roomId, userId: currentUserId });
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (selectedChatPatient?.userId) {
      const roomId = getChatRoomId(currentUserId, selectedChatPatient.userId);
      socket.emit('typing', { roomId, userId: currentUserId });
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop_typing', { roomId, userId: currentUserId });
      }, 1000);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedChatPatient?.userId) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const { data } = await api.post('/chat/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      const roomId = getChatRoomId(currentUserId, selectedChatPatient.userId);
      const isImage = file.type.startsWith('image/');
      socket.emit('send_message', {
        roomId,
        senderId: currentUserId,
        senderRole: 'doctor',
        messageType: isImage ? 'image' : 'file',
        content: '',
        fileUrl: data.fileUrl,
        fileName: data.fileName,
        fileSize: data.fileSize,
        participantIds: [currentUserId, selectedChatPatient.userId],
      });
    } catch (err) { console.error(err); }
  };

  const addSlot = async () => {
    if (!slotForm.date || !slotForm.startTime || !slotForm.endTime) return;
    // Prevent past date/time
    const today = new Date();
    const todayStr = today.toLocaleDateString('en-CA');
    if (slotForm.date < todayStr) {
      alert('Cannot add a slot for a past date.');
      return;
    }
    if (slotForm.date === todayStr) {
      const nowMinutes = today.getHours() * 60 + today.getMinutes();
      const [startH, startM] = slotForm.startTime.split(':').map(Number);
      if (startH * 60 + startM < nowMinutes) {
        alert('Cannot add a slot for a past time today.');
        return;
      }
    }
    try {
      await api.post('/doctor/slots', slotForm);
      setSlotForm({ date: '', startTime: '', endTime: '', fee: '' });
      fetchSlots();
    } catch (err) { console.error(err); }
  };

  const handleRequest = async (id, status) => {
    setLoading(true);
    try {
      await api.put(`/doctor/appointments/${id}/status`, { status });
      fetchRequests();
      if (status === 'confirmed') fetchChatPatients();
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const getSlotsForDate = (date) => {
    const ds = date.toLocaleDateString('en-CA'); // YYYY-MM-DD in local timezone
    return slots.filter(s => new Date(s.date).toLocaleDateString('en-CA') === ds);
  };

  const isToday = (date) => new Date().toDateString() === date.toDateString();
  const formatTime = (ts) => new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  const inputCls = "px-3 py-2 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none";

  return (
    <div className="flex gap-6">
      {/* Chat sidebar — patient names only */}
      <aside className="hidden lg:flex w-[260px] flex-shrink-0 card flex-col overflow-hidden" style={{ maxHeight: 'calc(100vh - 120px)' }}>
        <div className="p-4 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
          <h3 className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">{t('doctor.patientDMs') || 'Patient DMs'}</h3>
        </div>
        <div className="flex-1 overflow-y-auto">
          {chatPatients.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <FiMessageCircle className="w-8 h-8 text-[var(--color-text-secondary)] opacity-20" />
              <p className="text-xs text-[var(--color-text-secondary)]">{t('common.noData')}</p>
              <p className="text-[10px] text-[var(--color-text-secondary)]">Patients with confirmed appointments can chat for 7 days</p>
            </div>
          ) : chatPatients.map(p => (
            <button key={p._id} onClick={() => { setSelectedChatPatient(p); setChatMessages([]); setIsTyping(false); setOnlineStatus(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] transition-colors ${
                selectedChatPatient?._id === p._id
                  ? 'bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)]'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}>
              <div className="w-9 h-9 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                {p.photo
                  ? <img src={p.photo} alt={p.name} className="w-full h-full rounded-full object-cover" />
                  : p.name?.charAt(0) || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] truncate">{p.name}</p>
                <p className="text-[10px] text-[var(--color-text-secondary)] flex items-center gap-1">
                  <FiClock className="w-3 h-3" />
                  Exp: {new Date(p.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                </p>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Main content — either appointment sections OR the chat window */}
      <div className="flex-1 space-y-6">
        {selectedChatPatient ? (
          /* Chat window takes over the main area */
          <section className="card overflow-hidden flex flex-col" style={{ height: 'calc(100vh - 120px)' }}>
            {/* Chat Header */}
            <div className="p-4 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white font-bold">
                  {selectedChatPatient.photo
                    ? <img src={selectedChatPatient.photo} alt={selectedChatPatient.name} className="w-full h-full rounded-full object-cover" />
                    : selectedChatPatient.name?.charAt(0) || 'P'}
                </div>
                <div>
                  <p className="font-medium text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{selectedChatPatient.name}</p>
                  <p className="text-[10px] text-[var(--color-text-secondary)]">
                    {isTyping ? t('common.typing') : (onlineStatus ? t('common.online') : t('common.offline'))}
                  </p>
                </div>
              </div>
              <button onClick={() => setSelectedChatPatient(null)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                <FiX className="w-5 h-5 text-[var(--color-text-secondary)]" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)]">
              {chatMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <FiMessageCircle className="w-12 h-12 text-[var(--color-text-secondary)] mx-auto mb-3 opacity-20" />
                  <p className="text-sm text-[var(--color-text-secondary)]">{t('common.noMessages')}</p>
                </div>
              ) : (
                chatMessages.map((msg, i) => {
                  const isMine = msg.senderId === currentUserId;
                  return (
                    <div key={msg._id || i} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl ${
                        isMine
                          ? 'bg-[var(--color-primary)] text-white rounded-br-md'
                          : 'bg-white dark:bg-[var(--color-dark-card)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-bl-md'
                      }`}>
                        {msg.messageType === 'image' && msg.fileUrl && (
                          <img src={msg.fileUrl} alt="Shared" className="rounded-lg max-w-full mb-1 max-h-48 object-cover" />
                        )}
                        {msg.messageType === 'file' && msg.fileUrl && (
                          <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer"
                            className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg mb-1 ${isMine ? 'bg-white/20' : 'bg-gray-50 dark:bg-gray-800'}`}>
                            <FiPaperclip className="w-4 h-4" />
                            <span className="truncate">{msg.fileName || 'File'}</span>
                            {msg.fileSize && <span className="text-[10px] opacity-70">({msg.fileSize})</span>}
                          </a>
                        )}
                        {msg.content && <p className="text-sm whitespace-pre-wrap">{msg.content}</p>}
                        <div className={`flex items-center gap-1 mt-1 ${isMine ? 'justify-end' : ''}`}>
                          <span className={`text-[10px] ${isMine ? 'text-white/60' : 'text-[var(--color-text-secondary)]'}`}>
                            {formatTime(msg.timestamp)}
                          </span>
                          {isMine && (
                            msg.read
                              ? <FiCheckCircle className="w-3 h-3 text-white/80" />
                              : <FiCheck className="w-3 h-3 text-white/60" />
                          )}
                        </div>
                      </div>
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

            {/* Input */}
            <div className="p-4 border-t border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              <div className="flex items-center gap-2">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*,.pdf,.doc,.docx" />
                <button onClick={() => fileInputRef.current?.click()}
                  className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors">
                  <FiPaperclip className="w-5 h-5 text-[var(--color-text-secondary)]" />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={handleTyping}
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
          </section>
        ) : (
          /* Normal appointment sections */
          <>
            {/* Add slot */}
            <section className="card p-6">
              <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">{t('doctor.addNewSlot')}</h2>
              <div className="flex flex-wrap items-end gap-3">
                <div><label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">{t('doctor.date')}</label><input type="date" value={slotForm.date} onChange={e=>setSlotForm({...slotForm,date:e.target.value})} min={new Date().toLocaleDateString('en-CA')} className={inputCls} /></div>
                <div><label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">{t('doctor.startTime')}</label><input type="time" value={slotForm.startTime} onChange={e=>setSlotForm({...slotForm,startTime:e.target.value})} className={inputCls} /></div>
                <div><label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">{t('doctor.endTime')}</label><input type="time" value={slotForm.endTime} onChange={e=>setSlotForm({...slotForm,endTime:e.target.value})} className={inputCls} /></div>
                <div><label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">{t('doctor.fee')}</label><input type="number" value={slotForm.fee} onChange={e=>setSlotForm({...slotForm,fee:e.target.value})} placeholder="₹" className={inputCls + " w-24"} /></div>
                <button onClick={addSlot} className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-sm font-medium hover:bg-[var(--color-primary-dark)] flex items-center gap-1"><FiPlus className="w-4 h-4" /> {t('doctor.addSlot')}</button>
              </div>
            </section>

            {/* Weekly grid */}
            <section className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.weeklyAvailability')}</h2>
                <div className="flex items-center gap-2">
                  <button onClick={()=>setWeekOffset(w=>w-1)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><FiChevronLeft className="w-5 h-5" /></button>
                  <button onClick={()=>setWeekOffset(0)} className="px-3 py-1 rounded-lg text-sm bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] text-[var(--color-primary)] font-medium">{t('common.today')}</button>
                  <button onClick={()=>setWeekOffset(w=>w+1)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><FiChevronRight className="w-5 h-5" /></button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {weekDates.map((date, i) => {
                  const daySlots = getSlotsForDate(date);
                  return (
                    <div key={i} className={`rounded-xl p-3 min-h-[160px] border ${isToday(date)?'border-[var(--color-primary)] bg-[var(--color-primary-light)]/50 dark:bg-[var(--color-dark-primary-light)]':'border-[var(--color-border)] dark:border-[var(--color-dark-border)]'}`}>
                      <p className={`text-xs font-semibold mb-1 ${isToday(date)?'text-[var(--color-primary)]':'text-[var(--color-text-secondary)]'}`}>{dayLabels[i]}</p>
                      <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">{date.getDate()}</p>
                      {daySlots.length===0?<p className="text-[10px] text-[var(--color-text-secondary)] italic">{t('doctor.noSlotsAdded')}</p>:daySlots.map(slot=>(
                        <div key={slot._id} className={`text-[10px] px-2 py-1 rounded-lg mb-1 ${slot.isBooked?'bg-[var(--color-primary)] text-white':'border border-[var(--color-border)] dark:border-[var(--color-dark-border)]'}`}>{slot.startTime}-{slot.endTime}</div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Video Consultations */}
            {confirmedVideoApts.length > 0 && (
              <section className="card p-6">
                <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4 flex items-center gap-2">
                  <FiVideo className="w-5 h-5 text-[var(--color-primary)]" />
                  Video Consultations
                </h2>
                <div className="space-y-3">
                  {confirmedVideoApts.map(apt => {
                    const joinable = isCallJoinable(apt);
                    return (
                      <div key={apt._id} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                        joinable
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/30 dark:bg-[var(--color-dark-primary-light)]'
                          : 'border-[var(--color-border)] dark:border-[var(--color-dark-border)]'
                      }`}>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white font-bold text-sm">
                            {apt.patientId?.name?.[0] || 'P'}
                          </div>
                          <div>
                            <p className="font-medium text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{apt.patientId?.name}</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">{new Date(apt.date).toLocaleDateString('en-IN')} · {apt.time}</p>
                          </div>
                        </div>
                        {joinable ? (
                          <button
                            onClick={() => navigate(`/video-call/${apt._id}`)}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-sm font-medium hover:bg-[var(--color-primary-dark)] transition-all shadow-md animate-pulse"
                          >
                            <FiVideo className="w-4 h-4" /> Join Call
                          </button>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] px-3 py-1.5 rounded-lg">
                            <FiClock className="w-3.5 h-3.5" /> Scheduled
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Requests */}
            <section className="card p-6">
              <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">{t('doctor.recentRequests')}</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
                    <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.time')}</th>
                    <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.patientName')}</th>
                    <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.date')}</th>
                    <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.status')}</th>
                    <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.action')}</th>
                  </tr></thead>
                  <tbody>
                    {requests.length===0?<tr><td colSpan={5} className="py-8 text-center text-[var(--color-text-secondary)]">{t('common.noData')}</td></tr>:requests.map(req=>(
                      <tr key={req._id} className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
                        <td className="py-3 px-4">{req.time}</td>
                        <td className="py-3 px-4 font-medium">{req.patientId?.name}</td>
                        <td className="py-3 px-4">{new Date(req.date).toLocaleDateString('en-IN')}</td>
                        <td className="py-3 px-4"><span className="px-3 py-1 rounded-full text-xs font-medium border border-[var(--color-warning)] text-[var(--color-warning)]">{t('doctor.pending')}</span></td>
                        <td className="py-3 px-4"><div className="flex gap-2">
                          <button onClick={()=>handleRequest(req._id,'confirmed')} disabled={loading} className="p-1.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-[var(--color-success)] hover:bg-green-100"><FiCheck className="w-4 h-4" /></button>
                          <button onClick={()=>handleRequest(req._id,'declined')} disabled={loading} className="p-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-[var(--color-error)] hover:bg-red-100"><FiX className="w-4 h-4" /></button>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default Appointments;
