/**
 * @fileoverview Tema curentă (luminoasă / întunecată), oferită prin context oricărei componente.
 *
 * DE CE UN CONTEXT?
 * Starea temei stă în `App.jsx` (`useTheme`). Meniul aplicației o primește prin props, dar paginile de
 * login și înregistrare sunt mai jos în arbore, prin `AppRoutes`. Ca să nu trecem `theme` din componentă în
 * componentă până acolo („prop drilling”), `App` o pune într-un context, iar `AuthLayout` o citește direct.
 */
import { createContext, useContext } from 'react';

/** @type {import('react').Context<{ theme: 'light' | 'dark', toggleTheme: () => void }>} */
export const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

/**
 * @returns {{ theme: 'light' | 'dark', toggleTheme: () => void }}
 */
export function useThemeContext() {
  return useContext(ThemeContext);
}
