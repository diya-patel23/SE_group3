import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { Camera, Copy, RefreshCw, User, Briefcase, GraduationCap, MapPin, IndianRupee, FileText, Calendar, Languages } from 'lucide-react';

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
      setForm({
        name: p.name || '',
        specialization: p.specialization || '',
        qualifications: p.qualifications || '',
        experience: p.experience || '',
        clinicName: p.clinicName || '',
        clinicAddress: p.clinicAddress || '',
        consultationFee: p.consultationFee ?? '',
        bio: p.bio || '',
        availableDays: p.availableDays || [],
        languagesSpoken: (p.languagesSpoken || []).join(', ')
      });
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
    } catch (err) {
      console.error('Failed to save profile:', err);
    }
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
    <div className="max-w-3xl mx-auto py-8">
      <div className="bg-white dark:bg-[var(--color-dark-card)] rounded-[2rem] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] p-10 shadow-sm transition-colors duration-300">
        <h1 className="text-2xl font-bold text-[#1a2b4b] dark:text-[var(--color-dark-text-primary)] mb-8">
          Doctor Profile
        </h1>

        {/* Invite Code Wrapper */}
        <div className="mb-8 p-6 rounded-2xl bg-[#eff6ff] dark:bg-[#1e293b] border border-[#dbeafe] dark:border-[#334155]">
          <div className="flex items-center gap-2 text-[#2563eb] dark:text-[#60a5fa] mb-3">
            <RefreshCw className="w-4 h-4" />
            <p className="text-sm font-semibold uppercase tracking-wider">{t('doctor.inviteCode')}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <code className="text-xl font-mono font-bold text-[#1e40af] dark:text-[#93c5fd] bg-white dark:bg-[#0f172a] px-6 py-3 rounded-xl border border-[#bfdbfe] dark:border-[#1e293b] shadow-inner">
              {inviteCode}
            </code>
            <button onClick={() => copy(inviteCode, 'code')} className="px-4 py-3 rounded-xl bg-[#2563eb] text-white text-sm font-bold flex items-center gap-2 hover:bg-[#1d4ed8] transition-all shadow-md active:scale-95">
              <Copy className="w-4 h-4" /> {copied === 'code' ? 'Copied!' : 'Copy Code'}
            </button>
            <button onClick={() => copy(`${window.location.origin}/connect?code=${inviteCode}`, 'link')} className="px-4 py-3 rounded-xl border border-[#2563eb] text-[#2563eb] text-sm font-bold flex items-center gap-2 hover:bg-[#f0f9ff] transition-all active:scale-95">
              <Copy className="w-4 h-4" /> {copied === 'link' ? 'Copied!' : 'Invite Link'}
            </button>
            <button onClick={regenerate} className="ml-auto text-xs font-medium text-gray-500 hover:text-[#2563eb] flex items-center gap-1 transition-colors">
              <RefreshCw className="w-3 h-3" /> Regenerate
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-8">
          {/* Avatar Section */}
          <div className="flex justify-center mb-8">
            <label className="cursor-pointer relative group">
              <div className="w-32 h-32 rounded-full border-2 border-dashed border-gray-300 dark:border-gray-600 p-1 flex items-center justify-center transition-colors group-hover:border-[var(--color-primary)]">
                <div className="w-full h-full rounded-full overflow-hidden">
                  {photo ? (
                    <img src={URL.createObjectURL(photo)} alt="Preview" className="w-full h-full object-cover" />
                  ) : userProfile?.profile?.photo ? (
                    <img src={userProfile.profile.photo} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-[#f8fafc] dark:bg-[#0f172a] flex items-center justify-center">
                      <User className="w-12 h-12 text-gray-400" />
                    </div>
                  )}
                </div>
              </div>
              <div className="absolute bottom-1 right-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full p-2 shadow-md transition-transform group-hover:scale-110">
                <Camera className="w-4 h-4 text-gray-600 dark:text-gray-300" />
              </div>
              <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0])} className="hidden" />
            </label>
          </div>

          {/* Grid Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              ['name', 'Full Name', User],
              ['specialization', 'Specialization', Briefcase],
              ['qualifications', 'Degrees', GraduationCap],
              ['experience', 'Years Experience', Calendar, 'number'],
              ['clinicName', 'Clinic Name', Briefcase],
              ['consultationFee', 'Consultation Fee (₹)', IndianRupee, 'number']
            ].map(([k, l, Icon, type]) => (
              <div key={k}>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-widest">{l}</label>
                <div className="relative">
                  <input
                    type={type || 'text'}
                    autoComplete="off"
                    value={form[k] ?? ''}
                    min={type === 'number' ? "0" : undefined}
                    onChange={(e) => {
                      let val = e.target.value;
                      if (type === 'number') {
                        // Allow empty string while typing, but parse to number for storage
                        // The Math.max check happens on the server or on blur/submit
                        // But here we just keep it as is to allow typing
                      }
                      setForm({...form, [k]: val});
                    }}
                    className="w-full px-6 py-4 rounded-2xl border border-[#e5e7eb] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#1f2937] dark:text-white outline-none focus:border-[#2563eb] focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/20 transition-all text-lg"
                  />
                  <Icon className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                </div>
              </div>
            ))}
          </div>

          {/* Full Width Fields */}
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-widest">Clinic Address</label>
              <div className="relative">
                <input
                  autoComplete="off"
                  value={form.clinicAddress ?? ''}
                  onChange={(e) => setForm({...form, clinicAddress: e.target.value})}
                  className="w-full px-6 py-4 rounded-2xl border border-[#e5e7eb] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#1f2937] dark:text-white outline-none focus:border-[#2563eb] transition-all text-lg"
                />
                <MapPin className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-widest">About / Bio</label>
              <div className="relative">
                <textarea
                  value={form.bio ?? ''}
                  onChange={(e) => setForm({...form, bio: e.target.value})}
                  rows={4}
                  className="w-full px-6 py-4 rounded-2xl border border-[#e5e7eb] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#1f2937] dark:text-white outline-none focus:border-[#2563eb] transition-all text-lg resize-none"
                />
                <FileText className="absolute right-6 top-6 w-5 h-5 text-gray-400" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-3 uppercase tracking-widest">Available Days</label>
              <div className="flex flex-wrap gap-3">
                {DAYS.map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setForm({...form, availableDays: (form.availableDays || []).includes(d) ? form.availableDays.filter(x => x !== d) : [...(form.availableDays || []), d]})}
                    className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      (form.availableDays || []).includes(d)
                        ? 'bg-[#2563eb] text-white shadow-md'
                        : 'border border-[#e5e7eb] dark:border-[#334155] text-gray-500 dark:text-gray-400 hover:border-[#2563eb]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-widest">Languages Spoken</label>
              <div className="relative">
                <input
                  value={form.languagesSpoken ?? ''}
                  onChange={(e) => setForm({...form, languagesSpoken: e.target.value})}
                  placeholder="English, Hindi"
                  className="w-full px-6 py-4 rounded-2xl border border-[#e5e7eb] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#1f2937] dark:text-white outline-none focus:border-[#2563eb] transition-all text-lg"
                />
                <Languages className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-5 rounded-2xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xl font-bold transition-all shadow-lg shadow-blue-500/30 disabled:opacity-50 active:scale-[0.98] mt-4"
          >
            {saved ? '✓ Profile Saved' : loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
