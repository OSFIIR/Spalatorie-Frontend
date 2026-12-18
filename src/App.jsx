/**
 * @fileoverview Componenta rădăcină: pune la un loc „furnizorii” (providers) și rutele.
 *
 * CE E UN PROVIDER?
 * O componentă care învelește aplicația ca să-i ofere ceva tuturor copiilor:
 * - `BrowserRouter` (react-router) ține minte adresa curentă și permite navigarea fără reîncărcare;
 * - `SessionProvider` (al nostru) știe cine e logat (vezi `context/SessionProvider.jsx`).
 *
 * ORDINEA CONTEAZĂ: o componentă poate folosi doar providerii care o învelesc.
 * `LiveSync` și `AppRoutes` stau în interiorul `SessionProvider`, deci pot chema `useSession()`.
 *
 * `ThemeContext` dă tema paginilor de login (vezi `hooks/useThemeContext.js`). `CookieBanner` întreabă userul
 * despre statistici și pornește scripturile doar cu acordul lui (vezi `analytics/`).
 *
 * `ErrorBoundary` (cel mai din afară) e ultima plasă de siguranță: dacă ceva crapă chiar și în provideri,
 * userul vede un mesaj cu „Reîncarcă pagina”, nu un ecran alb. Paginile au și ele câte unul propriu.
 *
 * `CaminProvider`, `BookingsProvider` și `MaintenancesProvider` țin în memorie datele căminului activ
 * (configurația, programările, mentenanțele). Fiecare le cere o singură dată și le ține la zi din
 * WebSocket, deci paginile nu mai fac cereri proprii când navighezi între ele.
 *
 * LIMBA: textele trec prin `t(...)` din `i18n/i18n.js` (română implicit, engleză la alegere).
 */
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { SessionProvider } from '@/context/SessionProvider';
import { CaminProvider } from '@/context/CaminProvider';
import { BookingsProvider } from '@/context/BookingsProvider';
import { MaintenancesProvider } from '@/context/MaintenancesProvider';
import { useMemo } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { ThemeContext } from '@/hooks/useThemeContext';
import CookieBanner from '@/components/banners/CookieBanner/CookieBanner';
import ErrorBoundary from '@/components/layout/ErrorBoundary/ErrorBoundary';
import PageHead from '@/components/layout/PageHead/PageHead';
import ScrollToTop from '@/components/layout/ScrollToTop/ScrollToTop';
import AppRoutes from '@/routes/AppRoutes';
import LiveSync from '@/live/LiveSync';
import { useLanguage } from '@/i18n/i18n';
import './App.scss';

/**
 * @returns {import('react').JSX.Element}
 */
export default function App() {
  const [theme, toggleTheme] = useTheme();
  // Limba curentă (română implicit). Când se schimbă, `key={language}` de mai jos redesenează
  // de la zero paginile și bannerul de cookie-uri, ca fiecare text trecut prin `t(...)` să se traducă.
  // Providerii (sesiune, cămin, programări) stau deasupra, deci datele nu se cer din nou.
  const language = useLanguage();
  const themeValue = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return (
    <ErrorBoundary fullPage>
      <BrowserRouter>
        <ThemeContext.Provider value={themeValue}>
          <ToastContainer autoClose={3000} stacked theme="colored" />
          <PageHead />
          <ScrollToTop />
          <CookieBanner key={`cookies-${language}`} />
          <SessionProvider>
            <LiveSync />
            <CaminProvider>
              <BookingsProvider>
                <MaintenancesProvider>
                  <AppRoutes key={language} theme={theme} toggleTheme={toggleTheme} />
                </MaintenancesProvider>
              </BookingsProvider>
            </CaminProvider>
          </SessionProvider>
        </ThemeContext.Provider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
