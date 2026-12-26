import { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import { ToastProvider } from './components/Toast';
import LandingPage from './pages/LandingPage';
import OverviewPage from './pages/OverviewPage';
import MyLinksPage from './pages/MyLinksPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';

const THEME_KEY = 'linklite_theme';
const CONFIRM_DELETE_KEY = 'linklite_confirm_delete';

const SettingsContext = createContext(null);

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within SettingsContext');
  }
  return ctx;
}

function readInitialTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readInitialConfirmDelete() {
  try {
    const saved = window.localStorage.getItem(CONFIRM_DELETE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export default function App() {
  const [theme, setTheme] = useState(readInitialTheme);
  const [confirmDelete, setConfirmDelete] = useState(readInitialConfirmDelete);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors (e.g., restricted browsing mode)
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CONFIRM_DELETE_KEY, String(confirmDelete));
    } catch {
      // Ignore storage errors
    }
  }, [confirmDelete]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <SettingsContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        confirmDelete,
        setConfirmDelete,
      }}
    >
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="my-links" element={<MyLinksPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="analytics/:id" element={<AnalyticsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </SettingsContext.Provider>
  );
}
