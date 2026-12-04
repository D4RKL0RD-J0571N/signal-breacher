import React, { createContext, useContext } from 'react';
import { DE_LOCALE } from './locales/de';
import { EN_LOCALE } from './locales/en';
import { ES_LOCALE } from './locales/es';
import { FR_LOCALE } from './locales/fr';
import type { LocaleId, TranslationDictionary } from './types';

export type { LocaleId, TranslationDictionary } from './types';

export const LOCALES: Record<LocaleId, TranslationDictionary> = {
  en: EN_LOCALE,
  es: ES_LOCALE,
  fr: FR_LOCALE,
  de: DE_LOCALE,
};

export const LOCALE_OPTIONS: ReadonlyArray<{ id: LocaleId; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
  { id: 'fr', label: 'Français' },
  { id: 'de', label: 'Deutsch' },
];

/** Normalizes arbitrary input into a supported LocaleId. */
export function sanitizeLocale(raw: unknown): LocaleId {
  if (raw === 'es' || raw === 'fr' || raw === 'de' || raw === 'en') return raw;
  return 'en';
}

/** Translates a dictionary key with optional `{token}` interpolation. */
export function translate(
  locale: LocaleId,
  key: keyof TranslationDictionary,
  vars?: Record<string, string | number>
): string {
  const dict = LOCALES[locale] ?? EN_LOCALE;
  let str = dict[key] ?? EN_LOCALE[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(`{${k}}`, String(v));
    }
  }
  return str;
}

interface I18nContextValue {
  locale: LocaleId;
  t: (key: keyof TranslationDictionary, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  t: (key, vars) => translate('en', key, vars),
});

export const I18nProvider: React.FC<{ locale: LocaleId; children: React.ReactNode }> = ({
  locale,
  children,
}) => {
  const value: I18nContextValue = {
    locale,
    t: (key, vars) => translate(locale, key, vars),
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

/** React hook returning the active locale and translation function `t()`. */
export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
