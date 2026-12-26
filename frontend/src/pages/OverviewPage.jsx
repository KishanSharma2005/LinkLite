import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  MousePointerClick,
  RefreshCw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ShortenerForm from '../components/ShortenerForm';
import { useToast } from '../components/Toast';
import { copyToClipboard, getAnalyticsOverview, getErrorMessage } from '../services/api';

function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatAxisDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export default function OverviewPage() {
  const { showToast } = useToast();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    setError('');
    try {
      const data = await getAnalyticsOverview();
      setOverview(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleCopy = async (shortUrl) => {
    try {
      await copyToClipboard(shortUrl);
      showToast('Short URL copied to clipboard!', 'success');
    } catch {
      showToast('Failed to copy URL.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#4f46e5]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <button type="button" onClick={fetchOverview} className="btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Links Created',
      value: overview?.total_links ?? 0,
      icon: Link2,
    },
    {
      label: 'Total Clicks',
      value: overview?.total_clicks ?? 0,
      icon: MousePointerClick,
    },
    {
      label: 'Active Links',
      value: overview?.active_links ?? 0,
      icon: CheckCircle2,
    },
    {
      label: 'Average Clicks Per Link',
      value: Number(overview?.average_clicks ?? 0).toFixed(2),
      icon: Activity,
    },
  ];

  const chartData = (overview?.daily_clicks || []).map((point) => ({
    ...point,
    label: formatAxisDate(point.date),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Dashboard Overview</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Real-time statistics calculated from your SQLite database.
          </p>
        </div>
        <button type="button" onClick={fetchOverview} className="btn-secondary self-start px-3.5 py-2 text-xs sm:self-auto">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Data
        </button>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {stat.label}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#4f46e5] dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Quick Shorten Form */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Quick Shorten</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create a new short link right from your dashboard.
          </p>
        </div>
        <ShortenerForm compact onShortened={fetchOverview} />
      </section>

      {/* Click Activity Chart */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Click Activity (Last 14 Days)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily redirect count recorded from real clicks.
            </p>
          </div>
          <Link
            to="/dashboard/analytics"
            className="text-xs font-medium text-[#4f46e5] hover:underline dark:text-indigo-400"
          >
            View full analytics
          </Link>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '0.5rem',
                  fontSize: '0.75rem',
                  color: '#0f172a',
                }}
              />
              <Area
                type="monotone"
                dataKey="clicks"
                name="Clicks"
                stroke="#4f46e5"
                strokeWidth={2}
                fill="#e0e7ff"
                fillOpacity={0.65}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Recent & Popular Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Shortened URLs */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Shortened URLs
            </h3>
            <Link
              to="/dashboard/my-links"
              className="text-xs font-medium text-[#4f46e5] hover:underline dark:text-indigo-400"
            >
              Manage all
            </Link>
          </div>
          {overview?.recent_urls?.length ? (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {overview.recent_urls.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <a
                        href={item.short_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate text-sm font-medium text-[#4f46e5] hover:underline dark:text-indigo-400"
                      >
                        /{item.short_code}
                      </a>
                      <span className="text-xs text-slate-400">{formatShortDate(item.created_at)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.original_url}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {item.click_count}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.short_url)}
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      title="Copy short URL"
                      aria-label={`Copy ${item.short_url}`}
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <Link
                      to={`/dashboard/analytics/${item.id}`}
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#4f46e5] dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                      title="View analytics"
                      aria-label={`View analytics for ${item.short_code}`}
                    >
                      <BarChart3 className="h-4 w-4" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No links created yet. Use Quick Shorten above to create your first link.
            </div>
          )}
        </section>

        {/* Most Popular Links */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Most Popular Links
            </h3>
            <Link
              to="/dashboard/analytics"
              className="text-xs font-medium text-[#4f46e5] hover:underline dark:text-indigo-400"
            >
              Analytics
            </Link>
          </div>
          {overview?.popular_urls?.length ? (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {overview.popular_urls.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <a
                        href={item.short_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate text-sm font-medium text-slate-900 hover:text-[#4f46e5] dark:text-white dark:hover:text-indigo-400"
                      >
                        /{item.short_code}
                      </a>
                      <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.original_url}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-[#4f46e5] dark:bg-indigo-950/60 dark:text-indigo-300">
                      {item.click_count} {item.click_count === 1 ? 'click' : 'clicks'}
                    </span>
                    <Link
                      to={`/dashboard/analytics/${item.id}`}
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#4f46e5] dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                      title="View analytics"
                      aria-label={`View analytics for ${item.short_code}`}
                    >
                      <BarChart3 className="h-4 w-4" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No popular links yet. Share your short links to start collecting clicks.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
