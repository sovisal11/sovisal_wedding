import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { COPY, type RoyalInvitationCopy } from './content';
import type { Language } from '../types/wedding';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  copy: RoyalInvitationCopy;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('wedding-language');
    return saved === 'en' ? 'en' : 'km';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('wedding-language', lang);
  };

  useEffect(() => {
    document.documentElement.lang = language;
    document.body.classList.toggle('language-km', language === 'km');
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, copy: COPY[language] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
