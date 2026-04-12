import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import { FiArrowLeft, FiFileText, FiPaperclip, FiCalendar, FiEye, FiEyeOff, FiPlus, FiDownload } from 'react-icons/fi';

const PatientRecords = () => {
  const { t } = useTranslation();
  const { patientId, walkinName } = useParams();
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [patientName, setPatientName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatientRecords();
  }, [patientId, walkinName]);

  const fetchPatientRecords = async () => {
    try {
      let url = '/doctor/records';
      if (patientId) {
        url += `?patientId=${patientId}`;
      } else if (walkinName) {
        url += `?walkinName=${decodeURIComponent(walkinName)}`;
      }
      const { data } = await api.get(url);
      const recs = data.records || [];
      setRecords(recs);
      if (walkinName) {
        setPatientName(decodeURIComponent(walkinName));
      } else if (recs.length > 0) {
        const first = recs[0];
        setPatientName(first.isRegisteredPatient ? (first.patientId?.name || 'Patient') : (first.walkinPatientName || 'Walk-in Patient'));
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const toggleVisibility = async (recordId, visible) => {
    try {
      await api.put(`/doctor/records/${recordId}/visibility`, { visibleToPatient: !visible });
      setRecords(records.map(r => r._id === recordId ? { ...r, visibleToPatient: !visible } : r));
    } catch (err) { console.error(err); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--color-primary)]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/doctor/dashboard')}
          className="p-2 rounded-xl hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors">
          <FiArrowLeft className="w-5 h-5 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
            {t('doctor.recordsFor', { name: patientName })}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{records.length} {t('doctor.records').toLowerCase()}</p>
        </div>
      </div>

      {/* Records */}
      {records.length === 0 ? (
        <div className="card p-12 text-center">
          <FiFileText className="w-12 h-12 text-[var(--color-text-secondary)] mx-auto mb-3 opacity-30" />
          <p className="text-[var(--color-text-secondary)]">{t('common.noData')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((rec) => (
            <RecordCard key={rec._id} rec={rec} t={t} onToggleVisibility={toggleVisibility} />
          ))}
        </div>
      )}
    </div>
  );
};

const RecordCard = ({ rec, t, onToggleVisibility }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card p-5">
      <div className="flex gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center flex-shrink-0">
          <FiFileText className="w-6 h-6 text-[var(--color-primary)]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between mb-1">
            <div className="flex-1">
              <p className="text-sm font-semibold text-[var(--color-primary)]">{rec.issueOrProblem || 'No issue specified'}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] text-[var(--color-primary)] uppercase ml-2 flex-shrink-0">
              {t('common.consultation')}
            </span>
          </div>

          <div className="flex items-center gap-4 mt-2">
            <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1">
              <FiCalendar className="w-3 h-3" />
              {new Date(rec.recordedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              {' '}
              {new Date(rec.recordedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </p>
            <button
              onClick={() => onToggleVisibility(rec._id, rec.visibleToPatient)}
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded-lg transition-colors ${
                rec.visibleToPatient
                  ? 'text-[var(--color-success)] bg-green-50 dark:bg-green-900/20'
                  : 'text-[var(--color-text-secondary)] bg-gray-50 dark:bg-gray-800'
              }`}
              title={rec.visibleToPatient ? t('doctor.visibleToPatient') : t('doctor.hiddenFromPatient')}
            >
              {rec.visibleToPatient ? <FiEye className="w-3 h-3" /> : <FiEyeOff className="w-3 h-3" />}
              {rec.visibleToPatient ? t('doctor.visibleToPatient') : t('doctor.hiddenFromPatient')}
            </button>
          </div>

          {/* Report files — always visible */}
          {rec.reportFiles?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {rec.reportFiles.map((file, i) => (
                <a key={i} href={file} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-gray-700 border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-xs text-[var(--color-primary)] font-medium hover:border-[var(--color-primary)] hover:bg-gray-50 transition-colors">
                  <FiDownload className="w-3 h-3" /> Report {i + 1}
                </a>
              ))}
            </div>
          )}
          {rec.prescriptionFile && (
            <div className="mt-2">
              <a href={rec.prescriptionFile} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-gray-700 border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-xs text-[var(--color-primary)] font-medium hover:border-[var(--color-primary)] hover:bg-gray-50 transition-colors">
                <FiDownload className="w-3 h-3" /> Prescription File
              </a>
            </div>
          )}

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
            <div className="flex items-center gap-2">
              {rec.reportFiles?.length > 0 && (
                <span className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1">
                  <FiPaperclip className="w-3 h-3" /> {rec.reportFiles.length} report(s)
                </span>
              )}
            </div>
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-[10px] font-bold text-[var(--color-primary)] hover:underline flex items-center gap-1"
            >
              {expanded ? t('common.close').toUpperCase() : t('doctor.viewFullSummary')}
              <FiPlus className={`w-3 h-3 transition-transform ${expanded ? 'rotate-45' : ''}`} />
            </button>
          </div>

          {expanded && (
            <div className="mt-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 space-y-3">
              <div>
                <p className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1">{t('doctor.prescriptions')}</p>
                <p className="text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] whitespace-pre-wrap">
                  {rec.prescriptionText || 'No prescriptions provided'}
                </p>
              </div>
              {rec.prescriptionFile && (
                <a href={rec.prescriptionFile} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-gray-700 border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-xs text-[var(--color-primary)] font-medium hover:bg-gray-50 transition-colors">
                  <FiDownload className="w-3 h-3" /> Prescription File
                </a>
              )}
              {rec.reportFiles?.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-2">{t('doctor.reports')}</p>
                  <div className="flex flex-wrap gap-2">
                    {rec.reportFiles.map((file, i) => (
                      <a key={i} href={file} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-gray-700 border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-xs text-[var(--color-primary)] font-medium hover:bg-gray-50 transition-colors">
                        <FiPaperclip className="w-3 h-3" /> Report {i + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PatientRecords;
