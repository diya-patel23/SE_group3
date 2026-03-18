import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { FiVolume2, FiClock, FiVideo, FiMapPin, FiLock, FiCheck, FiX } from 'react-icons/fi';

const Dashboard = () => {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [consultType, setConsultType] = useState('video');
  const [showPayment, setShowPayment] = useState(false);
  const [status, setStatus] = useState(null); // 'awaiting' | 'confirmed' | 'declined'
  const [currentAppointment, setCurrentAppointment] = useState(null);
  const [hasConfirmedApt, setHasConfirmedApt] = useState(false);

  const doctor = userProfile?.profile?.connectedDoctorId || userProfile?.connectedDoctorId;
  const doctorId = typeof doctor === 'object' ? doctor._id : doctor;

  // Generate next 4 dates
  const dates = Array.from({ length: 4 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  });

  useEffect(() => {
    if (dates[0]) selectDate(dates[0]);
    fetchAnnouncements();
    checkConfirmedAppointment();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const { data } = await api.get('/patient/announcements');
      setAnnouncements(data.announcements || []);
    } catch (err) { console.error(err); }
  };

  const selectDate = async (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    if (!doctorId) return;
    try {
      const { data } = await api.get(`/patient/slots/${doctorId}?date=${date.toISOString().split('T')[0]}`);
      setSlots(data.slots || []);
    } catch (err) { setSlots([]); }
  };

  const checkConfirmedAppointment = async () => {
    try {
      const { data } = await api.get('/patient/appointments?status=confirmed');
      setHasConfirmedApt((data.appointments || []).length > 0);
    } catch (err) { console.error(err); }
  };

  const handleConfirmPay = () => setShowPayment(true);

  const handlePaymentSuccess = async () => {
    if (!selectedSlot) return;
    try {
      // Create Razorpay order (in real app, integrate Razorpay SDK)
      const orderRes = await api.post('/payment/create-order', { amount: selectedSlot.fee });
      // Simulate payment for now — in production, use Razorpay checkout
      const { data } = await api.post('/patient/appointments', {
        slotId: selectedSlot._id,
        consultationType: consultType,
        paymentId: `pay_simulated_${Date.now()}`,
        razorpayOrderId: orderRes.data.orderId,
      });
      setCurrentAppointment(data.appointment);
      setShowPayment(false);
      setStatus('awaiting');
    } catch (err) { console.error(err); }
  };

  const isSelectedDate = (d) => selectedDate && d.toDateString() === selectedDate.toDateString();

  if (status === 'awaiting') return <AwaitingScreen t={t} appointment={currentAppointment} onDashboard={() => { setStatus(null); selectDate(dates[0]); }} />;
  if (status === 'confirmed') return <ConfirmedScreen t={t} appointment={currentAppointment} doctor={doctor} onDashboard={() => setStatus(null)} />;
  if (status === 'declined') return <DeclinedScreen t={t} appointment={currentAppointment} onDashboard={() => setStatus(null)} />;

  return (
    <div className="space-y-6">
      {/* ANNOUNCEMENTS */}
      <section className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <FiMegaphone className="w-5 h-5 text-[var(--color-primary)]" />
          <h2 className="font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.announcements')}</h2>
          {announcements.length > 0 && <span className="w-2 h-2 bg-[var(--color-error)] rounded-full"></span>}
        </div>
        {announcements.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">{t('common.noData')}</p>
        ) : announcements.slice(0, 3).map(ann => (
          <div key={ann._id} className="p-3 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] mb-2 last:mb-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] text-[var(--color-primary)]">{t('patient.important')}</span>
              <span className="text-[10px] text-[var(--color-text-secondary)]">{new Date(ann.createdAt).toLocaleDateString('en-IN')}</span>
            </div>
            <p className="text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] line-clamp-2">{ann.message}</p>
          </div>
        ))}
      </section>

      {/* REQUEST APPOINTMENT */}
      <section className="card p-5">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('patient.requestAppointment')}</h2>
          <p className="text-sm text-[var(--color-text-secondary)]">{t('patient.selectSlot')} {typeof doctor === 'object' ? doctor.name : ''}</p>
        </div>
        {/* Date Picker */}
        <div className="mb-4">
          <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">{t('patient.selectDate')}</p>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {dates.map((d, i) => (
              <button key={i} onClick={() => selectDate(d)}
                className={`flex flex-col items-center px-4 py-3 rounded-xl min-w-[70px] transition-all ${isSelectedDate(d) ? 'bg-[var(--color-primary)] text-white shadow-lg' : 'bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] hover:border-[var(--color-primary)]'}`}>
                <span className="text-xs">{d.toLocaleDateString('en', { weekday: 'short' })}</span>
                <span className="text-lg font-bold">{d.getDate()}</span>
                <span className="text-[10px]">{d.toLocaleDateString('en', { month: 'short' })}</span>
              </button>
            ))}
          </div>
        </div>
        {/* Time Slots */}
        <div className="mb-4">
          <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">{t('patient.availableSlots')}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {slots.length === 0 ? (
              <p className="col-span-full text-sm text-[var(--color-text-secondary)]">{t('common.noData')}</p>
            ) : slots.map(slot => (
              <button key={slot._id} onClick={() => setSelectedSlot(slot)}
                className={`px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${selectedSlot?._id === slot._id ? 'bg-[var(--color-primary)] text-white shadow-lg' : 'border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] hover:border-[var(--color-primary)]'}`}>
                {slot.startTime} - {slot.endTime}
              </button>
            ))}
          </div>
        </div>
        {/* Consultation Type */}
        <div className="flex gap-2 mb-4">
          <button onClick={() => setConsultType('video')} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${consultType === 'video' ? 'bg-[var(--color-primary)] text-white' : 'border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-[var(--color-text-secondary)]'}`}>
            <FiVideo className="w-4 h-4" /> {t('patient.video')}
          </button>
          <button onClick={() => setConsultType('in-person')} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${consultType === 'in-person' ? 'bg-[var(--color-primary)] text-white' : 'border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-[var(--color-text-secondary)]'}`}>
            <FiMapPin className="w-4 h-4" /> {t('patient.inPerson')}
          </button>
        </div>
        {selectedSlot && <p className="text-sm mb-3 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('patient.consultationFee')}: <span className="font-bold text-[var(--color-primary)]">₹{selectedSlot.fee}</span></p>}
        <button onClick={handleConfirmPay} disabled={!selectedSlot}
          className="w-full py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-semibold transition-all disabled:opacity-30 shadow-lg">
          {t('patient.confirmAndPay')}
        </button>
        <p className="text-center text-xs text-[var(--color-text-secondary)] mt-2">{t('patient.secureTransaction')}</p>
      </section>

      {/* CHAT */}
      <section className="card p-5">
        {!hasConfirmedApt ? (
          <div className="flex flex-col items-center py-8 text-center border-2 border-dashed border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-xl">
            <FiLock className="w-8 h-8 text-[var(--color-text-secondary)] mb-2" />
            <h3 className="font-semibold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('patient.chatLocked')}</h3>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">{t('patient.chatLockedMessage')}</p>
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="mt-3 px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-sm">{t('patient.checkAvailability')}</button>
          </div>
        ) : (
          <div className="flex flex-col items-center py-8 text-center border-2 border-dashed border-[var(--color-primary)] rounded-xl bg-[var(--color-primary-light)]/20">
            {/* TODO: Integrate chat SDK here */}
            <p className="text-sm text-[var(--color-primary)] font-medium">Chat Available — Integration Coming Soon</p>
            <button onClick={() => navigate('/patient/chat')} className="mt-3 px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-sm">{t('patient.startChat')}</button>
          </div>
        )}
      </section>

      {/* PAYMENT MODAL */}
      {showPayment && <PaymentModal t={t} slot={selectedSlot} doctor={doctor} consultType={consultType} onPay={handlePaymentSuccess} onClose={() => setShowPayment(false)} />}
    </div>
  );
};

