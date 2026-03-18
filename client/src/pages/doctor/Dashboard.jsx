import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { FiPlus, FiPaperclip, FiFileText, FiSearch, FiCalendar, FiEye, FiEyeOff, FiX } from 'react-icons/fi';

const Dashboard = () => {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [showAddRecord, setShowAddRecord] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientHistory, setPatientHistory] = useState([]);
  const [historySearch, setHistorySearch] = useState('');

  useEffect(() => {
    fetchTodayAppointments();
    fetchRecords();
  }, []);

  const fetchTodayAppointments = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data } = await api.get(`/doctor/appointments?date=${today}`);
      setTodayAppointments(data.appointments || []);
    } catch (err) { console.error(err); }
  };

  const fetchRecords = async () => {
    try {
      const { data } = await api.get('/doctor/records');
      setRecords(data.records || []);
      // Default: show latest 3 patients' history
      const uniquePatients = [...new Map((data.records || []).map(r => [r.patientId?._id, r.patientId])).values()].filter(Boolean).slice(0, 3);
      if (uniquePatients.length > 0) {
        setSelectedPatient(uniquePatients[0]);
        setPatientHistory((data.records || []).filter(r => r.patientId?._id === uniquePatients[0]._id));
      }
    } catch (err) { console.error(err); }
  };

  const toggleVisibility = async (recordId, visible) => {
    try {
      await api.put(`/doctor/records/${recordId}/visibility`, { visibleToPatient: !visible });
      setRecords(records.map(r => r._id === recordId ? { ...r, visibleToPatient: !visible } : r));
    } catch (err) { console.error(err); }
  };

  const viewPatientHistory = async (patient) => {
    setSelectedPatient(patient);
    try {
      const { data } = await api.get(`/doctor/records?patientId=${patient._id}`);
      setPatientHistory(data.records || []);
    } catch (err) { console.error(err); }
  };

  const statusBadge = (status) => {
    const styles = {
      confirmed: 'border border-[var(--color-text-secondary)] text-[var(--color-text-secondary)]',
      'in-progress': 'border border-[var(--color-primary)] text-[var(--color-primary)]',
      pending: 'border border-[var(--color-warning)] text-[var(--color-warning)]',
      completed: 'border border-[var(--color-success)] text-[var(--color-success)]',
    };
    return `px-3 py-1 rounded-full text-xs font-medium ${styles[status] || styles.confirmed}`;
  };

  return (
    <div className="space-y-6">
      {/* TODAY'S SCHEDULE */}
      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.todaySchedule')}</h2>
          <span className="text-sm text-[var(--color-primary)] font-medium">{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] font-medium">{t('doctor.time')}</th>
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] font-medium">{t('doctor.patientName')}</th>
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] font-medium">{t('doctor.appointmentType')}</th>
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] font-medium">{t('doctor.status')}</th>
              </tr>
            </thead>
            <tbody>
              {todayAppointments.length === 0 ? (
                <tr><td colSpan={4} className="py-8 text-center text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]">{t('common.noData')}</td></tr>
              ) : todayAppointments.map((apt) => (
                <tr key={apt._id} className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:bg-[var(--color-primary-light)]/50 dark:hover:bg-[var(--color-dark-primary-light)]/50 transition-colors">
                  <td className="py-3 px-4 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{apt.time}</td>
                  <td className="py-3 px-4 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] font-medium">{apt.patientId?.name}</td>
                  <td className="py-3 px-4 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] capitalize">{apt.consultationType}</td>
                  <td className="py-3 px-4"><span className={statusBadge(apt.status)}>{apt.status.toUpperCase()}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* RECORDS */}
      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.records')}</h2>
          <button onClick={() => setShowAddRecord(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-sm font-medium hover:bg-[var(--color-primary-dark)] transition-colors shadow-md">
            <FiPlus className="w-4 h-4" /> {t('doctor.addNewRecord')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.time')}</th>
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.patientName')}</th>
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.issueProblem')}</th>
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.reports')}</th>
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">{t('doctor.prescriptions')}</th>
                <th className="text-left py-3 px-4 text-[var(--color-text-secondary)] font-medium">Visibility</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-[var(--color-text-secondary)]">{t('common.noData')}</td></tr>
              ) : records.slice(0, 10).map((rec) => (
                <tr key={rec._id} className="border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:bg-[var(--color-primary-light)]/50 dark:hover:bg-[var(--color-dark-primary-light)]/50 transition-colors">
                  <td className="py-3 px-4 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{new Date(rec.recordedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="py-3 px-4 font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] cursor-pointer hover:text-[var(--color-primary)]" onClick={() => rec.patientId && viewPatientHistory(rec.patientId)}>
                    {rec.patientId?.name || 'Unknown'}
                  </td>
                  <td className="py-3 px-4 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{rec.issueOrProblem}</td>
                  <td className="py-3 px-4">
                    {rec.reportFiles?.length > 0 && <button className="text-[var(--color-primary)]"><FiPaperclip className="w-4 h-4" /></button>}
                  </td>
                  <td className="py-3 px-4">
                    {rec.prescriptionText && <button className="text-[var(--color-primary)]"><FiFileText className="w-4 h-4" /></button>}
                  </td>
                  <td className="py-3 px-4">
                    <button onClick={() => toggleVisibility(rec._id, rec.visibleToPatient)}
                      className={`p-1.5 rounded-lg transition-colors ${rec.visibleToPatient ? 'text-[var(--color-success)] hover:bg-green-50 dark:hover:bg-green-900/20' : 'text-[var(--color-text-secondary)] hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                      title={rec.visibleToPatient ? t('doctor.visibleToPatient') : t('doctor.hiddenFromPatient')}>
                      {rec.visibleToPatient ? <FiEye className="w-4 h-4" /> : <FiEyeOff className="w-4 h-4" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* PATIENT HISTORY */}
      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.patientHistory')}</h2>
            {selectedPatient && (
              <p className="text-sm text-[var(--color-text-secondary)]">{t('doctor.viewing')}: <span className="text-[var(--color-primary)] font-medium cursor-pointer">{selectedPatient.name}</span></p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] rounded-lg px-3 py-2 border border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              <FiSearch className="w-4 h-4 text-[var(--color-text-secondary)] mr-2" />
              <input type="text" placeholder={t('doctor.searchPatients')} value={historySearch} onChange={(e) => setHistorySearch(e.target.value)}
                className="bg-transparent text-sm outline-none w-40 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
            </div>
          </div>
        </div>
        <div className="space-y-4">
          {patientHistory.length === 0 ? (
            <p className="text-center py-8 text-[var(--color-text-secondary)]">{t('common.noData')}</p>
          ) : patientHistory.map((rec) => (
            <div key={rec._id} className="flex gap-4 p-4 rounded-xl bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              <div className="w-10 h-10 rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center flex-shrink-0">
                <FiFileText className="w-5 h-5 text-[var(--color-primary)]" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{rec.issueOrProblem}</h4>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] text-[var(--color-primary)]">{t('common.consultation')}</span>
                </div>
                <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] line-clamp-2">{rec.prescriptionText}</p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-1">{new Date(rec.recordedAt).toLocaleDateString('en-IN')}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ADD RECORD MODAL */}
      {showAddRecord && <AddRecordModal onClose={() => setShowAddRecord(false)} onSave={() => { setShowAddRecord(false); fetchRecords(); }} />}
    </div>
  );
};

const AddRecordModal = ({ onClose, onSave }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState({ patientId: '', issueOrProblem: '', prescriptionText: '', recordedAt: new Date().toISOString().slice(0, 16), visibleToPatient: false });
  const [files, setFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selectedPatientName, setSelectedPatientName] = useState('');
  const [loading, setLoading] = useState(false);

  const searchPatients = async (q) => {
    setSearchQuery(q);
    if (q.length >= 1) {
      try {
        const { data } = await api.get(`/doctor/search-patients?q=${q}`);
        setSuggestions(data.patients || []);
      } catch (err) { setSuggestions([]); }
    } else {
      setSuggestions([]);
    }
  };

  const handleSubmit = async () => {
    if (!form.patientId || !form.issueOrProblem) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('patientId', form.patientId);
      formData.append('issueOrProblem', form.issueOrProblem);
      formData.append('prescriptionText', form.prescriptionText);
      formData.append('recordedAt', form.recordedAt);
      formData.append('visibleToPatient', form.visibleToPatient);
      files.forEach(f => formData.append('reportFiles', f));
      await api.post('/doctor/records', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      onSave();
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.addNewRecord')}</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"><FiX className="w-5 h-5" /></button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.time')}</label>
            <input type="datetime-local" value={form.recordedAt} onChange={(e) => setForm({...form, recordedAt: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" />
          </div>
          <div className="relative">
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.patientName')}</label>
            <input type="text" value={searchQuery || selectedPatientName} onChange={(e) => { searchPatients(e.target.value); setSelectedPatientName(''); setForm({...form, patientId: ''}); }}
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" />
            {suggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 card shadow-lg max-h-40 overflow-y-auto">
                {suggestions.map(p => (
                  <button key={p._id} onClick={() => { setForm({...form, patientId: p._id}); setSelectedPatientName(p.name); setSearchQuery(''); setSuggestions([]); }}
                    className="w-full text-left px-4 py-2 hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
                    {p.name} <span className="text-[var(--color-text-secondary)] text-xs">{p.patientId}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.issueProblem')}</label>
            <input type="text" value={form.issueOrProblem} onChange={(e) => setForm({...form, issueOrProblem: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.reports')}</label>
            <input type="file" multiple accept="image/*,.pdf" onChange={(e) => setFiles([...e.target.files])} className="text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.prescriptions')}</label>
            <textarea value={form.prescriptionText} onChange={(e) => setForm({...form, prescriptionText: e.target.value})} rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none resize-none" />
          </div>
          <button onClick={handleSubmit} disabled={loading}
            className="w-full py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-semibold transition-all disabled:opacity-50">
            {loading ? t('common.loading') : t('common.save')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
