import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import socket, { connectSocket, getChatRoomId } from '../../services/socket';
import { FiPlus, FiCheck, FiX, FiSearch, FiChevronLeft, FiChevronRight, FiSend, FiPaperclip, FiMessageCircle, FiCheckCircle } from 'react-icons/fi';

const Appointments = () => {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const [slots, setSlots] = useState([]);
  const [requests, setRequests] = useState([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [slotForm, setSlotForm] = useState({ date: '', startTime: '', endTime: '', fee: '' });
  const [loading, setLoading] = useState(false);
  // Chat state
  const [patients, setPatients] = useState([]);
  const [selectedChatPatient, setSelectedChatPatient] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  const currentUserId = userProfile?.uid || userProfile?._id;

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

  useEffect(() => { fetchSlots(); fetchRequests(); }, [weekOffset]);

  useEffect(() => {
    if (currentUserId) {
      connectSocket(currentUserId);
      fetchPatients();
    }
  }, [currentUserId]);

  useEffect(() => {
    if (selectedChatPatient) {
      loadChat(selectedChatPatient);
    }
  }, [selectedChatPatient]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Socket listeners
  useEffect(() => {
    socket.on('receive_message', (msg) => {
      setChatMessages(prev => {
        if (prev.find(m => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });
    socket.on('typing', () => setIsTyping(true));
    socket.on('stop_typing', () => setIsTyping(false));
    socket.on('messages_read', () => {
      setChatMessages(prev => prev.map(m => ({ ...m, read: true })));
    });

    return () => {
      socket.off('receive_message');
      socket.off('typing');
      socket.off('stop_typing');
      socket.off('messages_read');
    };
  }, []);

  const fetchSlots = async () => {
    try {
      const s = weekDates[0].toISOString().split('T')[0];
      const e = weekDates[6].toISOString().split('T')[0];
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

  const fetchPatients = async () => {
    try {
      const { data } = await api.get('/doctor/search-patients?q=');
      // Also get patients from confirmed appointments
      const aptData = await api.get('/doctor/appointments?status=confirmed');
      const aptPatients = (aptData.data.appointments || []).map(a => a.patientId).filter(Boolean);
      
      // Merge and deduplicate
      const allPatients = [...(data.patients || [])];
      for (const p of aptPatients) {
        if (!allPatients.find(ap => ap._id === p._id)) {
          allPatients.push(p);
        }
      }
      setPatients(allPatients);
    } catch (err) { console.error(err); }
  };

  const loadChat = async (patient) => {
    if (!patient.userId) return;
    const roomId = getChatRoomId(currentUserId, patient.userId);
    socket.emit('join_room', roomId);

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
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const getSlotsForDate = (date) => {
    const ds = date.toISOString().split('T')[0];
    return slots.filter(s => new Date(s.date).toISOString().split('T')[0] === ds);
  };

  const isToday = (date) => new Date().toDateString() === date.toDateString();
  const formatTime = (ts) => new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  const inputCls = "px-3 py-2 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none";

  return (
    <div className="flex gap-6">
      {/* Chat sidebar */}
      <aside className="hidden lg:flex w-[300px] flex-shrink-0 card flex-col overflow-hidden" style={{ maxHeight: 'calc(100vh - 120px)' }}>
        <div className="p-4 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
          <h3 className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">{t('doctor.patientDMs')}</h3>
        </div>

        {/* Patient List */}
        <div className="flex-shrink-0 max-h-[180px] overflow-y-auto border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
          {patients.length === 0 ? (
            <div className="flex items-center gap-3 p-4">
              <FiMessageCircle className="w-6 h-6 text-[var(--color-text-secondary)] opacity-30" />
              <p className="text-xs text-[var(--color-text-secondary)]">{t('common.noData')}</p>
            </div>
          ) : patients.map(p => (
            <button key={p._id} onClick={() => setSelectedChatPatient(p)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                selectedChatPatient?._id === p._id
                  ? 'bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)]'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}>
              <div className="w-8 h-8 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {p.name?.charAt(0) || '?'}
              </div>
              <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] truncate">{p.name}</p>
            </button>
          ))}
        </div>

        {/* Chat Area */}
        {selectedChatPatient ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="p-3 border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              <p className="text-sm font-medium text-[var(--color-primary)]">{selectedChatPatient.name}</p>
              {isTyping && <p className="text-[10px] text-[var(--color-text-secondary)]">{t('common.typing')}</p>}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)]">
              {chatMessages.map((msg, i) => {
                const isMine = msg.senderId === currentUserId;
                return (
                  <div key={msg._id || i} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-3 py-2 rounded-xl text-xs ${
                      isMine
                        ? 'bg-[var(--color-primary)] text-white rounded-br-sm'
                        : 'bg-white dark:bg-[var(--color-dark-card)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-bl-sm'
                    }`}>
                      {msg.messageType === 'image' && msg.fileUrl && (
                        <img src={msg.fileUrl} alt="Shared" className="rounded max-w-full mb-1 max-h-24 object-cover" />
                      )}
                      {msg.messageType === 'file' && msg.fileUrl && (
                        <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" className="underline">{msg.fileName || 'File'}</a>
                      )}
                      {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}
                      <p className={`text-[9px] mt-0.5 ${isMine ? 'text-white/60 text-right' : 'text-[var(--color-text-secondary)]'}`}>
                        {formatTime(msg.timestamp)}
                        {isMine && (msg.read ? ' ✓✓' : ' ✓')}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
            <div className="p-2 border-t border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              <div className="flex items-center gap-1">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*,.pdf,.doc,.docx" />
                <button onClick={() => fileInputRef.current?.click()} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800">
                  <FiPaperclip className="w-4 h-4 text-[var(--color-text-secondary)]" />
                </button>
                <input type="text" value={newMessage} onChange={handleTyping} onKeyPress={handleKeyPress}
                  placeholder={t('common.typeMessage')}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-xs outline-none" />
                <button onClick={sendMessage} disabled={!newMessage.trim()}
                  className="p-1.5 rounded bg-[var(--color-primary)] text-white disabled:opacity-50">
                  <FiSend className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="text-center">
              <FiMessageCircle className="w-8 h-8 text-[var(--color-text-secondary)] mx-auto mb-2 opacity-30" />
              <p className="text-xs text-[var(--color-text-secondary)]">Select a patient to chat</p>
            </div>
          </div>
        )}
      </aside>

      <div className="flex-1 space-y-6">
        {/* Add slot */}
        <section className="card p-6">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">{t('doctor.addNewSlot')}</h2>
          <div className="flex flex-wrap items-end gap-3">
            <div><label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">{t('doctor.date')}</label><input type="date" value={slotForm.date} onChange={e=>setSlotForm({...slotForm,date:e.target.value})} className={inputCls} /></div>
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
      </div>
    </div>
  );
};

export default Appointments;
