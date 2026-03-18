import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiGlobe } from 'react-icons/fi';

const LanguageSelection = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(i18n.language);

  const languages = [
    { code: 'en', name: t('language.english'), native: t('language.englishNative') },
    { code: 'hi', name: t('language.hindi'), native: t('language.hindiNative') },
    { code: 'gu', name: t('language.gujarati'), native: t('language.gujaratiNative') },
  ];

  const handleSelect = (code) => {
    setSelected(code);
    i18n.changeLanguage(code);
    localStorage.setItem('preferredLanguage', code);
    setTimeout(() => navigate('/login'), 400);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[var(--color-primary-light)] via-white to-[var(--color-primary-light)] dark:from-[var(--color-dark-bg)] dark:via-[var(--color-dark-card)] dark:to-[var(--color-dark-bg)] p-4">
      <div className="card w-full max-w-md p-8 text-center animate-fadeIn">
        {/* Icon */}
        <div className="w-16 h-16 bg-[var(--color-primary)] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
          <FiGlobe className="w-8 h-8 text-white" />
        </div>

        {/* Title — APP NAME PLACEHOLDER */}
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">
          {t('app.tagline')}
        </h1>
        <p className="text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)] mb-8">
          {t('language.title')}
        </p>

        {/* Language Options */}
        <div className="space-y-3 mb-8">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleSelect(lang.code)}
              className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all duration-200 group ${
                selected === lang.code
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] dark:bg-[var(--color-dark-primary-light)] shadow-md'
                  : 'border-[var(--color-border)] dark:border-[var(--color-dark-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)]'
              }`}
            >
              <div className="text-left">
                <p className={`font-medium ${selected === lang.code ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]'}`}>
                  {lang.name}
                </p>
                <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]">
                  {lang.native}
                </p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                selected === lang.code
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
                  : 'border-[var(--color-border)] dark:border-[var(--color-dark-border)] group-hover:border-[var(--color-primary)]'
              }`}>
                {selected === lang.code && (
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Footer */}
        <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-dark-text-secondary)]">
          {t('language.footer')}
        </p>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.5s ease-out; }
      `}</style>
    </div>
  );
};

export default LanguageSelection;
