// Day 22: Reusable pagination — numbered pages with Prev / Next,
// "Showing X–Y of Z", and an optional page-size selector.
//
// Two ways to drive it:
//   - Client pages pass onPageChange(page) / onPageSizeChange(size)
//     and the component renders buttons (doctors listing).
//   - Server pages pass hrefForPage, a URL pattern containing "{page}"
//     (e.g. "/dashboard?status=all&page={page}"), and the component
//     renders links — a plain string, so a server component can pass it.
"use client";

import Link from "next/link";

const PAGE_SIZE_OPTIONS = [6, 9, 12, 20];

// Compact page list: first page, last page, and a window around the
// current page, with "…" where pages are skipped. Always includes the
// current page, so the list is never empty.
export function pageNumbers(page, pages) {
  if (pages <= 7) {
    return Array.from({ length: pages }, (_, i) => i + 1);
  }
  const window = [1, pages, page - 1, page, page + 1].filter(
    (value) => value >= 1 && value <= pages
  );
  const unique = [...new Set(window)].sort((a, b) => a - b);
  const numbers = [];
  for (let i = 0; i < unique.length; i++) {
    if (i > 0 && unique[i] - unique[i - 1] > 1) numbers.push("…");
    numbers.push(unique[i]);
  }
  return numbers;
}

export default function Pagination({
  page,
  pages,
  total,
  pageSize,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  onPageChange,
  onPageSizeChange,
  hrefForPage,
}) {
  const safePages = Math.max(1, pages || 1);
  const safePage = Math.min(Math.max(1, page || 1), safePages);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(total, safePage * pageSize);

  function renderPageButton(value, key) {
    const isCurrent = value === safePage;
    const className = isCurrent
      ? "min-w-9 rounded-lg bg-mint-400 px-2.5 py-2 text-sm font-semibold text-navy-950"
      : "min-w-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-800/60 px-2.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:border-mint-400/60 hover:text-mint-600 dark:hover:text-mint-300";
    if (hrefForPage) {
      return (
        <Link
          key={key}
          href={hrefForPage.replace("{page}", String(value))}
          aria-current={isCurrent ? "page" : undefined}
          className={className}
        >
          {value}
        </Link>
      );
    }
    return (
      <button
        key={key}
        type="button"
        onClick={() => onPageChange?.(value)}
        disabled={isCurrent}
        aria-current={isCurrent ? "page" : undefined}
        className={className}
      >
        {value}
      </button>
    );
  }

  function renderNavButton(label, target, disabled) {
    const className =
      "rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-800/60 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:border-mint-400/60 hover:text-mint-600 dark:hover:text-mint-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 dark:disabled:hover:border-white/15";
    if (hrefForPage) {
      return disabled ? (
        <span key={label} aria-disabled="true" className={className}>
          {label}
        </span>
      ) : (
        <Link
          key={label}
          href={hrefForPage.replace("{page}", String(target))}
          className={className}
        >
          {label}
        </Link>
      );
    }
    return (
      <button
        key={label}
        type="button"
        onClick={() => onPageChange?.(target)}
        disabled={disabled}
        className={className}
      >
        {label}
      </button>
    );
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
        Showing {from}–{to} of {total} result{total === 1 ? "" : "s"}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {renderNavButton("← Prev", safePage - 1, safePage <= 1)}
        {pageNumbers(safePage, safePages).map((value, index) =>
          value === "…"
            ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="px-1 text-sm text-slate-500"
              >
                …
              </span>
            )
            : renderPageButton(value, `page-${value}`)
        )}
        {renderNavButton("Next →", safePage + 1, safePage >= safePages)}
      </div>

      {onPageSizeChange && (
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          Per page
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            aria-label="Results per page"
            className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-800 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-mint-400/60 focus:outline-none focus:ring-2 focus:ring-mint-400/40"
          >
            {pageSizeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      )}
    </nav>
  );
}
