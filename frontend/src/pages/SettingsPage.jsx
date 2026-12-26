import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Link2,
  Moon,
  ShieldAlert,
  Sun,
  XCircle,
} from 'lucide-react';
import { useSettings } from '../App';
import { useToast } from '../components/Toast';
import { API_BASE_URL, checkHealth, copyToClipboard } from '../services/api';

export default function SettingsPage() {
  const { theme, toggleTheme, confirmDelete, setConfirmDelete } = useSettings();
  const { showToast } = useToast();
  const [health, setHealth] = useState({ state: 'checking', message: 'Checking API...' });

  useEffect(() => {
    let active = true;
    checkHealth()
      .then((res) => {
        if (!active) return;
        setHealth({
          state: 'online',
          message: `${res.service} is online (database: ${res.database})`,
        });
      })
      .catch(() => {
        if (!active) return;
        setHealth({
          state: 'offline',
          message: `Cannot reach backend at ${API_BASE_URL}`,
        });
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopyBaseUrl = async () => {
    try {
      await copyToClipboard(API_BASE_URL);
      showToast('Base URL copied to clipboard!', 'success');
    } catch {
      showToast('Failed to copy base URL.', 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Settings</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage your LinkLite preferences and inspect application configuration.
        </p>
      </div>

      {/* App Information */}
      <section className="card p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#4f46e5] text-white">
            <Link2 className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">LinkLite</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Shorten Links. Share Smarter.
            </p>
            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <dt className="font-medium text-slate-500 dark:text-slate-400">Version</dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-white">1.0.0</dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                <dt className="font-medium text-slate-500 dark:text-slate-400">Backend Status</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  {health.state === 'online' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : health.state === 'offline' ? (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  ) : null}
                  <span>{health.message}</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Default Base URL */}
      <section className="card p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">Default Base URL</h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Configured via <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">VITE_API_BASE_URL</code> in{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">frontend/.env</code>.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={API_BASE_URL}
            readOnly
            className="input-field bg-slate-50 font-mono text-xs sm:text-sm dark:bg-slate-800/70"
            aria-label="Default API base URL"
          />
          <button
            type="button"
            onClick={handleCopyBaseUrl}
            className="btn-secondary shrink-0 px-4 py-2 text-xs sm:text-sm"
          >
            <Copy className="h-4 w-4" />
            Copy
          </button>
        </div>
      </section>

      {/* Preferences */}
      <section className="card divide-y divide-slate-200 dark:divide-slate-800">
        {/* Theme Toggle */}
        <div className="flex items-center justify-between gap-4 p-6">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Appearance ({theme === 'dark' ? 'Dark Mode' : 'Light Mode'})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Switch between light and dark themes. Saved automatically in your browser.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={theme === 'dark'}
            onClick={() => {
              toggleTheme();
              showToast(`Switched to ${theme === 'dark' ? 'light' : 'dark'} theme`, 'info');
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/40 ${
              theme === 'dark' ? 'bg-[#4f46e5]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                theme === 'dark' ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Delete Confirmation Toggle */}
        <div className="flex items-center justify-between gap-4 p-6">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Delete Confirmation Prompt
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Ask for confirmation before deleting a shortened link in My Links.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={confirmDelete}
            onClick={() => {
              const next = !confirmDelete;
              setConfirmDelete(next);
              showToast(
                next ? 'Delete confirmation enabled' : 'Delete confirmation disabled',
                'info'
              );
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/40 ${
              confirmDelete ? 'bg-[#4f46e5]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                confirmDelete ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>
    </div>
  );
}
