import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { FiPlus, FiPaperclip, FiFileText, FiSearch, FiCalendar, FiEye, FiEyeOff, FiX, FiUser, FiUploadCloud, FiDownload, FiTrash2 } from 'react-icons/fi';

const Dashboard = () => {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [showAddRecord, setShowAddRecord] = useState(false);
  const [patientHistory, setPatientHistory] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [includeIssues, setIncludeIssues] = useState(false);
  const [allRecords, setAllRecords] = useState([]);


  useEffect(() => {
    fetchTodayAppointments();
    fetchRecords();
  }, []);

  // Debounced search for patient history
  useEffect(() => {
    const timer = setTimeout(() => {
      if (historySearch.length >= 1) {
        searchHistory(historySearch);
      } else {
        // Reset to default 3 deduplicated cards
        setPatientHistory(getDeduplicatedRecords(allRecords));
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [historySearch, includeIssues]);

  const getDeduplicatedRecords = (recs) => {
    // Show only the most recent record per unique patient, max 3
    const seen = new Map();
    for (const r of recs) {
      const key = r.isRegisteredPatient !== false ? r.patientId?._id : `walkin_${r.walkinPatientName}`;
      if (key && !seen.has(key)) {
        seen.set(key, r);
      }
    }
    return [...seen.values()].slice(0, 3);
  };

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
      const recs = data.records || [];
      setRecords(recs);
      setAllRecords(recs);
      setPatientHistory(getDeduplicatedRecords(recs));
    } catch (err) { console.error(err); }
  };

  const searchHistory = async (q) => {
    try {
      const { data } = await api.get(`/doctor/records?search=${q}&includeIssues=${includeIssues}`);
      // Deduplicate search results too (1 per patient)
      setPatientHistory(getDeduplicatedRecords(data.records || []));
    } catch (err) { console.error(err); }
  };



  const toggleVisibility = async (recordId, visible) => {
    try {
      await api.put(`/doctor/records/${recordId}/visibility`, { visibleToPatient: !visible });
      setRecords(records.map(r => r._id === recordId ? { ...r, visibleToPatient: !visible } : r));
    } catch (err) { console.error(err); }
  };

  const getPatientName = (rec) => {
    if (rec.isRegisteredPatient !== false) return rec.patientId?.name || 'Unknown';
    return rec.walkinPatientName || t('doctor.walkinPatient');
  };

  const handlePatientClick = (rec) => {
    if (rec.isRegisteredPatient !== false && rec.patientId?._id) {
      navigate(`/doctor/patient/${rec.patientId._id}/records`);
    } else if (rec.isRegisteredPatient === false && rec.walkinPatientName) {
      navigate(`/doctor/walkin/${encodeURIComponent(rec.walkinPatientName)}/records`);
    }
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
                  <td className="py-3 px-4 font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] cursor-pointer hover:text-[var(--color-primary)]"
                    onClick={() => handlePatientClick(rec)}>
                    {getPatientName(rec)}
                    {rec.isRegisteredPatient === false && <span className="ml-1 text-[10px] text-[var(--color-text-secondary)]">(walk-in)</span>}
                  </td>
                  <td className="py-3 px-4 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{rec.issueOrProblem}</td>
                  <td className="py-3 px-4">
                    {rec.reportFiles?.length > 0 && (
                      <div className="flex items-center gap-1">
                        {rec.reportFiles.map((url, i) => (
                          <a key={i} href={url} target="_blank" rel="noopener noreferrer" title={`Report ${i + 1}`}
                            className="p-1 text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] rounded transition-colors">
                            <FiDownload className="w-4 h-4" />
                          </a>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {rec.prescriptionText && (
                      <button onClick={() => handlePatientClick(rec)} className="text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] p-1 rounded transition-colors" title="View prescription">
                        <FiFileText className="w-4 h-4" />
                      </button>
                    )}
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
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.patientHistory')}</h2>
          <div className="flex items-center gap-3">
            <div className="relative w-full md:w-72">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
              <input
                type="text"
                placeholder={t('doctor.searchPatients')}
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] whitespace-nowrap cursor-pointer select-none">
              <input type="checkbox" checked={includeIssues} onChange={(e) => setIncludeIssues(e.target.checked)}
                className="rounded border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]" />
              Search in issues
            </label>
          </div>
        </div>
        <div className="space-y-4">
          {patientHistory.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/20 rounded-2xl border-2 border-dashed border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              <p className="text-[var(--color-text-secondary)] font-medium">
                {historySearch ? t('doctor.noPatients') : t('common.noData')}
              </p>
            </div>
          ) : patientHistory.map((rec) => (
            <div key={rec._id} className="flex gap-4 p-5 rounded-2xl bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handlePatientClick(rec)}>
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center flex-shrink-0">
                <FiUser className="w-6 h-6 text-[var(--color-primary)]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-1">
                  <h4 className="font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] truncate">
                    {getPatientName(rec)}
                  </h4>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] text-[var(--color-primary)] uppercase ml-2 flex-shrink-0">
                    {t('common.consultation')}
                  </span>
                </div>
                <p className="text-sm text-[var(--color-text-secondary)] mb-2">{rec.issueOrProblem}</p>
                {rec.reportFiles?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2" onClick={(e) => e.stopPropagation()}>
                    {rec.reportFiles.map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-gray-700 border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-xs text-[var(--color-primary)] font-medium hover:border-[var(--color-primary)] transition-colors">
                        <FiDownload className="w-3 h-3" /> Report {i + 1}
                      </a>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1">
                    <FiCalendar className="w-3 h-3" />
                    {new Date(rec.recordedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                  {rec.isRegisteredPatient !== false && rec.patientId?._id && (
                    <span className="text-[10px] font-bold text-[var(--color-primary)]">{t('doctor.viewFullSummary')}</span>
                  )}
                </div>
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
  // Use local time (not UTC) for the default datetime-local value
  const getLocalDatetime = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    const local = new Date(now.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  };
  const [form, setForm] = useState({ patientId: '', walkinPatientName: '', issueOrProblem: '', prescriptionText: '', recordedAt: getLocalDatetime(), visibleToPatient: false });
  const [files, setFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selectedPatientName, setSelectedPatientName] = useState('');
  const [isWalkin, setIsWalkin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [issueSuggestions, setIssueSuggestions] = useState([]);
  const justSelectedRef = useRef(false);

  const searchPatients = async (q) => {
    setSearchQuery(q);
    // If typing, reset selection
    setSelectedPatientName('');
    setForm(prev => ({ ...prev, patientId: '' }));
    setIsWalkin(false);

    if (q.length >= 1) {
      try {
        const { data } = await api.get(`/doctor/search-patients?q=${q}`);
        setSuggestions(data.patients || []);
      } catch (err) { setSuggestions([]); }
    } else {
      setSuggestions([]);
    }
  };

  const selectPatient = (p) => {
    justSelectedRef.current = true;
    if (p.isWalkin) {
      // Walk-in patient from suggestions
      setForm(prev => ({ ...prev, patientId: '', walkinPatientName: p.name, visibleToPatient: false }));
      setSelectedPatientName(p.name);
      setSearchQuery('');
      setSuggestions([]);
      setIsWalkin(true);
    } else {
      setForm(prev => ({ ...prev, patientId: p._id, walkinPatientName: '' }));
      setSelectedPatientName(p.name);
      setSearchQuery('');
      setSuggestions([]);
      setIsWalkin(false);
    }
  };

  const handleBlur = () => {
    // If user typed a name but didn't select from dropdown → walk-in
    setTimeout(() => {
      if (justSelectedRef.current) {
        justSelectedRef.current = false;
        return;
      }
      setSearchQuery(prev => {
        if (prev && !form.patientId) {
          setIsWalkin(true);
          setForm(f => ({ ...f, walkinPatientName: prev, visibleToPatient: false }));
          setSuggestions([]);
        }
        return prev;
      });
    }, 250);
  };

  const handleSubmit = async () => {
    if ((!form.patientId && !isWalkin) || !form.issueOrProblem) return;
    setLoading(true);
    try {
      const formData = new FormData();
      if (form.patientId) {
        formData.append('patientId', form.patientId);
      } else {
        formData.append('walkinPatientName', form.walkinPatientName || searchQuery);
      }
      formData.append('issueOrProblem', form.issueOrProblem);
      formData.append('prescriptionText', form.prescriptionText);
      formData.append('recordedAt', form.recordedAt);
      formData.append('visibleToPatient', form.visibleToPatient);
      files.forEach(f => formData.append('reportFiles', f));
      await api.post('/doctor/records', formData);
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
            <input type="text" value={searchQuery || selectedPatientName}
              onChange={(e) => searchPatients(e.target.value)}
              onBlur={handleBlur}
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" />
            {suggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 card shadow-lg max-h-40 overflow-y-auto">
                {suggestions.map(p => (
                  <button key={p._id}
                    onMouseDown={(e) => { e.preventDefault(); selectPatient(p); }}
                    className="w-full text-left px-4 py-2 hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
                    {p.name} {p.isWalkin
                      ? <span className="text-[var(--color-warning)] text-xs italic">(walk-in)</span>
                      : <span className="text-[var(--color-text-secondary)] text-xs">{p.patientId}</span>}
                  </button>
                ))}
              </div>
            )}
            {isWalkin && (
              <p className="text-xs text-[var(--color-warning)] mt-1 italic">{t('doctor.walkinLabel')}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.issueProblem')}</label>
            <div className="relative">
              <input type="text" value={form.issueOrProblem} onChange={async (e) => {
                const val = e.target.value;
                setForm({...form, issueOrProblem: val});
                if (val.length >= 1) {
                  try {
                    const { data } = await api.get(`/doctor/suggestions?field=issue&q=${val}`);
                    setIssueSuggestions(data.suggestions || []);
                  } catch (err) { setIssueSuggestions([]); }
                } else {
                  setIssueSuggestions([]);
                }
              }}
                onBlur={() => setTimeout(() => setIssueSuggestions([]), 200)}
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" />
              {issueSuggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-1 card shadow-lg max-h-40 overflow-y-auto">
                  {issueSuggestions.map((s, i) => (
                    <button key={i} onClick={() => { setForm(prev => ({...prev, issueOrProblem: s})); setIssueSuggestions([]); }}
                      className="w-full text-left px-4 py-2 hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.reports')}</label>
            <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-xl cursor-pointer hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/30 dark:hover:bg-[var(--color-dark-primary-light)]/30 transition-all">
              <FiUploadCloud className="w-8 h-8 text-[var(--color-text-secondary)] mb-1" />
              <span className="text-sm text-[var(--color-text-secondary)]">Click to upload files</span>
              <span className="text-[10px] text-[var(--color-text-secondary)] mt-0.5">Images or PDF (max 5)</span>
              <input type="file" multiple accept="image/*,.pdf" onChange={(e) => setFiles(prev => [...prev, ...e.target.files])} className="hidden" />
            </label>
            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {files.map((f, i) => (
                  <span key={i} className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] text-[var(--color-primary)]">
                    <FiPaperclip className="w-3 h-3" />
                    {f.name}
                    <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="ml-0.5 hover:text-[var(--color-error)] transition-colors">
                      <FiX className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.prescriptions')}</label>
            <textarea value={form.prescriptionText} onChange={(e) => setForm({...form, prescriptionText: e.target.value})} rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none resize-none" />
          </div>
          {!isWalkin && (
            <label className="flex items-center gap-2 text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
              <input type="checkbox" checked={form.visibleToPatient} onChange={(e) => setForm({...form, visibleToPatient: e.target.checked})} className="rounded" />
              {t('doctor.visibleToPatient')}
            </label>
          )}
          <button onClick={handleSubmit} disabled={loading || (!form.patientId && !isWalkin)}
            className="w-full py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-semibold transition-all disabled:opacity-50">
            {loading ? t('common.loading') : t('common.save')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
