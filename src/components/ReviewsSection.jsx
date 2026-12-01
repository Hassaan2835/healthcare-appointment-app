// Day 23: Reviews & Ratings — the reviews section on a doctor's
// detail page.
//
// Fetches GET /api/doctors/[id]/reviews: the doctor's average rating
// and review count, the newest written reviews (10 per page, with a
// "Show more" button), and — for a signed-in patient with a COMPLETED
// visit — the review form. For a sample doctor the endpoint returns
// the fixed rating from the sample data and no written reviews, and
// the form stays hidden because a sample doctor cannot be reviewed.

"use client";

import { useCallback, useEffect, useState } from "react";
import StarRating from "./StarRating";
import ReviewForm from "./ReviewForm";
import Spinner from "./ui/Spinner";

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function ReviewsSection({ doctorId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadPage = useCallback(
    async (page) => {
      const response = await fetch(
        `/api/doctors/${doctorId}/reviews?page=${page}&limit=10`
      );
      if (!response.ok) {
        throw new Error("Reviews could not be loaded.");
      }
      return response.json();
    },
    [doctorId]
  );

  const loadFirstPage = useCallback(async () => {
    try {
      setError(null);
      const fresh = await loadPage(1);
      setData(fresh);
    } catch {
      setError("Reviews could not be loaded right now. Please try again later.");
    }
  }, [loadPage]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  async function handleShowMore() {
    if (!data || loadingMore || data.page >= data.pages) return;
    setLoadingMore(true);
    try {
      const next = await loadPage(data.page + 1);
      setData((current) => ({
        ...next,
        reviews: [...(current?.reviews || []), ...next.reviews],
      }));
    } catch {
      setError("More reviews could not be loaded right now.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section
      id="reviews"
      aria-label="Reviews and ratings"
      className="mt-8 scroll-mt-24 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-800/70 p-7 sm:p-8"
    >
      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
        Reviews &amp; Ratings
      </h2>

      {error && !data && (
        <p role="alert" className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          {error}
        </p>
      )}

      {!data && !error && (
        <div className="mt-6">
          <Spinner label="Loading reviews…" />
        </div>
      )}

      {data && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {data.average ? (
              <>
                <StarRating value={data.average} size="lg" />
                <p className="font-semibold text-slate-900 dark:text-white">
                  {data.average} out of 5
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Based on {data.count} review{data.count === 1 ? "" : "s"}
                </p>
              </>
            ) : (
              <p className="text-slate-600 dark:text-slate-400">
                No reviews yet — be the first patient to rate this doctor after your visit.
              </p>
            )}
          </div>

          {data.reviews.length > 0 ? (
            <ul className="mt-6 space-y-5">
              {data.reviews.map((review) => (
                <li
                  key={review.id}
                  className="border-t border-slate-200 dark:border-white/10 pt-5 first:border-t-0 first:pt-0"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-mint-300 to-mint-600 text-sm font-bold text-navy-950">
                      {review.patientName.charAt(0)}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {review.patientName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                    <span className="ml-auto">
                      <StarRating value={review.rating} size="sm" />
                    </span>
                  </div>
                  {review.comment && (
                    <p className="mt-3 leading-relaxed text-slate-700 dark:text-slate-300">
                      {review.comment}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            data.average === null && (
              <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                Written reviews will appear here once patients share their experience.
              </p>
            )
          )}

          {data.page < data.pages && (
            <button
              type="button"
              onClick={handleShowMore}
              disabled={loadingMore}
              className="mt-6 rounded-xl border border-slate-200 dark:border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:border-mint-400/60 hover:text-mint-600 dark:hover:text-mint-300 disabled:opacity-50"
            >
              {loadingMore ? "Loading…" : "Show more reviews"}
            </button>
          )}

          {error && (
            <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          {data.canReview && (
            <div className="mt-8">
              <ReviewForm
                doctorId={doctorId}
                myReview={data.myReview}
                onChanged={loadFirstPage}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
