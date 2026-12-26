import { useState } from 'react';
import { Check, Copy, ExternalLink, Link2, Loader2, Sparkles } from 'lucide-react';
import { API_BASE_URL, copyToClipboard, getErrorMessage, shortenUrl } from '../services/api';
import { useToast } from './Toast';

export default function ShortenerForm({ onShortened, compact = false }) {
  const { showToast } = useToast();
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedUrl = originalUrl.trim();
    if (!trimmedUrl) {
      setError('Please enter a URL to shorten.');
      return;
    }

    if (!/^https?:\/\//i.test(trimmedUrl)) {
      setError('URL must start with http:// or https://');
      return;
    }

    setLoading(true);
    try {
      const created = await shortenUrl({
        originalUrl: trimmedUrl,
        customAlias: customAlias.trim() || undefined,
      });
      setResult(created);
      setOriginalUrl('');
      setCustomAlias('');
      setCopied(false);
      showToast('Short link created successfully!', 'success');
      if (onShortened) {
        onShortened(created);
      }
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.short_url) return;
    try {
      await copyToClipboard(result.short_url);
      setCopied(true);
      showToast('Short URL copied to clipboard!', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy to clipboard. Please copy manually.', 'error');
    }
  };

  const hostPreview = API_BASE_URL.replace(/^https?:\/\//, '');

  return (
    <div className={compact ? '' : 'card p-5 sm:p-6'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className={`grid gap-3 ${compact ? 'md:grid-cols-[1.6fr_1fr_auto]' : 'sm:grid-cols-[1fr_auto]'}`}>
          <div className="relative">
            <label htmlFor={compact ? 'quick-long-url' : 'hero-long-url'} className="sr-only">
              Long URL
            </label>
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id={compact ? 'quick-long-url' : 'hero-long-url'}
              type="url"
              value={originalUrl}
              onChange={(e) => {
                setOriginalUrl(e.target.value);
                if (error) setError('');
              }}
              placeholder="Paste your long URL here (https://example.com/very/long/link)"
              className="input-field py-3 pl-10"
              required
              disabled={loading}
            />
          </div>

          {compact && (
            <div className="relative">
              <label htmlFor="quick-custom-alias" className="sr-only">
                Custom alias (optional)
              </label>
              <input
                id="quick-custom-alias"
                type="text"
                value={customAlias}
                onChange={(e) => {
                  setCustomAlias(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Custom alias (optional)"
                className="input-field py-3"
                maxLength={40}
                disabled={loading}
              />
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary whitespace-nowrap px-6 py-3">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Shortening...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Shorten URL
              </>
            )}
          </button>
        </div>

        {!compact && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label
              htmlFor="hero-custom-alias"
              className="shrink-0 text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Custom alias (optional)
            </label>
            <div className="flex flex-1 items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 focus-within:border-[#4f46e5] focus-within:ring-2 focus-within:ring-[#4f46e5]/20 dark:border-slate-700 dark:bg-slate-800/80">
              <span className="border-r border-slate-200 px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                {hostPreview}/
              </span>
              <input
                id="hero-custom-alias"
                type="text"
                value={customAlias}
                onChange={(e) => {
                  setCustomAlias(e.target.value);
                  if (error) setError('');
                }}
                placeholder="my-awesome-link"
                maxLength={40}
                disabled={loading}
                className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </p>
        )}
      </form>

      {result && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-indigo-900/70 dark:bg-indigo-950/30">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
              Your shortened link is ready
            </p>
            <div className="mt-1 flex items-center gap-2">
              <a
                href={result.short_url}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate text-base font-semibold text-[#4f46e5] hover:underline dark:text-indigo-300"
              >
                {result.short_url}
              </a>
              <ExternalLink className="h-4 w-4 shrink-0 text-[#4f46e5] dark:text-indigo-400" />
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
              {result.original_url}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-primary shrink-0 px-4 py-2 text-xs sm:text-sm"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Link
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
