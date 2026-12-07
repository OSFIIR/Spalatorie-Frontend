import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { SessionProvider } from '@/context/SessionProvider';
import { CaminProvider } from '@/context/CaminProvider';
import { BookingsProvider } from '@/context/BookingsProvider';
import { MaintenancesProvider } from '@/context/MaintenancesProvider';
import { useTheme } from '@/hooks/useTheme';
import AppRoutes from '@/routes/AppRoutes';
import LiveSync from '@/live/LiveSync';
import '@/styles/theme.css';
import './App.scss';

export default function App() {
  const [theme, toggleTheme] = useTheme();

  return (
    <BrowserRouter>
      <ToastContainer autoClose={3000} stacked theme="colored" />
      <SessionProvider>
        <LiveSync />
        <CaminProvider>
          <BookingsProvider>
            <MaintenancesProvider>
              <AppRoutes theme={theme} toggleTheme={toggleTheme} />
            </MaintenancesProvider>
          </BookingsProvider>
        </CaminProvider>
      </SessionProvider>
    </BrowserRouter>
  );
}
