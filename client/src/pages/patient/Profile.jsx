import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { Camera, User, Phone, Calendar, ChevronDown, UserCircle } from 'lucide-react';

const Profile = () => {
  const { t } = useTranslation();
  const { userProfile, refreshProfile } = useAuth();
  const [form, setForm] = useState({ name: '', phone: '', dob: '', gender: '' });
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const p = userProfile?.profile;
    if (p) {
      setForm({
        name: p.name || '',
        phone: p.phone || '',
        dob: p.dob ? new Date(p.dob).toISOString().split('T')[0] : '',
        gender: p.gender || ''
      });
    }
  }, [userProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (photo) formData.append('photo', photo);
      await api.put('/patient/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save profile:', err);
    }
    setLoading(false);
  };

  const profile = userProfile?.profile;

  return (
    <div className="max-w-xl mx-auto py-8">
      {/* Profile Card */}
      <div className="bg-white dark:bg-[var(--color-dark-card)] rounded-[2rem] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] p-10 shadow-sm transition-colors duration-300">
        <h1 className="text-2xl font-bold text-[#1a2b4b] dark:text-[var(--color-dark-text-primary)] mb-8">
          Profile
        </h1>

        <form onSubmit={handleSave} className="space-y-8">
          {/* Avatar Section */}
          <div className="flex justify-center mb-8">
            <label className="cursor-pointer relative group">
              <div className="w-32 h-32 rounded-full border-2 border-dashed border-gray-300 dark:border-gray-600 p-1 flex items-center justify-center transition-colors group-hover:border-[var(--color-primary)]">
                <div className="w-full h-full rounded-full overflow-hidden bg-[var(--color-primary-light)]/20 flex items-center justify-center">
                  {photo ? (
                    <img src={URL.createObjectURL(photo)} alt="Preview" className="w-full h-full object-cover" />
                  ) : (profile?.photo && profile.photo !== 'null' && profile.photo !== 'undefined' && profile.photo.trim() !== '') ? (
                    <>
                      <img 
                        src={profile.photo} 
                        alt="Profile" 
                        className="w-full h-full object-cover" 
                        onError={(e) => {
                          e.target.style.display = 'none';
                          if(e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                      <div className="hidden w-full h-full items-center justify-center bg-gray-100 dark:bg-gray-800">
                        <UserCircle className="w-20 h-20 text-[#1f2937] dark:text-[#f3f4f6] stroke-[1.5]" />
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                      <UserCircle className="w-20 h-20 text-[#1f2937] dark:text-[#f3f4f6] stroke-[1.5]" />
                    </div>
                  )}
                </div>
              </div>
              <div className="absolute bottom-1 right-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full p-2 shadow-md transition-transform group-hover:scale-110">
                <Camera className="w-4 h-4 text-gray-600 dark:text-gray-300" />
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files[0])}
                className="hidden"
              />
            </label>
          </div>

          {/* Form Fields */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-[#4b5563] dark:text-[#94a3b8] mb-2 uppercase tracking-wide">
                Full Name
              </label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter full name"
                className="w-full px-6 py-4 rounded-2xl border border-[#e5e7eb] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[#1f2937] dark:text-[var(--color-dark-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-light)]/20 transition-all text-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#4b5563] dark:text-[#94a3b8] mb-2 uppercase tracking-wide">
                Phone Number
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Enter phone number"
                className="w-full px-6 py-4 rounded-2xl border border-[#e5e7eb] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[#1f2937] dark:text-[var(--color-dark-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-light)]/20 transition-all text-lg"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#4b5563] dark:text-[#94a3b8] mb-2 uppercase tracking-wide">
                  Date of Birth
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={form.dob}
                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                    className="w-full px-6 py-4 rounded-2xl border border-[#e5e7eb] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[#1f2937] dark:text-[var(--color-dark-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-light)]/20 transition-all text-lg"
                  />
                  <Calendar className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#4b5563] dark:text-[#94a3b8] mb-2 uppercase tracking-wide">
                  Gender
                </label>
                <div className="relative">
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full appearance-none px-6 py-4 rounded-2xl border border-[#e5e7eb] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[#1f2937] dark:text-[var(--color-dark-text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[var(--color-primary-light)]/20 transition-all text-lg cursor-pointer"
                  >
                    <option value="">—</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-5 rounded-2xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xl font-bold transition-all shadow-lg shadow-blue-500/30 disabled:opacity-50 active:scale-[0.98] mt-4"
          >
            {saved ? '✓ Profile Saved' : loading ? 'Saving...' : 'Save'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
