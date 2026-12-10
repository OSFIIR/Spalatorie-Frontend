/**
 * @fileoverview Tema luminoasă / întunecată a panoului.
 *
 * Culorile sunt variabile CSS definite în `styles/theme.css` pentru `[data-theme="light"]` și
 * `[data-theme="dark"]`. Hook-ul doar schimbă atributul de pe `<html>`. Alegerea userului e ținută
 * în `localStorage`: e o simplă preferință de afișare, nu o dată personală.
 */
import { useCallback, useLayoutEffect, useState } from 'react';

const STORAGE_KEY = 'spalatorie.superadmin.theme';

/** @returns {'light' | 'dark'} Tema sistemului de operare. */
const systemTheme = () => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

/** @returns {'light' | 'dark'} Tema salvată sau, dacă nu există, cea a sistemului. */
const initialTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : systemTheme();
  } catch {
    return systemTheme();
  }
};

/**
 * @returns {['light' | 'dark', () => void]} Tema curentă și funcția care o comută.
 */
export function useTheme() {
  const [theme, setTheme] = useState(initialTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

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
