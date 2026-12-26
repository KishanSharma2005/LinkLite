import { Link } from 'react-router-dom';
import { Link2, Mail } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer id="about" className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-slate-900 dark:text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4f46e5] text-white">
                <Link2 className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">LinkLite</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Shorten Links. Share Smarter. A lightweight, privacy-conscious URL shortener built with
              React, FastAPI, and SQLite.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Features</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a href="#features" className="transition-colors hover:text-[#4f46e5] dark:hover:text-indigo-400">
                  Fast URL Shortening
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-[#4f46e5] dark:hover:text-indigo-400">
                  Custom Short Links
                </a>
              </li>
              <li>
                <Link to="/dashboard/my-links" className="transition-colors hover:text-[#4f46e5] dark:hover:text-indigo-400">
                  Link Management
                </Link>
              </li>
              <li>
                <Link to="/dashboard/analytics" className="transition-colors hover:text-[#4f46e5] dark:hover:text-indigo-400">
                  Click Analytics
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Contact</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Questions or feedback? Reach out or explore your dashboard to manage links.
            </p>
            <a
              href="mailto:hello@linklite.local"
              className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#4f46e5] hover:text-[#4338ca] dark:text-indigo-400"
            >
              <Mail className="h-4 w-4" />
              hello@linklite.local
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>&copy; {year} LinkLite. All rights reserved.</p>
          <p>Privacy-first analytics &mdash; IP addresses are never stored.</p>
        </div>
      </div>
    </footer>
  );
}
