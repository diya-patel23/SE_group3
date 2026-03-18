import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';

const AppointmentHistory = () => {
  const { t } = useTranslation();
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
          </tr></thead>
          <tbody>
            {appointments.length === 0 ? (
              <tr><td colSpan={6} className="py-8 text-center text-[var(--color-text-secondary)]">{t('common.noData')}</td></tr>
            ) : appointments.map(a => (
              <tr key={a._id} className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:bg-[var(--color-primary-light)]/30">
                <td className="py-3 px-4 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{new Date(a.date).toLocaleDateString('en-IN')}</td>
                <td className="py-3 px-4">{a.time}</td>
                <td className="py-3 px-4 font-medium">{a.patientId?.name}</td>
                <td className="py-3 px-4 capitalize">{a.consultationType}</td>
                <td className={`py-3 px-4 font-medium capitalize ${statusColor[a.status] || ''}`}>{a.status}</td>
                <td className="py-3 px-4">₹{a.fee}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AppointmentHistory;
