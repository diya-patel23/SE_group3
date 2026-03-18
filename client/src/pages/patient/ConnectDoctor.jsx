import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { FiSearch, FiLink, FiUser } from 'react-icons/fi';

const ConnectDoctor = () => {
  const { t } = useTranslation();
  const { refreshProfile, setUserProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('code') ? 'code' : 'search');
  const [searchQuery, setSearchQuery] = useState('');
  const [inviteCode, setInviteCode] = useState(searchParams.get('code') || '');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const searchDoctors = async (q) => {
    setSearchQuery(q);
    if (q.length < 1) { setResults([]); return; }
    try {
      const { data } = await api.get(`/patient/search-doctors?q=${q}`);
      setResults(data.doctors || []);
    } catch (err) { setResults([]); }
  };

  const connectByCode = async () => {
    if (!inviteCode.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/patient/connect-doctor', { inviteCode: inviteCode.trim() });
      setUserProfile(prev => ({ ...prev, connectedDoctorId: data.doctor._id, profile: { ...prev.profile, connectedDoctorId: data.doctor } }));
      navigate('/patient/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to connect');
    }
    setLoading(false);
  };

  const connectById = async (doctorId) => {
    setLoading(true);
    try {
      const { data } = await api.post('/patient/connect-doctor', { doctorId });
      setUserProfile(prev => ({ ...prev, connectedDoctorId: data.doctor._id, profile: { ...prev.profile, connectedDoctorId: data.doctor } }));
      navigate('/patient/dashboard');
    } catch (err) { setError(err.response?.data?.error || 'Failed'); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] p-4">
      <div className="card w-full max-w-lg p-8">
        <div className="text-center mb-8 relative">
          <button 
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }} 
            className="absolute top-0 right-0 text-sm text-[var(--color-primary)] hover:underline"
          >
            {t('common.logout') || 'Logout'}
          </button>
          <div className="w-16 h-16 bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] rounded-full flex items-center justify-center mx-auto mb-4">
            <FiUser className="w-8 h-8 text-[var(--color-primary)]" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('patient.connectDoctor')}</h1>
        </div>
        {error && <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-[var(--color-error)] text-sm">{error}</div>}
        {/* Tabs */}
        <div className="flex mb-6 bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] rounded-xl p-1">
          <button onClick={() => setTab('search')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${tab === 'search' ? 'bg-white dark:bg-[var(--color-dark-card)] text-[var(--color-primary)] shadow' : 'text-[var(--color-text-secondary)]'}`}>
            <FiSearch className="inline w-4 h-4 mr-1" /> {t('common.search')}
          </button>
          <button onClick={() => setTab('code')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all ${tab === 'code' ? 'bg-white dark:bg-[var(--color-dark-card)] text-[var(--color-primary)] shadow' : 'text-[var(--color-text-secondary)]'}`}>
            <FiLink className="inline w-4 h-4 mr-1" /> Invite Code
          </button>
        </div>
        {tab === 'search' ? (
          <div>
            <input type="text" value={searchQuery} onChange={(e) => searchDoctors(e.target.value)} placeholder={t('patient.searchDoctor')}
              className="w-full px-4 py-3 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none focus:border-[var(--color-primary)] mb-4" />
            <div className="space-y-3">
              {results.map(doc => (
                <div key={doc._id} className="flex items-center justify-between p-4 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:border-[var(--color-primary)] transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--color-primary-light)]">
                      {doc.photo ? <img src={doc.photo} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FiUser className="w-5 h-5 text-[var(--color-primary)]" /></div>}
                    </div>
                    <div>
                      <p className="font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{doc.name}</p>
                      <p className="text-xs text-[var(--color-text-secondary)]">{doc.specialization}</p>
                    </div>
                  </div>
                  <button onClick={() => connectById(doc._id)} disabled={loading}
                    className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-sm font-medium hover:bg-[var(--color-primary-dark)] transition-colors disabled:opacity-50">
                    {t('patient.connect')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] mb-3">{t('patient.inviteCodeInput')}</p>
            <input type="text" value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} placeholder="XXXXXXXX"
              className="w-full px-4 py-3 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-center text-lg font-mono tracking-widest text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none focus:border-[var(--color-primary)] mb-4" />
            <button onClick={connectByCode} disabled={loading || !inviteCode.trim()}
              className="w-full py-3 rounded-xl bg-[var(--color-primary)] text-white font-semibold hover:bg-[var(--color-primary-dark)] transition-all disabled:opacity-50">
              {loading ? t('common.loading') : t('patient.connect')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConnectDoctor;
