import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import { FiVideo, FiClock } from 'react-icons/fi';

const AppointmentHistory = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/doctor/appointments/history');
        setAppointments(data.appointments || []);
      } catch (err) { console.error(err); }
    };
    fetch();
  }, []);

  const statusColor = { confirmed: 'text-[var(--color-success)]', pending: 'text-[var(--color-warning)]', cancelled: 'text-[var(--color-error)]', declined: 'text-[var(--color-error)]', completed: 'text-[var(--color-primary)]' };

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
    <div className="card p-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-6">{t('doctor.appointmentHistory')}</h1>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.date')}</th>
            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.time')}</th>
            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.patientName')}</th>
            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">Type</th>
            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.status')}</th>
            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.fee')}</th>
            <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium"></th>
          </tr></thead>
          <tbody>
            {appointments.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-[var(--color-text-secondary)]">{t('common.noData')}</td></tr>
            ) : appointments.map(a => (
              <tr key={a._id} className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:bg-[var(--color-primary-light)]/30">
                <td className="py-3 px-4 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{new Date(a.date).toLocaleDateString('en-IN')}</td>
                <td className="py-3 px-4">{a.time}</td>
                <td className="py-3 px-4 font-medium">{a.patientId?.name}</td>
                <td className="py-3 px-4 capitalize">{a.consultationType}</td>
                <td className={`py-3 px-4 font-medium capitalize ${statusColor[a.status] || ''}`}>{a.status}</td>
                <td className="py-3 px-4">₹{a.fee}</td>
                <td className="py-3 px-4">
                  {a.consultationType === 'video' && a.status === 'confirmed' && (
                    isCallJoinable(a) ? (
                      <button
                        onClick={() => navigate(`/video-call/${a._id}`)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-xs font-medium hover:bg-[var(--color-primary-dark)] transition-all shadow-sm animate-pulse"
                      >
                        <FiVideo className="w-3.5 h-3.5" /> Join Call
                      </button>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] text-[var(--color-text-secondary)]">
                        <FiClock className="w-3 h-3" /> Scheduled
                      </span>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AppointmentHistory;
