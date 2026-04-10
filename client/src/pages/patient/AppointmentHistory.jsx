import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import { FiX, FiVideo, FiClock } from 'react-icons/fi';

const AppointmentHistory = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/patient/appointments/history');
        setAppointments(data.appointments || []);
      } catch (err) { console.error(err); }
    };
    fetch();
  }, []);

  const cancelAppointment = async (id) => {
    if (!confirm(t('patient.cancelConfirm'))) return;
    try {
      await api.put(`/patient/appointments/${id}/cancel`);
      setAppointments(appointments.map(a => a._id === id ? { ...a, status: 'cancelled' } : a));
    } catch (err) { console.error(err); }
  };

  const statusColors = { confirmed: 'bg-green-100 text-[var(--color-success)] dark:bg-green-900/20', pending: 'bg-yellow-100 text-[var(--color-warning)] dark:bg-yellow-900/20', cancelled: 'bg-red-100 text-[var(--color-error)] dark:bg-red-900/20', declined: 'bg-red-100 text-[var(--color-error)] dark:bg-red-900/20', completed: 'bg-blue-100 text-[var(--color-primary)] dark:bg-blue-900/20' };

  // Check if current time is within the appointment window (15 min before start through end)
  const isCallJoinable = (apt) => {
    const now = new Date();
    const aptDate = new Date(apt.date);
    if (now.toDateString() !== aptDate.toDateString()) return false;
    const timeParts = apt.time?.split(' - ') || [];
    if (timeParts.length === 0) return false;
    const [startH, startM] = timeParts[0].split(':').map(Number);
    const startMinutes = startH * 60 + startM - 15;
    let endMinutes;
    if (timeParts[1]) {
      const [endH, endM] = timeParts[1].split(':').map(Number);
      endMinutes = endH * 60 + endM + 15;
    } else {
      endMinutes = startH * 60 + startM + 45;
    }
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('patient.appointmentHistory')}</h1>
      {appointments.length === 0 ? (
        <div className="card p-12 text-center"><p className="text-[var(--color-text-secondary)]">{t('common.noData')}</p></div>
      ) : appointments.map(a => (
        <div key={a._id} className="card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center text-[var(--color-primary)] font-bold text-sm">
                {a.doctorId?.name?.[0] || 'D'}
              </div>
              <div>
                <p className="font-medium text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{a.doctorId?.name}</p>
                <p className="text-xs text-[var(--color-text-secondary)]">{new Date(a.date).toLocaleDateString('en-IN')} · {a.time}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${statusColors[a.status] || ''}`}>{a.status}</span>
              {a.status === 'confirmed' && (
                <button onClick={() => cancelAppointment(a._id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-[var(--color-error)]" title={t('patient.cancelAppointment')}>
                  <FiX className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs text-[var(--color-text-secondary)]">
            <span className="capitalize">{a.consultationType}</span>
            <span>₹{a.fee}</span>
            {a.consultationType === 'video' && a.status === 'confirmed' && (
              isCallJoinable(a) ? (
                <button
                  onClick={() => navigate(`/video-call/${a._id}`)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--color-primary)] text-white text-xs font-medium hover:bg-[var(--color-primary-dark)] transition-all shadow-sm animate-pulse ml-auto"
                >
                  <FiVideo className="w-3.5 h-3.5" /> Join Video Call
                </button>
              ) : (
                <span className="flex items-center gap-1 text-[10px] text-[var(--color-text-secondary)] ml-auto">
                  <FiClock className="w-3 h-3" /> Video call available at appointment time
                </span>
              )
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default AppointmentHistory;
