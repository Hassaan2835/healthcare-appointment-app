// Day 23: Reviews & Ratings — the form a patient uses to leave or
// edit their review of a doctor.
//
// Shown only when the reviews endpoint says the patient may review
// (canReview): they have a COMPLETED visit with this doctor. When the
// patient already reviewed the doctor, myReview prefills the stars and
// comment so the same form edits it — one review per patient per
// doctor, enforced by the API. A delete button appears for an existing
// review; after a successful save or delete the parent refetches the
// section through onChanged.

"use client";

import { useState } from "react";
import Link from "next/link";
import StarRating from "./StarRating";
import { Button } from "./ui";
import { Textarea } from "./ui";

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export default function ReviewForm({ doctorId, myReview = null, onChanged }) {
  const [rating, setRating] = useState(myReview?.rating ?? 0);
  const [comment, setComment] = useState(myReview?.comment ?? "");
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!rating) {
      setError("Please choose a star rating first.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/doctors/${doctorId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401) {
          setError("Please log in to leave a review.");
        } else {
          setError(data.error || "Your review could not be saved. Please try again.");
        }
        return;
      }
      setNotice(data.message || "Thank you — your review has been posted.");
      onChanged?.();
    } catch {
      setError("Your review could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!myReview || deleting) return;
    if (!window.confirm("Delete your review of this doctor?")) return;
    setError(null);
    setNotice(null);
    setDeleting(true);
    try {
      const response = await fetch(`/api/reviews/${myReview.id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Your review could not be deleted. Please try again.");
        return;
      }
      setRating(0);
      setComment("");
      setNotice(data.message || "Your review has been deleted.");
      onChanged?.();
    } catch {
      setError("Your review could not be deleted. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-navy-850/60 p-5"
    >
      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
        {myReview ? "Your review" : "Rate your visit"}
      </h3>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        {myReview
          ? "Update your stars or comment — your earlier review is replaced, not duplicated."
          : "How was your visit? Your review helps other patients choose with confidence."}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <StarRating
          value={rating}
          onChange={setRating}
          interactive
          size="lg"
          label="Your star rating"
        />
        {rating > 0 && (
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {RATING_LABELS[rating]}
          </span>
        )}
      </div>

      <div className="mt-4">
        <Textarea
          id="review-comment"
          label="Your review (optional)"
          placeholder="What went well? Was the doctor easy to talk to, on time, clear about the treatment?"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={1000}
          rows={4}
        />
        <p className="mt-1 text-right text-xs text-slate-500">
          {comment.length}/1000
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">
          {error}
          {error.includes("log in") && (
            <>
              {" "}
              <Link href="/login" className="underline hover:no-underline">
                Log in
              </Link>
            </>
          )}
        </p>
      )}
      {notice && !error && (
        <p role="status" className="mt-3 text-sm font-medium text-mint-600 dark:text-mint-300">
          {notice}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving
            ? "Saving…"
            : myReview
              ? "Update review"
              : "Post review"}
        </Button>
        {myReview && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="text-sm font-medium text-red-600 dark:text-red-400 transition hover:text-red-700 dark:hover:text-red-300 disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Delete my review"}
          </button>
        )}
      </div>
    </form>
  );
}
