import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { HeartPlus } from "lucide-react";
import { FiBell, FiSettings, FiHome, FiFileText, FiCalendar, FiUser, FiChevronDown, FiVideo, FiClock } from 'react-icons/fi';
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
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);
  const [videoApts, setVideoApts] = useState([]);

  const profile = userProfile?.profile;
  const patientId = profile?.patientId || userProfile?.patientId || '#PT-00000';
  const patientName = profile?.name || userProfile?.name || 'Patient';

  const tabs = [
    { to: '/patient/dashboard', label: t('patient.dashboard') },
    { to: '/patient/records', label: t('patient.myRecords') },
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

  // Check if current time is within the appointment window
  const isCallJoinable = (apt) => {
    const now = new Date();
    const aptDate = new Date(apt.date);
    if (now.toDateString() !== aptDate.toDateString()) return false;
    const timeParts = apt.time?.split(' - ') || [];
    if (timeParts.length === 0) return false;
    const [startH, startM] = timeParts[0].split(':').map(Number);
    const startMinutes = startH * 60 + startM - 15;
    let endMinutes;
    if (timeParts[1]) {
      const [endH, endM] = timeParts[1].split(':').map(Number);
      endMinutes = endH * 60 + endM + 15;
    } else {
      endMinutes = startH * 60 + startM + 45;
    }
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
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
        <div className="flex flex-col items-center mb-6">
          <div className="relative">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              {profile?.photo ? (
                <img src={profile.photo} alt={patientName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center">
                  <FiUser className="w-6 h-6 text-[var(--color-primary)]" />
                </div>
              )}
            </div>
            <span className="absolute bottom-0 right-0 w-4 h-4 bg-[var(--color-success)] border-2 border-white dark:border-[var(--color-dark-card)] rounded-full"></span>
          </div>
          <p className="mt-2 font-semibold text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
            {patientName}
          </p>
          <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]">
            {patientId}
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
                  const joinable = isCallJoinable(apt);
                  return (
                    <div key={apt._id} className={`p-2.5 rounded-lg border transition-all ${
                      joinable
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
                      {joinable ? (
                        <button
                          onClick={() => navigate(`/video-call/${apt._id}`)}
                          className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-[11px] font-medium hover:bg-[var(--color-primary-dark)] transition-all shadow-sm animate-pulse"
                        >
                          <FiVideo className="w-3.5 h-3.5" /> Join Now
                        </button>
                      ) : (
                        <span className="flex items-center justify-center gap-1 text-[10px] text-[var(--color-text-secondary)] bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] px-2 py-1 rounded-lg">
                          <FiClock className="w-3 h-3" /> Upcoming
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Notifications */}
          <h4 className="text-xs font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] uppercase tracking-wider mb-3">
            {t('patient.notifications')}
          </h4>
          <div className="space-y-2">
            {/* PLACEHOLDER: Real-time notifications to be integrated later */}
            <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] italic">
              {/* TODO: Integrate real-time notification system */}
              {t('common.noData')}
            </p>
          </div>
        </div>

        {/* System Settings */}
        <button
          onClick={() => navigate('/patient/profile')}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors"
        >
          <FiSettings className="w-4 h-4" />
          {t('patient.systemSettings')}
        </button>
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
                  {doctor?.photo ? (
                    <img src={doctor.photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FiUser className="w-3 h-3 text-[var(--color-primary)]" />
                    </div>
                  )}
                </div>
                <span className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
                  {doctor?.name || t('patient.connectedDoctor')}
                </span>
                <FiChevronDown className="w-4 h-4 text-[var(--color-text-secondary)]" />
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
                          <FiUser className="w-5 h-5 text-white" />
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
                  <FiUser className="w-4 h-4 text-[var(--color-primary)]" />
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
            <button className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)]">
              <FiBell className="w-5 h-5 text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]" />
            </button>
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
