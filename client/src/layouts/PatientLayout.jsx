import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { HeartPlus, UserCircle, Camera, User, LogOut, Sun, Moon, Globe, ChevronDown } from "lucide-react";
import { FiBell, FiSettings, FiHome, FiFileText, FiCalendar, FiVideo, FiClock, FiEdit, FiMessageCircle } from 'react-icons/fi';
import api from '../services/api';

const PatientLayout = ({ children }) => {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const doctor = userProfile?.profile?.connectedDoctorId || userProfile?.connectedDoctorId;

  if (isMobile) return <MobileLayout doctor={doctor}>{children}</MobileLayout>;
  return <DesktopLayout doctor={doctor}>{children}</DesktopLayout>;
};

// ============================================================
// DESKTOP LAYOUT
// ============================================================
const DesktopLayout = ({ doctor, children }) => {
  const { t, i18n } = useTranslation();
  const { userProfile, logout, refreshProfile } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [videoApts, setVideoApts] = useState([]);
  const fileInputRef = useRef(null);

  const profile = userProfile?.profile;
  const patientId = profile?.patientId || userProfile?.patientId || '#PT-00000';
  const patientName = profile?.name || userProfile?.name || 'Patient';

  const tabs = [
    { to: '/patient/dashboard', label: t('patient.dashboard') },
    { to: '/patient/records', label: t('patient.myRecords') },
    { to: '/patient/chat', label: t('patient.chat') },
  ];

  // Fetch confirmed video appointments
  useEffect(() => {
    const fetchVideoApts = async () => {
      try {
        const { data } = await api.get('/patient/appointments/history');
        const confirmed = (data.appointments || []).filter(
          a => a.consultationType === 'video' && a.status === 'confirmed'
        );
        // Filter out past appointments
        const now = new Date();
        const upcoming = confirmed.filter(a => {
          const aptDate = new Date(a.date);
          if (aptDate.toDateString() === now.toDateString()) return true; // today
          return aptDate > now; // future
        });
        setVideoApts(upcoming);
      } catch (err) { console.error(err); }
    };
    fetchVideoApts();
    const interval = setInterval(fetchVideoApts, 60000); // refresh every minute
    return () => clearInterval(interval);
  }, []);

  // Check call status: 'joinable', 'upcoming', or 'ended'
  const getCallStatus = (apt) => {
    const now = new Date();
    const aptDate = new Date(apt.date);
    
    // If not today, it's either upcoming or already filtered out
    if (now.toDateString() !== aptDate.toDateString()) {
      return aptDate > now ? 'upcoming' : 'ended';
    }

    const timeParts = apt.time?.split(' - ') || [];
    if (timeParts.length < 2) return 'upcoming';

    const [startH, startM] = timeParts[0].split(':').map(Number);
    const [endH, endM] = timeParts[1].split(':').map(Number);
    
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    // Joinable from 15 mins before to 15 mins after
    if (nowMinutes >= startMinutes - 15 && nowMinutes <= endMinutes + 15) {
      return 'joinable';
    }
    
    if (nowMinutes < startMinutes - 15) return 'upcoming';
    return 'ended';
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('photo', file);

    try {
      await api.put('/patient/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await refreshProfile();
      setShowProfileMenu(false);
    } catch (err) {
      console.error('Failed to upload photo:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] transition-colors duration-300 flex">
      {/* Left Sidebar */}
      <aside className="w-[220px] min-h-screen bg-white dark:bg-[var(--color-dark-card)] border-r border-[var(--color-border)] dark:border-[var(--color-dark-border)] p-5 flex flex-col fixed left-0 top-0">
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/doctor/dashboard')}>
          <div className="w-8 h-8 bg-[var(--color-primary)] rounded-lg flex items-center justify-center">
            <HeartPlus size={18} className="text-white" />
          </div>
          <span className="font-semibold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] hidden sm:block">
            {t('CareConnect')}
          </span>
        </div>

        {/* Patient Avatar & Info */}
        <div className="flex flex-col items-center mb-6 px-2">
          <div className="relative group">
            <div
              className="w-16 h-16 rounded-full overflow-hidden border-2 border-[var(--color-border)] dark:border-[var(--color-dark-border)] cursor-pointer hover:border-[var(--color-primary)] transition-all flex items-center justify-center bg-[var(--color-primary-light)]/20 shadow-inner"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
            >
              {profile?.photo && profile.photo !== 'null' && profile.photo !== 'undefined' ? (
                <img 
                  src={profile.photo} 
                  alt={patientName} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    if(e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div 
                className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800"
                style={{ display: (profile?.photo && profile.photo !== 'null' && profile.photo !== 'undefined') ? 'none' : 'flex' }}
              >
                <UserCircle className="w-12 h-12 text-[#1f2937] dark:text-[#f3f4f6] stroke-[1.5]" />
              </div>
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
                  onClick={() => { navigate('/patient/profile'); setShowProfileMenu(false); }}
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
            {patientName}
          </p>
        </div>

        {/* Video Consultations */}
        <div className="flex-1">
          {videoApts.length > 0 && (
            <div className="mb-4">
              <h4 className="text-xs font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <FiVideo className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                Video Calls
              </h4>
              <div className="space-y-2">
                {videoApts.map(apt => {
                  const status = getCallStatus(apt);
                  return (
                    <div key={apt._id} className={`p-2.5 rounded-lg border transition-all ${
                      status === 'joinable'
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/40 dark:bg-[var(--color-dark-primary-light)]'
                        : 'border-[var(--color-border)] dark:border-[var(--color-dark-border)]'
                    }`}>
                      <p className="text-[11px] font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-1 truncate">
                        Dr. {apt.doctorId?.name || 'Doctor'}
                      </p>
                      <p className="text-[10px] text-[var(--color-text-secondary)] mb-2 flex items-center gap-1">
                        <FiClock className="w-3 h-3" />
                        {new Date(apt.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} · {apt.time}
                      </p>
                      {status === 'joinable' ? (
                        <button
                          onClick={() => navigate(`/video-call/${apt._id}`)}
                          className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-[11px] font-medium hover:bg-[var(--color-primary-dark)] transition-all shadow-sm animate-pulse"
                        >
                          <FiVideo className="w-3.5 h-3.5" /> Join Now
                        </button>
                      ) : status === 'upcoming' ? (
                        <span className="flex items-center justify-center gap-1 text-[10px] text-[var(--color-text-secondary)] bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] px-2 py-1 rounded-lg">
                          <FiClock className="w-3 h-3" /> Upcoming
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-1 text-[10px] text-gray-400 bg-gray-50 dark:bg-gray-800/50 px-2 py-1 rounded-lg opacity-60">
                          <FiClock className="w-3 h-3" /> Ended
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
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

      {/* Main Content Area */}
      <div className="flex-1 ml-[220px]">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-white dark:bg-[var(--color-dark-card)] border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] shadow-sm">
          <div className="flex items-center justify-between px-6 h-14">
            {/* Tabs */}
            <div className="flex gap-1">
              {tabs.map((tab) => (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    `px-4 py-2 rounded-lg text-sm font-medium transition-all ${isActive
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)]'
                    }`
                  }
                >
                  {tab.label}
                </NavLink>
              ))}
            </div>

            {/* Connected Doctor Pill */}
            <div className="relative">
              <button
                onClick={() => setShowDoctorDropdown(!showDoctorDropdown)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:border-[var(--color-primary)] transition-colors"
              >
                <div className="w-6 h-6 rounded-full overflow-hidden bg-[var(--color-primary-light)]">
                  {doctor?.photo && doctor.photo !== 'null' && doctor.photo !== 'undefined' && doctor.photo.trim() !== '' ? (
                    <img src={doctor.photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-white dark:bg-gray-800">
                      <UserCircle className="w-6 h-6 text-[var(--color-primary)] opacity-60" />
                    </div>
                  )}
                </div>
                <span className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
                  {doctor?.name || t('patient.connectedDoctor')}
                </span>
                <ChevronDown className="w-4 h-4 text-[var(--color-text-secondary)]" />
              </button>
              {showDoctorDropdown && (
                <div className="absolute right-0 mt-2 w-60 card p-3 shadow-xl z-50">
                  <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] mb-2">
                    {t('patient.connectedPhysician')}
                  </p>
                  {doctor && (
                    <div className="flex items-center gap-3 p-2 rounded-lg bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)]">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-[var(--color-primary)] flex items-center justify-center">
                        {doctor.photo ? (
                          <img src={doctor.photo} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-5 h-5 text-white" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{doctor.name}</p>
                        <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]">{doctor.specialization}</p>
                      </div>
                    </div>
                  )}
                  <button
                    onClick={() => { navigate('/patient/connect-doctor'); setShowDoctorDropdown(false); }}
                    className="w-full mt-2 text-xs text-[var(--color-primary)] hover:underline text-left"
                  >
                    Switch Doctor
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

// ============================================================
// MOBILE LAYOUT
// ============================================================
const MobileLayout = ({ doctor, children }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const bottomNav = [
    { to: '/patient/dashboard', icon: FiHome, label: t('patient.dashboard') },
    { to: '/patient/records', icon: FiFileText, label: t('patient.myRecords') },
    { to: '/patient/chat', icon: FiMessageCircle, label: t('patient.chat') },
    { to: '/patient/appointments/history', icon: FiCalendar, label: t('patient.calendar') },
    { to: '/patient/profile', icon: FiUser, label: t('patient.profile') },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] pb-20 transition-colors duration-300">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white dark:bg-[var(--color-dark-card)] border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] shadow-sm">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-[var(--color-primary-light)]">
              {doctor?.photo ? (
                <img src={doctor.photo} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <User className="w-4 h-4 text-[var(--color-primary)]" />
                </div>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
                {doctor?.name || t('patient.connectedDoctor')}
              </p>
              <p className="text-[10px] text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]">
                {t('patient.connectedPhysician')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/patient/profile')}
              className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)]"
            >
              <FiSettings className="w-5 h-5 text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]" />
            </button>
          </div>
        </div>
      </header>

      {/* Page Content */}
      <main className="px-4 py-4">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-[var(--color-dark-card)] border-t border-[var(--color-border)] dark:border-[var(--color-dark-border)] shadow-lg">
        <div className="flex items-center justify-around h-16">
          {bottomNav.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <button
                key={item.to}
                onClick={() => navigate(item.to)}
                className="flex flex-col items-center gap-1 py-1"
              >
                <item.icon className={`w-5 h-5 ${isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]'}`} />
                <span className={`text-[10px] font-medium ${isActive ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default PatientLayout;
