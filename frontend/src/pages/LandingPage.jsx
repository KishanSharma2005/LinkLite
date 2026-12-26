import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  LayoutList,
  Link2,
  ShieldCheck,
  Sliders,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ShortenerForm from '../components/ShortenerForm';

const FEATURES = [
  {
    title: 'Fast URL Shortening',
    description:
      'Turn long, cluttered web addresses into clean, shareable links in milliseconds using cryptographically random short codes.',
    icon: Zap,
  },
  {
    title: 'Custom Short Links',
    description:
      'Choose memorable custom aliases for campaigns, portfolios, or docs with built-in validation and reserved-word protection.',
    icon: Sliders,
  },
  {
    title: 'Link Management',
    description:
      'Search, sort, copy, open, and organize every shortened link from one responsive dashboard backed by SQLite.',
    icon: LayoutList,
  },
  {
    title: 'Click Analytics',
    description:
      'Track total clicks, daily activity trends, referrers, and user agents in real time without storing visitor IP addresses.',
    icon: BarChart3,
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] dark:bg-slate-950">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section id="home" className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
            <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-medium text-[#4f46e5] dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Link2 className="h-3.5 w-3.5" />
              Shorten Links. Share Smarter.
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Make Your Links Short, Simple &amp; Shareable.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
              Create clean, reliable short links in seconds, add optional custom aliases, and monitor
              real-time click analytics from a simple, clutter-free dashboard.
            </p>

            <div className="mx-auto mt-10 max-w-2xl text-left">
              <ShortenerForm />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                No IP addresses stored
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-[#4f46e5] dark:text-indigo-400" />
                HTTP 302 instant redirects
              </span>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1 font-medium text-[#4f46e5] hover:text-[#4338ca] dark:text-indigo-400"
              >
                Open Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold text-[#4f46e5] dark:text-indigo-400">Features</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Everything you need to manage your links
              </h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base dark:text-slate-400">
                Built to be straightforward, fast, and practical — with real database persistence
                and clean analytics out of the box.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="card flex flex-col p-6 transition-shadow hover:shadow-md"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-[#4f46e5] dark:bg-indigo-950/60 dark:text-indigo-300">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-12 flex justify-center">
              <Link to="/dashboard" className="btn-primary px-6 py-3">
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
