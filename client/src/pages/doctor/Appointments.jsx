import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import { FiPlus, FiCheck, FiX, FiSearch, FiChevronLeft, FiChevronRight, FiMessageCircle } from 'react-icons/fi';

const Appointments = () => {
  const { t } = useTranslation();
  const [slots, setSlots] = useState([]);
  const [requests, setRequests] = useState([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [slotForm, setSlotForm] = useState({ date: '', startTime: '', endTime: '', fee: '' });
  const [loading, setLoading] = useState(false);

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

  const inputCls = "px-3 py-2 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none";

  return (
    <div className="flex gap-6">
      {/* Chat sidebar placeholder */}
      <aside className="hidden lg:block w-[250px] flex-shrink-0 card p-4">
        <div className="flex items-center bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] rounded-lg px-3 py-2 border border-[var(--color-border)] dark:border-[var(--color-dark-border)] mb-4">
          <FiSearch className="w-4 h-4 text-[var(--color-text-secondary)] mr-2" />
          <input type="text" placeholder={t('doctor.searchPatients')} className="bg-transparent text-sm outline-none w-full text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
        </div>
        <h3 className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-3">{t('doctor.patientDMs')}</h3>
        {/* TODO: Integrate chat SDK here */}
        <div className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
          <FiMessageCircle className="w-8 h-8 text-[var(--color-text-secondary)]" />
          <p className="text-xs text-[var(--color-text-secondary)]">Chat integration coming soon</p>
        </div>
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
