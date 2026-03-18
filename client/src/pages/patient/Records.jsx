import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import { FiFileText, FiSearch, FiDownload } from 'react-icons/fi';

const Records = () => {
  const { t } = useTranslation();
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/patient/records');
        setRecords(data.records || []);
      } catch (err) { console.error(err); }
    };
    fetch();
  }, []);

  const filtered = records.filter(r => !search || r.issueOrProblem?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('patient.myRecords')}</h1>
        <div className="flex items-center bg-white dark:bg-[var(--color-dark-card)] rounded-xl px-4 py-2 border border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
          <FiSearch className="w-4 h-4 text-[var(--color-text-secondary)] mr-2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('patient.searchRecords')}
            className="bg-transparent text-sm outline-none w-40 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="card p-12 text-center"><p className="text-[var(--color-text-secondary)]">{t('common.noData')}</p></div>
      ) : (
        <div className="space-y-4">
          {filtered.map(rec => (
            <div key={rec._id} className="card p-5">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center flex-shrink-0">
                  <FiFileText className="w-5 h-5 text-[var(--color-primary)]" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{rec.issueOrProblem}</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] text-[var(--color-primary)]">{t('common.consultation')}</span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] mb-2">{new Date(rec.recordedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                  {rec.prescriptionText && <p className="text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-3">{rec.prescriptionText}</p>}
                  <div className="flex gap-2">
                    {rec.reportFiles?.map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-xs text-[var(--color-primary)] hover:border-[var(--color-primary)]">
                        <FiDownload className="w-3 h-3" /> Report {i + 1}
                      </a>
                    ))}
                    {rec.prescriptionFile && (
                      <a href={rec.prescriptionFile} target="_blank" rel="noreferrer" className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-xs text-[var(--color-primary)] hover:border-[var(--color-primary)]">
                        <FiDownload className="w-3 h-3" /> Prescription
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Records;
