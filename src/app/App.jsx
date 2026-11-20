import { BrowserRouter } from 'react-router-dom';
import { SessionProvider } from '@/features/auth/SessionProvider';
import { useTheme } from '@/shared/hooks/useTheme';
import AppRoutes from './AppRoutes';
import LiveSync from './LiveSync';
import '@/styles/theme.css';
import './App.scss';

export default function App() {
  const [theme, toggleTheme] = useTheme();

  return (
    <BrowserRouter>
      <SessionProvider>
        <LiveSync />
        <AppRoutes theme={theme} toggleTheme={toggleTheme} />
      </SessionProvider>
    </BrowserRouter>
  );
}
