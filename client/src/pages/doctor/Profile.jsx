import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { FiCamera, FiCopy, FiRefreshCw } from 'react-icons/fi';

const Profile = () => {
  const { t } = useTranslation();
  const { userProfile, refreshProfile } = useAuth();
  const [form, setForm] = useState({});
  const [inviteCode, setInviteCode] = useState('');
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    const p = userProfile?.profile;
    if (p) {
      setForm({ name: p.name || '', specialization: p.specialization || '', qualifications: p.qualifications || '', experience: p.experience || '', clinicName: p.clinicName || '', clinicAddress: p.clinicAddress || '', consultationFee: p.consultationFee || '', bio: p.bio || '', availableDays: p.availableDays || [], languagesSpoken: (p.languagesSpoken || []).join(', ') });
      setInviteCode(p.inviteCode || '');
    }
  }, [userProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'availableDays') formData.append(k, JSON.stringify(v));
        else if (k === 'languagesSpoken') formData.append(k, JSON.stringify(v.split(',').map(s => s.trim()).filter(Boolean)));
        else formData.append(k, v);
      });
      if (photo) formData.append('photo', photo);
      await api.put('/doctor/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const regenerate = async () => {
    try {
      const { data } = await api.get('/doctor/invite-code?regenerate=true');
      setInviteCode(data.inviteCode);
    } catch (err) { console.error(err); }
  };

  const copy = (text, type) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(''), 2000);
  };

  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card p-8">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-6">{t('doctor.profile')}</h1>
        {/* Invite Code */}
        <div className="mb-6 p-4 rounded-xl bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] border border-[var(--color-primary)]/20">
          <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">{t('doctor.inviteCode')}</p>
          <div className="flex items-center gap-2 flex-wrap">
            <code className="text-lg font-mono font-bold text-[var(--color-primary)] bg-white dark:bg-[var(--color-dark-card)] px-4 py-2 rounded-lg">{inviteCode}</code>
            <button onClick={() => copy(inviteCode, 'code')} className="px-3 py-2 rounded-lg bg-[var(--color-primary)] text-white text-xs font-medium flex items-center gap-1">
              <FiCopy className="w-3 h-3" /> {copied === 'code' ? '✓ Copied' : t('doctor.copyCode')}
            </button>
            <button onClick={() => copy(`${window.location.origin}/connect?code=${inviteCode}`, 'link')} className="px-3 py-2 rounded-lg border border-[var(--color-primary)] text-[var(--color-primary)] text-xs font-medium flex items-center gap-1">
              <FiCopy className="w-3 h-3" /> {copied === 'link' ? '✓ Copied' : t('doctor.copyInviteLink')}
            </button>
            <button onClick={regenerate} className="px-3 py-2 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-xs flex items-center gap-1 text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]">
              <FiRefreshCw className="w-3 h-3" /> {t('doctor.regenerateCode')}
            </button>
          </div>
        </div>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex justify-center"><label className="cursor-pointer"><div className="w-20 h-20 rounded-full overflow-hidden border-2 border-dashed border-[var(--color-border)]">{photo ? <img src={URL.createObjectURL(photo)} className="w-full h-full object-cover" /> : userProfile?.profile?.photo ? <img src={userProfile.profile.photo} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-[var(--color-primary-light)] flex items-center justify-center"><FiCamera className="w-6 h-6 text-[var(--color-text-secondary)]" /></div>}</div><input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0])} className="hidden" /></label></div>
          <div className="grid grid-cols-2 gap-4">
            {[['name', t('auth.fullName')], ['specialization', t('doctor.specialization')], ['qualifications', t('doctor.qualifications')], ['experience', t('doctor.experience'), 'number'], ['clinicName', t('doctor.clinicName')], ['consultationFee', t('doctor.consultationFee'), 'number']].map(([k, l, type]) => (
              <div key={k}><label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{l}</label><input type={type || 'text'} value={form[k] || ''} onChange={(e) => setForm({...form, [k]: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none focus:border-[var(--color-primary)]" /></div>
            ))}
          </div>
          <div><label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.clinicAddress')}</label><input value={form.clinicAddress || ''} onChange={(e) => setForm({...form, clinicAddress: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" /></div>
          <div><label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.bio')}</label><textarea value={form.bio || ''} onChange={(e) => setForm({...form, bio: e.target.value})} rows={3} className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none resize-none" /></div>
          <div><label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">{t('doctor.availableDays')}</label><div className="flex flex-wrap gap-2">{DAYS.map(d => <button key={d} type="button" onClick={() => setForm({...form, availableDays: (form.availableDays || []).includes(d) ? form.availableDays.filter(x => x !== d) : [...(form.availableDays || []), d]})} className={`px-3 py-1.5 rounded-lg text-sm ${(form.availableDays || []).includes(d) ? 'bg-[var(--color-primary)] text-white' : 'border border-[var(--color-border)] dark:border-[var(--color-dark-border)] text-[var(--color-text-secondary)]'}`}>{d}</button>)}</div></div>
          <div><label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1">{t('doctor.languagesSpoken')}</label><input value={form.languagesSpoken || ''} onChange={(e) => setForm({...form, languagesSpoken: e.target.value})} placeholder="English, Hindi" className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none" /></div>
          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-semibold transition-all disabled:opacity-50">
            {saved ? '✓ Saved!' : loading ? t('common.loading') : t('doctor.saveChanges')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
