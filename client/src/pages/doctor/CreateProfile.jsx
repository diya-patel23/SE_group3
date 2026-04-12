import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { FiUpload, FiCamera } from 'react-icons/fi';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const CreateProfile = () => {
  const { t } = useTranslation();
  const { setUserProfile, userProfile } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', specialization: '', qualifications: '', experience: '0',
    clinicName: '', clinicAddress: '', consultationFee: '0', bio: '',
    availableDays: [], languagesSpoken: '',
  });
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      availableDays: prev.availableDays.includes(day) ? prev.availableDays.filter((d) => d !== day) : [...prev.availableDays, day],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Required';
    if (!form.specialization.trim()) errs.specialization = 'Required';
    if (form.consultationFee === '' || form.consultationFee === null || form.consultationFee === undefined) errs.consultationFee = 'Required';
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'availableDays') formData.append(k, JSON.stringify(v));
        else if (k === 'languagesSpoken') formData.append(k, JSON.stringify(v.split(',').map(s => s.trim()).filter(Boolean)));
        else formData.append(k, v);
      });
      if (photo) formData.append('photo', photo);

      const { data } = await api.post('/doctor/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setUserProfile((prev) => ({ ...prev, profile: data.profile, profileCompleted: true }));
      navigate('/doctor/dashboard');
    } catch (err) {
      setErrors({ general: err.response?.data?.error || 'Failed to save profile' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-light)] via-white to-[var(--color-primary-light)] dark:from-[var(--color-dark-bg)] dark:via-[var(--color-dark-card)] dark:to-[var(--color-dark-bg)] flex items-center justify-center p-4">
      <div className="card w-full max-w-2xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.createProfile')}</h1>
          <p className="text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] mt-1">{t('doctor.createProfileSub')}</p>
        </div>

        {errors.general && <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-[var(--color-error)] text-sm">{errors.general}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Photo Upload */}
          <div className="flex justify-center">
            <label className="relative cursor-pointer group">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-dashed border-[var(--color-border)] dark:border-[var(--color-dark-border)] group-hover:border-[var(--color-primary)] transition-colors">
                {photoPreview ? (
                  <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)]">
                    <FiCamera className="w-8 h-8 text-[var(--color-text-secondary)]" />
                  </div>
                )}
              </div>
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              <span className="block text-center text-xs text-[var(--color-text-secondary)] mt-1">{t('doctor.profilePhoto')}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label={t('auth.fullName')} value={form.name} onChange={(v) => setForm({...form, name: v})} error={errors.name} />
            <Field label={t('doctor.specialization')} value={form.specialization} onChange={(v) => setForm({...form, specialization: v})} error={errors.specialization} />
            <Field label={t('doctor.qualifications')} value={form.qualifications} onChange={(v) => setForm({...form, qualifications: v})} />
            <Field label={t('doctor.experience')} value={form.experience} onChange={(v) => setForm({...form, experience: Math.max(0, parseInt(v) || 0).toString()})} type="number" min="0" />
            <Field label={t('doctor.clinicName')} value={form.clinicName} onChange={(v) => setForm({...form, clinicName: v})} />
            <Field label={t('doctor.consultationFee')} value={form.consultationFee} onChange={(v) => setForm({...form, consultationFee: Math.max(0, parseFloat(v) || 0).toString()})} type="number" min="0" error={errors.consultationFee} placeholder="0" />
          </div>

          <Field label={t('doctor.clinicAddress')} value={form.clinicAddress} onChange={(v) => setForm({...form, clinicAddress: v})} />
          
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{t('doctor.bio')}</label>
            <textarea
              value={form.bio} onChange={(e) => setForm({...form, bio: e.target.value})} rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] outline-none focus:border-[var(--color-primary)] resize-none"
            />
          </div>

          {/* Available Days */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">{t('doctor.availableDays')}</label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <button key={day} type="button" onClick={() => toggleDay(day)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${form.availableDays.includes(day) ? 'bg-[var(--color-primary)] text-white shadow-md' : 'bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] text-[var(--color-text-secondary)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:border-[var(--color-primary)]'}`}>
                  {t(`doctor.${day.toLowerCase()}day`) || day}
                </button>
              ))}
            </div>
          </div>

          <Field label={t('doctor.languagesSpoken')} value={form.languagesSpoken} onChange={(v) => setForm({...form, languagesSpoken: v})} placeholder="English, Hindi, Gujarati" />

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-semibold shadow-lg shadow-[var(--color-primary)]/25 transition-all disabled:opacity-50">
            {loading ? t('common.loading') : t('doctor.saveAndContinue')}
          </button>
        </form>
      </div>
    </div>
  );
};

const Field = ({ label, value, onChange, error, type = 'text', placeholder, ...props }) => (
  <div>
    <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{label}</label>
    <input
      type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
      autoComplete="off"
      {...props}
      className={`w-full px-4 py-2.5 rounded-xl border ${error ? 'border-[var(--color-error)]' : 'border-[var(--color-border)] dark:border-[var(--color-dark-border)]'} bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] placeholder-[var(--color-text-secondary)] outline-none focus:border-[var(--color-primary)] transition-all`}
    />
    {error && <p className="text-[var(--color-error)] text-xs mt-1">{error}</p>}
  </div>
);

export default CreateProfile;
