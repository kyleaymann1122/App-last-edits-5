import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { T, type Lang, type TranslationMap } from '@/constants/translations';

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => Promise<void>;
  t: TranslationMap;
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

const LANG_KEY = '@wedodo_lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ar');

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then(stored => {
      if (stored === 'en' || stored === 'ar') setLangState(stored);
    });
  }, []);

  async function setLang(newLang: Lang) {
    setLangState(newLang);
    await AsyncStorage.setItem(LANG_KEY, newLang);
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: T[lang] as TranslationMap, isRTL: lang === 'ar' }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
