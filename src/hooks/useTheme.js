/**
 * @fileoverview Hook pentru tema luminoasă / întunecată.
 *
 * CUM SCHIMBĂ TEMA CULORILE?
 * Toate culorile din aplicație sunt variabile CSS (ex. `var(--card-bg)`), definite în `styles/theme.css`
 * de două ori: pentru `:root[data-theme="light"]` și pentru `:root[data-theme="dark"]`. Hook-ul doar
 * schimbă atributul `data-theme` de pe `<html>`, iar browserul aplică singur noul set de culori.
 *
 * DE UNDE ȘTIE TEMA INIȚIALĂ?
 * 1. Dacă userul a ales o temă, o ținem în `localStorage`. E doar o preferință de afișare, nu o dată
 *    personală, deci aici `localStorage` e potrivit.
 * 2. Altfel, urmăm setarea sistemului de operare (`prefers-color-scheme`) și ne schimbăm odată cu ea.
 */
import { useState, useLayoutEffect, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'theme';

/** @returns {'light' | 'dark'} Tema sistemului de operare. */
const getSystemTheme = () =>
  window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

/** @returns {string | null} Tema aleasă de user, dacă există. `try` pentru modul privat. */
const readSavedTheme = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/** @returns {'light' | 'dark'} */
const getInitialTheme = () => {
  const saved = readSavedTheme();
  return saved === 'light' || saved === 'dark' ? saved : getSystemTheme();
};

/**
 * @returns {['light' | 'dark', () => void]} Tema curentă și funcția care o comută.
 *
 * `useLayoutEffect` (nu `useEffect`) aplică tema înainte ca browserul să deseneze ecranul,
 * ca să nu apară o clipire în tema greșită.
 */
export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return undefined;

    const onChange = () => {
      if (!readSavedTheme()) setTheme(media.matches ? 'dark' : 'light');
    };

    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        return next;
      }
      return next;
    });
  }, []);

  return [theme, toggleTheme];
}
