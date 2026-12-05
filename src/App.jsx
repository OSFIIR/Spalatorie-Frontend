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
 */
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { SessionProvider } from '@/context/SessionProvider';
import { CaminProvider } from '@/context/CaminProvider';
import { BookingsProvider } from '@/context/BookingsProvider';
import { useTheme } from '@/hooks/useTheme';
import AppRoutes from '@/routes/AppRoutes';
import LiveSync from '@/live/LiveSync';
import '@/styles/theme.css';
import './App.scss';

/**
 * @returns {import('react').JSX.Element}
 */
export default function App() {
  const [theme, toggleTheme] = useTheme();

  return (
    <BrowserRouter>
      <ToastContainer autoClose={3000} stacked theme="colored" />
      <SessionProvider>
        <LiveSync />
        <CaminProvider>
          <BookingsProvider>
            <AppRoutes theme={theme} toggleTheme={toggleTheme} />
          </BookingsProvider>
        </CaminProvider>
      </SessionProvider>
    </BrowserRouter>
  );
}
