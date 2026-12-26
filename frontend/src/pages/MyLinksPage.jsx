import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Loader2,
  Search,
  Trash2,
  ArrowUpDown,
} from 'lucide-react';
import { useSettings } from '../App';
import { useToast } from '../components/Toast';
import { copyToClipboard, deleteUrl, getErrorMessage, getUrls } from '../services/api';

const PAGE_SIZE = 10;

function formatDate(isoDate) {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MyLinksPage() {
  const { showToast } = useToast();
  const { confirmDelete } = useSettings();

  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [order, setOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);

  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Debounce search input before hitting the backend API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput);
      setCurrentPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchLinks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getUrls({ search: searchQuery, sortBy, order });
      setLinks(data.items || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sortBy, order]);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  const totalPages = Math.max(1, Math.ceil(links.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedLinks = links.slice(startIndex, startIndex + PAGE_SIZE);

  const handleCopy = async (shortUrl) => {
    try {
      await copyToClipboard(shortUrl);
      showToast('Short URL copied to clipboard!', 'success');
    } catch {
      showToast('Could not copy short URL.', 'error');
    }
  };

  const performDelete = async (link) => {
    setDeletingId(link.id);
    try {
      await deleteUrl(link.id);
      setLinks((prev) => prev.filter((item) => item.id !== link.id));
      showToast(`Deleted /${link.short_code}`, 'success');
      setPendingDelete(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteClick = (link) => {
    if (confirmDelete) {
      setPendingDelete(link);
    } else {
      performDelete(link);
    }
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setOrder('desc');
    }
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">My Links</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Search, sort, copy, inspect analytics, or delete your shortened URLs.
          </p>
        </div>
        <Link to="/dashboard" className="btn-primary self-start px-4 py-2 text-xs sm:self-auto">
          Create New Link
        </Link>
      </div>

      {/* Controls */}
      <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by original URL or short code..."
            className="input-field pl-9"
            aria-label="Search links"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            className="input-field w-auto py-2"
            aria-label="Sort by"
          >
            <option value="created_at">Sort by Date</option>
            <option value="clicks">Sort by Clicks</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
              setCurrentPage(1);
            }}
            className="btn-secondary px-3 py-2 text-xs"
            title="Toggle sort direction"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {order === 'desc' ? 'Descending' : 'Ascending'}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#4f46e5]" />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
            <button type="button" onClick={fetchLinks} className="btn-secondary mt-3 text-xs">
              Retry
            </button>
          </div>
        ) : paginatedLinks.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              {searchQuery ? 'No links match your search.' : 'No shortened links yet.'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {searchQuery
                ? 'Try a different keyword or clear the search filter.'
                : 'Shorten your first URL on the Overview or Home page.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Original URL</th>
                    <th className="px-5 py-3">Short URL</th>
                    <th className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('created_at')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                      >
                        Date Created
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('clicks')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                      >
                        Total Clicks
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900">
                  {paginatedLinks.map((link) => (
                    <tr
                      key={link.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="max-w-[260px] px-5 py-3.5">
                        <a
                          href={link.original_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={link.original_url}
                          className="block truncate text-slate-700 hover:text-[#4f46e5] dark:text-slate-300 dark:hover:text-indigo-400"
                        >
                          {link.original_url}
                        </a>
                      </td>
                      <td className="px-5 py-3.5">
                        <a
                          href={link.short_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[#4f46e5] hover:underline dark:text-indigo-400"
                        >
                          /{link.short_code}
                        </a>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(link.created_at)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                        {link.click_count}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            link.is_active
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {link.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(link.short_url)}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                            title="Copy Short URL"
                            aria-label={`Copy ${link.short_url}`}
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <a
                            href={link.original_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                            title="Open Original URL"
                            aria-label={`Open ${link.original_url}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                          <Link
                            to={`/dashboard/analytics/${link.id}`}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#4f46e5] dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                            title="View Analytics"
                            aria-label={`View analytics for ${link.short_code}`}
                          >
                            <BarChart3 className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(link)}
                            disabled={deletingId === link.id}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                            title="Delete URL"
                            aria-label={`Delete ${link.short_code}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 text-xs text-slate-600 sm:flex-row dark:border-slate-800 dark:text-slate-400">
              <p>
                Showing <span className="font-medium text-slate-900 dark:text-white">{startIndex + 1}</span>
                {' '}&ndash;{' '}
                <span className="font-medium text-slate-900 dark:text-white">
                  {Math.min(startIndex + PAGE_SIZE, links.length)}
                </span>{' '}
                of <span className="font-medium text-slate-900 dark:text-white">{links.length}</span> links
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="btn-secondary px-2.5 py-1.5 text-xs disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <span className="px-2 font-medium text-slate-700 dark:text-slate-300">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="btn-secondary px-2.5 py-1.5 text-xs disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="card w-full max-w-md p-6 shadow-xl">
            <h3
              id="delete-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-white"
            >
              Delete short link?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              This will permanently delete{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                /{pendingDelete.short_code}
              </span>{' '}
              and all of its recorded click analytics. This action cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deletingId !== null}
                className="btn-secondary px-4 py-2 text-xs sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => performDelete(pendingDelete)}
                disabled={deletingId !== null}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-rose-700 disabled:opacity-60 sm:text-sm"
              >
                {deletingId !== null ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete Link'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
