import { useTranslation } from '../lib/i18n.tsx';

export default function LanguageSwitcher() {
  const { language, setLanguage, t } = useTranslation();

  return (
    <div id="lang-switcher-container" className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg border border-gray-200 shadow-sm">
      <button
        id="btn-lang-en"
        onClick={() => setLanguage('en')}
        className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
          language === 'en'
            ? 'bg-white text-gray-900 shadow-sm'
            : 'text-gray-500 hover:text-gray-900'
        }`}
      >
        {t('lang.english')}
      </button>
      <button
        id="btn-lang-my"
        onClick={() => setLanguage('my')}
        className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
          language === 'my'
            ? 'bg-red-600 text-white shadow-sm'
            : 'text-gray-500 hover:text-red-600'
        }`}
      >
        {t('lang.myanmar')}
      </button>
    </div>
  );
}
