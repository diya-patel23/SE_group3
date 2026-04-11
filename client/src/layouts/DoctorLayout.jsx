import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { HeartPlus, UserCircle, Camera, User, LogOut, Sun, Moon, Globe, ChevronDown } from "lucide-react";
import { FiBell, FiSettings, FiEdit } from 'react-icons/fi';
import api from '../services/api';

const DoctorLayout = ({ children }) => {
  const { t, i18n } = useTranslation();
  const { userProfile, logout, refreshProfile } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const navigate = useNavigate();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const settingsRef = useRef(null);
  const fileInputRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        // Dropdown closing logic
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const navLinks = [
    { to: '/doctor/dashboard', label: t('doctor.dashboard') },
    { to: '/doctor/appointments', label: t('doctor.appointments') },
    { to: '/doctor/announcements', label: t('doctor.announcements') },
  ];

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('photo', file);

    try {
      await api.put('/doctor/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await refreshProfile();
      setShowProfileMenu(false);
    } catch (err) {
      console.error('Failed to upload photo:', err);
    }
  };

  const doctorName = userProfile?.profile?.name || userProfile?.name || 'Doctor';
  const profile = userProfile?.profile;

  return (
    <div className="min-h-screen bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] transition-colors duration-300 flex">
      {/* Left Sidebar - General Features */}
      <aside className="w-[220px] min-h-screen bg-white dark:bg-[var(--color-dark-card)] border-r border-[var(--color-border)] dark:border-[var(--color-dark-border)] p-5 flex flex-col fixed left-0 top-0 z-50">
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer mb-8" onClick={() => navigate('/doctor/dashboard')}>
          <div className="w-8 h-8 bg-[var(--color-primary)] rounded-lg flex items-center justify-center">
            <HeartPlus size={18} className="text-white" />
          </div>
          <span className="font-semibold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] hidden sm:block">
            {t('CareConnect')}
          </span>
        </div>

        {/* Doctor Avatar & Info */}
        <div className="flex flex-col items-center mb-6 px-2">
          <div className="relative group">
            <div
              className="w-16 h-16 rounded-full overflow-hidden border-2 border-[var(--color-border)] dark:border-[var(--color-dark-border)] cursor-pointer hover:border-[var(--color-primary)] transition-all"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
            >
              {profile?.photo ? (
                <img src={profile.photo} alt={doctorName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center">
                  <UserCircle className="w-10 h-10 text-[var(--color-primary)]" />
                </div>
              )}
            </div>
            {/* Pen Icon */}
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="absolute -right-1 bottom-0 p-1.5 bg-white dark:bg-[var(--color-dark-card)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-full text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] shadow-sm transition-all"
            >
              <FiEdit className="w-2.5 h-2.5" />
            </button>

            {/* Profile Menu Dropdown */}
            {showProfileMenu && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-48 bg-white dark:bg-[var(--color-dark-card)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-xl shadow-xl z-50 p-1">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] rounded-lg transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" /> {t('common.editPhoto')}
                </button>
                <button
                  onClick={() => {
                    navigate('/doctor/profile');
                    setShowProfileMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] rounded-lg transition-colors"
                >
                  <User className="w-3.5 h-3.5" /> {t('common.editProfile')}
                </button>
              </div>
            )}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handlePhotoUpload}
              accept="image/*"
              className="hidden"
            />
          </div>
          <p className="mt-3 font-semibold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] text-center">
            {doctorName}
          </p>
        </div>

        {/* Sidebar Footer Sections */}
        <div className="pt-4 mt-auto border-t border-[var(--color-border)] dark:border-[var(--color-dark-border)] space-y-4">
          {/* Language Selector */}
          <div className="px-3">
            <div className="relative group">
              <select
                value={i18n.language}
                onChange={(e) => {
                  const lang = e.target.value;
                  i18n.changeLanguage(lang);
                  localStorage.setItem('preferredLanguage', lang);
                }}
                className="w-full appearance-none bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)] rounded-lg px-8 py-2 text-xs text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] cursor-pointer focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              >
                <option value="en">English (EN)</option>
                <option value="hi">Hindi (HI)</option>
                <option value="gu">Gujarati (GU)</option>
              </select>
              <Globe className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--color-text-secondary)]" />
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-[var(--color-text-secondary)]" />
            </div>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleDarkMode}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors"
          >
            <span className="flex items-center gap-2">
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {isDarkMode ? t('common.lightMode') : t('common.darkMode')}
            </span>
          </button>

          {/* Logout */}
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--color-error)] hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {t('auth.logout')}
          </button>
        </div>
      </aside>

      {/* Right Content Area */}
      <div className="flex-1 ml-[220px]">
        {/* Top Navigation Bar - Specific Features */}
        <nav className="sticky top-0 z-40 bg-white dark:bg-[var(--color-dark-card)] border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              {/* Logo (Hidden on Desktop because of Sidebar) */}
              <div className="flex items-center gap-2 md:hidden">
                <div className="w-8 h-8 bg-[var(--color-primary)] rounded-lg flex items-center justify-center">
                  <HeartPlus size={18} className="text-white" />
                </div>
                <span className="font-semibold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
                  {t('CareConnect')}
                </span>
              </div>

              {/* Center: Nav Links */}
              <div className="hidden md:flex items-center gap-1">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) =>
                      `px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-[var(--color-primary)] text-white shadow-md'
                          : 'text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] hover:text-[var(--color-primary)]'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </div>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DoctorLayout;