// Payment Modal Component
const PaymentModal = ({ t, slot, doctor, consultType, onPay, onClose }) => {
  const [cardForm, setCardForm] = useState({ number: '', expiry: '', cvv: '', name: '' });
  const [tab, setTab] = useState('card');
  const fee = slot?.fee || 0;
  const tax = Math.round(fee * 0.05);
  const total = fee + tax;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="card w-full max-w-2xl p-0 overflow-hidden grid md:grid-cols-2" onClick={e => e.stopPropagation()}>
        {/* Left: Summary */}
        <div className="p-6 bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)]">
          <h3 className="font-bold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">{t('patient.orderSummary')}</h3>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white font-bold">D</div>
            <div><p className="font-semibold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{typeof doctor === 'object' ? doctor.name : 'Doctor'}</p><p className="text-xs text-[var(--color-text-secondary)]">{typeof doctor === 'object' ? doctor.specialization : ''}</p></div>
          </div>
          <div className="space-y-2 text-sm">
            <p className="text-[var(--color-text-secondary)]">{t('doctor.date')}: <span className="text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{new Date(slot.date).toLocaleDateString('en-IN')}</span></p>
            <p className="text-[var(--color-text-secondary)]">{t('doctor.time')}: <span className="text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{slot.startTime} - {slot.endTime}</span></p>
            <p className="text-[var(--color-text-secondary)]">Type: <span className="text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] capitalize">{consultType}</span></p>
            <hr className="border-[var(--color-border)] dark:border-[var(--color-dark-border)]" />
            <p className="text-[var(--color-text-secondary)]">{t('patient.consultationFee')}: ₹{fee}</p>
            <p className="text-[var(--color-text-secondary)]">{t('patient.serviceTax')}: ₹{tax}</p>
            <p className="font-bold text-[var(--color-primary)] text-lg">{t('patient.total')}: ₹{total}</p>
          </div>
        </div>
        {/* Right: Payment Form */}
        <div className="p-6">
          <h3 className="font-bold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">{t('patient.confirmPayment')}</h3>
          <div className="flex gap-1 mb-4 bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] rounded-lg p-1">
            {['card', 'upi', 'wallet'].map(m => (
              <button key={m} onClick={() => setTab(m)} className={`flex-1 py-2 rounded text-xs font-medium ${tab === m ? 'bg-white dark:bg-[var(--color-dark-card)] text-[var(--color-primary)] shadow' : 'text-[var(--color-text-secondary)]'}`}>{t(`patient.${m}`)}</button>
            ))}
          </div>
          <div className="space-y-3">
            <input placeholder={t('patient.cardNumber')} value={cardForm.number} onChange={e => setCardForm({...cardForm, number: e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder={t('patient.expiry')} value={cardForm.expiry} onChange={e => setCardForm({...cardForm, expiry: e.target.value})} className="px-3 py-2.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
              <input placeholder={t('patient.cvv')} value={cardForm.cvv} onChange={e => setCardForm({...cardForm, cvv: e.target.value})} className="px-3 py-2.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
            </div>
            <input placeholder={t('patient.cardholderName')} value={cardForm.name} onChange={e => setCardForm({...cardForm, name: e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
            <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
              <input type="checkbox" className="rounded" /> {t('patient.saveCard')}
            </label>
          </div>
          <button onClick={onPay} className="w-full mt-4 py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-semibold transition-all shadow-lg">{t('patient.payAndConfirm')}</button>
          <p className="text-center text-[10px] text-[var(--color-text-secondary)] mt-2 flex items-center justify-center gap-1">🔒 {t('patient.securePayment')}</p>
        </div>
      </div>
    </div>
  );
};

// Status Screens
const AwaitingScreen = ({ t, appointment, onDashboard }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
    <div className="w-20 h-20 rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center mb-6 animate-pulse">
      <FiClock className="w-10 h-10 text-[var(--color-primary)]" />
    </div>
    <h2 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">{t('patient.paymentSuccessful')}</h2>
    <p className="text-[var(--color-text-secondary)] mb-6">{t('patient.awaitingApproval')}</p>
    <button onClick={onDashboard} className="px-6 py-3 rounded-xl bg-[var(--color-primary)] text-white font-semibold">{t('patient.goToDashboard')}</button>
  </div>
);

const ConfirmedScreen = ({ t, appointment, doctor, onDashboard }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
    <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-6">
      <FiCheck className="w-10 h-10 text-[var(--color-success)]" />
    </div>
    <h2 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">{t('patient.appointmentConfirmed')}</h2>
    <div className="flex gap-3">
      <button className="px-6 py-3 rounded-xl bg-[var(--color-primary)] text-white font-semibold">{t('patient.startChat')}</button>
      <button onClick={onDashboard} className="px-6 py-3 rounded-xl border border-[var(--color-border)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] font-semibold">{t('patient.goToDashboard')}</button>
    </div>
  </div>
);

const DeclinedScreen = ({ t, appointment, onDashboard }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
    <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-6">
      <FiX className="w-10 h-10 text-[var(--color-error)]" />
    </div>
    <h2 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">{t('patient.appointmentDeclined')}</h2>
    <p className="text-[var(--color-text-secondary)] mb-6">{t('patient.refundMessage', { amount: appointment?.fee || 0 })}</p>
    <button onClick={onDashboard} className="px-6 py-3 rounded-xl bg-[var(--color-primary)] text-white font-semibold">{t('patient.goToDashboard')}</button>
  </div>
);

export default Dashboard;
