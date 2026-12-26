import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  Copy,
  ExternalLink,
  Loader2,
  MousePointerClick,
  RefreshCw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useToast } from '../components/Toast';
import {
  copyToClipboard,
  getAnalyticsOverview,
  getErrorMessage,
  getUrlAnalytics,
  getUrlClickHistory,
  getUrls,
} from '../services/api';

function formatAxisDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatDateTime(isoDate) {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function AnalyticsPage() {
  const { id: routeUrlId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [allUrls, setAllUrls] = useState([]);
  const [selectedId, setSelectedId] = useState(routeUrlId || '');
  const [urlAnalytics, setUrlAnalytics] = useState(null);
  const [clickHistory, setClickHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedId(routeUrlId || '');
  }, [routeUrlId]);

  const fetchOverviewData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, urlsRes] = await Promise.all([
        getAnalyticsOverview(),
        getUrls({ sortBy: 'clicks', order: 'desc' }),
      ]);
      setOverview(overviewRes);
      setAllUrls(urlsRes.items || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUrlDetail = useCallback(async (urlId) => {
    if (!urlId) {
      setUrlAnalytics(null);
      setClickHistory([]);
      return;
    }
    setLoadingDetail(true);
    try {
      const [detailRes, historyRes] = await Promise.all([
        getUrlAnalytics(urlId),
        getUrlClickHistory(urlId),
      ]);
      setUrlAnalytics(detailRes);
      setClickHistory(historyRes.clicks || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      setUrlAnalytics(null);
      setClickHistory([]);
    } finally {
      setLoadingDetail(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchOverviewData();
  }, [fetchOverviewData]);

  useEffect(() => {
    fetchUrlDetail(selectedId);
  }, [selectedId, fetchUrlDetail]);

  const handleSelectUrl = (e) => {
    const value = e.target.value;
    setSelectedId(value);
    if (value) {
      navigate(`/dashboard/analytics/${value}`, { replace: true });
    } else {
      navigate('/dashboard/analytics', { replace: true });
    }
  };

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
        <button type="button" onClick={fetchOverviewData} className="btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const clicksPerUrlData = allUrls.slice(0, 10).map((item) => ({
    name: `/${item.short_code}`,
    clicks: item.click_count,
  }));

  const dailySeries = (
    urlAnalytics ? urlAnalytics.daily_clicks : overview?.daily_clicks || []
  ).map((point) => ({
    ...point,
    label: formatAxisDate(point.date),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Analytics</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track link performance and daily click trends. IP addresses are never stored.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedId}
            onChange={handleSelectUrl}
            className="input-field w-full py-2 sm:w-64"
            aria-label="Filter analytics by URL"
          >
            <option value="">All Links (Aggregate View)</option>
            {allUrls.map((item) => (
              <option key={item.id} value={String(item.id)}>
                /{item.short_code} ({item.click_count} clicks)
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              fetchOverviewData();
              if (selectedId) fetchUrlDetail(selectedId);
            }}
            className="btn-secondary px-3 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {urlAnalytics ? `Clicks for /${urlAnalytics.url.short_code}` : 'Total Clicks'}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#4f46e5] dark:bg-indigo-950/60 dark:text-indigo-300">
              <MousePointerClick className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
            {urlAnalytics ? urlAnalytics.url.click_count : overview?.total_clicks ?? 0}
          </p>
          {urlAnalytics && (
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="truncate">{urlAnalytics.url.original_url}</span>
              <button
                type="button"
                onClick={() => handleCopy(urlAnalytics.url.short_url)}
                className="shrink-0 text-[#4f46e5] hover:underline dark:text-indigo-400"
                title="Copy short URL"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Most Popular URL
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Award className="h-4 w-4" />
            </span>
          </div>
          {overview?.most_popular_url ? (
            <div className="mt-3">
              <div className="flex items-center gap-2">
                <a
                  href={overview.most_popular_url.short_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lg font-bold text-[#4f46e5] hover:underline dark:text-indigo-400"
                >
                  /{overview.most_popular_url.short_code}
                </a>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-[#4f46e5] dark:bg-indigo-950/60 dark:text-indigo-300">
                  {overview.most_popular_url.click_count} clicks
                </span>
                <a
                  href={overview.most_popular_url.original_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  title="Open destination URL"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                {overview.most_popular_url.original_url}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              No links created yet.
            </p>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Daily Click Activity (Last 14 Days)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {urlAnalytics
              ? `Filtered to /${urlAnalytics.url.short_code}`
              : 'Aggregate clicks across all shortened links'}
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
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

        <section className="card p-5 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Clicks per URL (Top 10)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Comparison of total recorded clicks across your top short links.
          </p>
          <div className="mt-4 h-72 w-full">
            {clicksPerUrlData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={clicksPerUrlData}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:opacity-20" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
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
                  <Bar dataKey="clicks" name="Clicks" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No URL data to chart yet.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* URL-Specific Full Click History */}
      {selectedId && (
        <section className="card overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Click History
              {urlAnalytics ? ` for /${urlAnalytics.url.short_code}` : ''}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete log of anonymized click events (timestamp, referrer, and user agent only).
            </p>
          </div>

          {loadingDetail ? (
            <div className="flex min-h-[160px] items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#4f46e5]" />
            </div>
          ) : clickHistory.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No clicks recorded for this link yet. Visit{' '}
              {urlAnalytics && (
                <a
                  href={urlAnalytics.url.short_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#4f46e5] hover:underline dark:text-indigo-400"
                >
                  {urlAnalytics.url.short_url}
                </a>
              )}{' '}
              to test it.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Clicked At</th>
                    <th className="px-5 py-3">Referrer</th>
                    <th className="px-5 py-3">User Agent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {clickHistory.map((event) => (
                    <tr key={event.id}>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-700 dark:text-slate-300">
                        {formatDateTime(event.clicked_at)}
                      </td>
                      <td className="max-w-[240px] truncate px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {event.referrer || 'Direct'}
                      </td>
                      <td className="max-w-[340px] truncate px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {event.user_agent || 'Unknown'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
