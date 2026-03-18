import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import api from '../../services/api';
import { FiCamera, FiSun, FiMoon, FiGlobe, FiLogOut } from 'react-icons/fi';

const Profile = () => {
  const { t, i18n } = useTranslation();
  const { userProfile, refreshProfile, logout } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const [form, setForm] = useState({ name: '', phone: '', dob: '', gender: '' });
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const p = userProfile?.profile;
    if (p) setForm({ name: p.name || '', phone: p.phone || '', dob: p.dob ? new Date(p.dob).toISOString().split('T')[0] : '', gender: p.gender || '' });
  }, [userProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (photo) formData.append('photo', photo);
      await api.put('/patient/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const changeLang = (lang) => { i18n.changeLanguage(lang); localStorage.setItem('preferredLanguage', lang); };
  const profile = userProfile?.profile;

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Profile Card */}
      <div className="card p-6">
        <h1 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">{t('patient.profile')}</h1>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex justify-center">
            <label className="cursor-pointer">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-dashed border-[var(--color-border)]">
                {photo ? <img src={URL.createObjectURL(photo)} className="w-full h-full object-cover" /> : profile?.photo ? <img src={profile.photo} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-[var(--color-primary-light)] flex items-center justify-center"><FiCamera className="w-6 h-6 text-[var(--color-text-secondary)]" /></div>}
              </div>
              <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0])} className="hidden" />
            </label>
          </div>
          <p className="text-center text-xs text-[var(--color-primary)] font-medium">{profile?.patientId}</p>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('auth.fullName')}</label>
            <input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('auth.phone')}</label>
            <input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('auth.dob')}</label>
              <input type="date" value={form.dob} onChange={(e) => setForm({...form, dob: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('auth.gender')}</label>
              <select value={form.gender} onChange={(e) => setForm({...form, gender: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none">
                <option value="">—</option>
                <option value="Male">{t('auth.male')}</option>
                <option value="Female">{t('auth.female')}</option>
                <option value="Other">{t('auth.other')}</option>
              </select>
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-semibold transition-all disabled:opacity-50">
            {saved ? '✓ Saved!' : loading ? t('common.loading') : t('common.save')}
          </button>
        </form>
      </div>

      {/* Settings */}
      <div className="card p-6">
        <h2 className="font-bold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">{t('patient.systemSettings')}</h2>
        <div className="space-y-3">
          <button onClick={toggleDarkMode} className="w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors">
            <span className="flex items-center gap-3 text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
              {isDarkMode ? <FiSun className="w-4 h-4" /> : <FiMoon className="w-4 h-4" />} {t('common.darkMode')}
            </span>
            <div className={`w-10 h-6 rounded-full relative ${isDarkMode ? 'bg-[var(--color-primary)]' : 'bg-gray-300'}`}>
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${isDarkMode ? 'right-1' : 'left-1'}`}></div>
            </div>
          </button>
          <div className="px-4 py-3">
            <span className="flex items-center gap-3 text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2"><FiGlobe className="w-4 h-4" /> {t('common.changeLanguage')}</span>
            <div className="flex gap-2 ml-7">
              {[['en','English'],['hi','हिंदी'],['gu','ગુજરાતી']].map(([c,l]) => (
                <button key={c} onClick={() => changeLang(c)} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${i18n.language === c ? 'bg-[var(--color-primary)] text-white' : 'border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-[var(--color-text-secondary)]'}`}>{l}</button>
              ))}
            </div>
          </div>
          <button onClick={logout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-[var(--color-error)] hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
            <FiLogOut className="w-4 h-4" /> {t('auth.logout')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Profile;
