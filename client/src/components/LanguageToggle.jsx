import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Globe } from 'lucide-react';

const LanguageToggle = () => {
    const { lang, toggleLanguage } = useLanguage();

    return (
        <button 
            onClick={toggleLanguage}
            className="lang-toggle-btn"
            title={lang === 'en' ? 'Switch to Nepali' : 'Switch to English'}
        >
            <Globe className="lang-icon" size={18} />
            <span className="lang-text">{lang === 'en' ? 'EN' : 'NE'}</span>
        </button>
    );
};

export default LanguageToggle;
