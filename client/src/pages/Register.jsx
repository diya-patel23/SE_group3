import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { FiUser, FiMail, FiLock, FiPhone, FiCalendar, FiEye, FiEyeOff } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';

const Register = () => {
  const { t } = useTranslation();
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '', dob: '', gender: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Minimum 6 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (!form.phone.trim()) e.phone = 'Phone is required';
    else if (!/^\d{10}$/.test(form.phone)) e.phone = 'Phone number must be exactly 10 digits';
    if (!form.dob) e.dob = 'Date of birth is required';
    if (!form.gender) e.gender = 'Gender is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.phone, form.dob, form.gender);
      navigate('/patient/dashboard');
    } catch (err) {
      setErrors({ general: err.response?.data?.error || err.message || 'Registration failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate('/patient/dashboard');
    } catch (err) {
      setErrors({ general: err.message });
    } finally {
      setLoading(false);
    }
  };

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const inputClass = (field) =>
    `w-full pl-10 pr-4 py-2.5 rounded-xl border ${errors[field] ? 'border-[var(--color-error)]' : 'border-[var(--color-border)] dark:border-[var(--color-dark-border)]'} bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] placeholder-[var(--color-text-secondary)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 outline-none transition-all`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[var(--color-primary-light)] via-white to-[var(--color-primary-light)] dark:from-[var(--color-dark-bg)] dark:via-[var(--color-dark-card)] dark:to-[var(--color-dark-bg)] p-4">
      <div className="card w-full max-w-lg p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-[var(--color-primary)] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <span className="text-white text-2xl font-bold">⚕</span>
          </div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('auth.registerTitle')}</h1>
          <p className="text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] mt-1">{t('auth.registerSubtitle')}</p>
        </div>

        {errors.general && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-[var(--color-error)] text-sm">{errors.general}</div>
        )}

        <button onClick={handleGoogleRegister} disabled={loading}
          className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-card)] hover:bg-gray-50 dark:hover:bg-[var(--color-dark-bg)] transition-all font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] shadow-sm mb-6">
          <FcGoogle className="w-5 h-5" />
          {t('auth.continueWithGoogle')}
        </button>

        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 h-px bg-[var(--color-border)] dark:bg-[var(--color-dark-border)]"></div>
          <span className="text-xs text-[var(--color-text-secondary)] uppercase">or</span>
          <div className="flex-1 h-px bg-[var(--color-border)] dark:bg-[var(--color-dark-border)]"></div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{t('auth.fullName')}</label>
            <div className="relative">
              <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
              <input type="text" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="John Doe" className={inputClass('name')} />
            </div>
            {errors.name && <p className="text-[var(--color-error)] text-xs mt-1">{errors.name}</p>}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{t('auth.email')}</label>
            <div className="relative">
              <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
              <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="patient@email.com" className={inputClass('email')} />
            </div>
            {errors.email && <p className="text-[var(--color-error)] text-xs mt-1">{errors.email}</p>}
          </div>

          {/* Password row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{t('auth.password')}</label>
              <div className="relative">
                <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
                <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="••••••" className={inputClass('password')} />
              </div>
              {errors.password && <p className="text-[var(--color-error)] text-xs mt-1">{errors.password}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{t('auth.confirmPassword')}</label>
              <div className="relative">
                <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
                <input type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} placeholder="••••••" className={inputClass('confirmPassword')} />
              </div>
              {errors.confirmPassword && <p className="text-[var(--color-error)] text-xs mt-1">{errors.confirmPassword}</p>}
            </div>
          </div>

          {/* Phone + DOB */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{t('auth.phone')}</label>
              <div className="relative">
                <FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
                <input type="tel" value={form.phone} onChange={(e) => { const val = e.target.value.replace(/\D/g, '').slice(0, 10); update('phone', val); }} placeholder="9876543210" maxLength={10} className={inputClass('phone')} />
              </div>
              {errors.phone && <p className="text-[var(--color-error)] text-xs mt-1">{errors.phone}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{t('auth.dob')}</label>
              <div className="relative">
                <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]" />
                <input type="date" value={form.dob} onChange={(e) => update('dob', e.target.value)} className={inputClass('dob')} />
              </div>
              {errors.dob && <p className="text-[var(--color-error)] text-xs mt-1">{errors.dob}</p>}
            </div>
          </div>

          {/* Gender */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1.5">{t('auth.gender')}</label>
            <select
              value={form.gender} onChange={(e) => update('gender', e.target.value)}
              className={`w-full px-4 py-2.5 rounded-xl border ${errors.gender ? 'border-[var(--color-error)]' : 'border-[var(--color-border)] dark:border-[var(--color-dark-border)]'} bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] focus:border-[var(--color-primary)] outline-none`}
            >
              <option value="">{t('auth.gender')}</option>
              <option value="Male">{t('auth.male')}</option>
              <option value="Female">{t('auth.female')}</option>
              <option value="Other">{t('auth.other')}</option>
            </select>
            {errors.gender && <p className="text-[var(--color-error)] text-xs mt-1">{errors.gender}</p>}
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-semibold shadow-lg shadow-[var(--color-primary)]/25 transition-all disabled:opacity-50">
            {loading ? t('common.loading') : t('auth.createAccount')}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]">
          <Link to="/login" className="text-[var(--color-primary)] hover:underline font-medium">{t('auth.haveAccount')}</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
