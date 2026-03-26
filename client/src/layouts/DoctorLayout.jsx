import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { FiSearch, FiBell, FiSettings, FiSun, FiMoon, FiGlobe, FiHelpCircle, FiLogOut, FiUser, FiCalendar } from 'react-icons/fi';
import api from '../services/api';

const DoctorLayout = ({ children }) => {
  const { t, i18n } = useTranslation();
  const { userProfile, logout } = useAuth();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const notifRef = useRef(null);
  const settingsRef = useRef(null);
  const searchRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
      if (settingsRef.current && !settingsRef.current.contains(e.target)) setShowSettings(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearchResults(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.length >= 1) {
        performSearch(searchQuery);
      } else {
        setSearchResults([]);
        setShowSearchResults(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const performSearch = async (q) => {
    try {
      const { data } = await api.get(`/doctor/records?search=${q}`);
      setSearchResults((data.records || []).slice(0, 8));
      setShowSearchResults(true);
    } catch (err) { console.error(err); }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Escape') {
      setShowSearchResults(false);
      setSearchQuery('');
    }
  };

  const handleResultClick = (rec) => {
    if (rec.isRegisteredPatient !== false && rec.patientId?._id) {
      navigate(`/doctor/patient/${rec.patientId._id}/records`);
    }
    setShowSearchResults(false);
    setSearchQuery('');
  };

  const navLinks = [
    { to: '/doctor/dashboard', label: t('doctor.dashboard') },
    { to: '/doctor/appointments', label: t('doctor.appointments') },
    { to: '/doctor/announcements', label: t('doctor.announcements') },
  ];

  const handleLanguageChange = (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('preferredLanguage', lang);
    setShowSettings(false);
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] transition-colors duration-300">
      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-white dark:bg-[var(--color-dark-card)] border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Logo */}
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/doctor/dashboard')}>
              <div className="w-8 h-8 bg-[var(--color-primary)] rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">⚕</span>
              </div>
              <span className="font-semibold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] hidden sm:block">
                {t('app.name')}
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

            {/* Right: Search, Notifications, Settings, Profile */}
            <div className="flex items-center gap-3">
              {/* Search Bar */}
              <div className="hidden lg:block relative" ref={searchRef}>
                <div className="flex items-center bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] rounded-lg px-3 py-2 border border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
                  <FiSearch className="text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] w-4 h-4 mr-2" />
                  <input
                    type="text"
                    placeholder={t('doctor.searchRecords')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    onFocus={() => searchResults.length > 0 && setShowSearchResults(true)}
                    className="bg-transparent text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] placeholder-[var(--color-text-secondary)] dark:placeholder-[var(--color-dark-text-secondary)] outline-none w-48"
                  />
                </div>
                {showSearchResults && (
                  <div className="absolute top-full mt-2 right-0 w-80 card shadow-xl z-50 max-h-96 overflow-y-auto">
                    {searchResults.length === 0 ? (
                      <p className="p-4 text-sm text-[var(--color-text-secondary)] text-center">{t('common.noResults')}</p>
                    ) : (
                      searchResults.map((rec) => {
                        const name = rec.isRegisteredPatient !== false ? rec.patientId?.name : rec.walkinPatientName;
                        return (
                          <button key={rec._id} onClick={() => handleResultClick(rec)}
                            className="w-full text-left px-4 py-3 hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors border-b border-[var(--color-border)] dark:border-[var(--color-dark-border)] last:border-b-0">
                            <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{name || 'Unknown'}</p>
                            <p className="text-xs text-[var(--color-text-secondary)] truncate">{rec.issueOrProblem}</p>
                            <p className="text-[10px] text-[var(--color-text-secondary)] flex items-center gap-1 mt-1">
                              <FiCalendar className="w-3 h-3" />
                              {new Date(rec.recordedAt).toLocaleDateString('en-IN')}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors relative"
                >
                  <FiBell className="w-5 h-5 text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]" />
                  {/* TODO: Replace with real notification count */}
                  <span className="absolute top-1 right-1 w-2 h-2 bg-[var(--color-error)] rounded-full"></span>
                </button>
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 card p-4 shadow-xl z-50">
                    <h3 className="font-semibold text-sm mb-3 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
                      {/* TODO: Integrate real-time notifications */}
                      {t('patient.notifications')}
                    </h3>
                    <div className="space-y-3">
                      <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]">
                        {/* PLACEHOLDER: Real-time notifications to be integrated later */}
                        {t('common.noData')}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Settings */}
              <div className="relative" ref={settingsRef}>
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors"
                >
                  <FiSettings className="w-5 h-5 text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]" />
                </button>
                {showSettings && (
                  <div className="absolute right-0 mt-2 w-56 card p-2 shadow-xl z-50">
                    <button
                      onClick={toggleDarkMode}
                      className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] transition-colors"
                    >
                      {isDarkMode ? <FiSun className="w-4 h-4" /> : <FiMoon className="w-4 h-4" />}
                      {t('common.darkMode')}
                    </button>
                    <div className="px-3 py-2">
                      <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] mb-2 flex items-center gap-1">
                        <FiGlobe className="w-3 h-3" /> {t('common.changeLanguage')}
                      </p>
                      <div className="flex gap-1">
                        {['en', 'hi', 'gu'].map((lang) => (
                          <button
                            key={lang}
                            onClick={() => handleLanguageChange(lang)}
                            className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                              i18n.language === lang
                                ? 'bg-[var(--color-primary)] text-white'
                                : 'bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] hover:bg-[var(--color-primary-light)]'
                            }`}
                          >
                            {lang.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] transition-colors">
                      <FiHelpCircle className="w-4 h-4" />
                      {t('common.helpSupport')}
                    </button>
                    <button
                      onClick={logout}
                      className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-[var(--color-error)] transition-colors"
                    >
                      <FiLogOut className="w-4 h-4" />
                      {t('auth.logout')}
                    </button>
                  </div>
                )}
              </div>

              {/* Profile Avatar */}
              <button
                onClick={() => navigate('/doctor/profile')}
                className="w-9 h-9 rounded-full overflow-hidden border-2 border-[var(--color-primary)] hover:border-[var(--color-primary-dark)] transition-colors"
              >
                {userProfile?.profile?.photo ? (
                  <img src={userProfile.profile.photo} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] flex items-center justify-center">
                    <FiUser className="w-4 h-4 text-[var(--color-primary)]" />
                  </div>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] hover:bg-[var(--color-primary-light)]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
    </div>
  );
};

export default DoctorLayout;
