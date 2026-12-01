// Day 23: Reviews & Ratings — star display and star picker.
//
// Two modes, one component:
//   <StarRating value={4.7} />            — read-only average, with a
//     half star when the value sits between two whole stars.
//   <StarRating value={rating} onChange={setRating} interactive />
//     — five buttons, keyboard accessible, with a hover preview.
//
// Stars use text glyphs (no icon dependency) in the app's amber accent
// for filled stars and slate for empty ones, in both themes.

"use client";

import { useState } from "react";

function Star({ filled, half, size }) {
  const sizeClass =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-lg";
  if (half) {
    return (
      <span
        className={`relative inline-block ${sizeClass} leading-none`}
        aria-hidden="true"
      >
        <span className="text-slate-300 dark:text-slate-600">★</span>
        <span className="absolute inset-0 overflow-hidden text-amber-400 w-1/2">
          ★
        </span>
      </span>
    );
  }
  return (
    <span
      className={`${sizeClass} leading-none ${
        filled ? "text-amber-400" : "text-slate-300 dark:text-slate-600"
      }`}
      aria-hidden="true"
    >
      ★
    </span>
  );
}

export default function StarRating({
  value = 0,
  onChange = null,
  interactive = false,
  size = "md",
  label = "Rating",
}) {
  const [hovered, setHovered] = useState(0);
  const shown = interactive ? hovered || value : value;

  if (!interactive) {
    const full = Math.floor(value);
    const half = value - full >= 0.5;
    return (
      <span
        role="img"
        aria-label={`${label}: ${value} out of 5 stars`}
        className="inline-flex items-center gap-0.5"
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            filled={star <= full}
            half={star === full + 1 && half}
            size={size}
          />
        ))}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1"
      role="radiogroup"
      aria-label={label}
      onMouseLeave={() => setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={star === value}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => setHovered(star)}
          onFocus={() => setHovered(star)}
          onBlur={() => setHovered(0)}
          className="rounded p-0.5 transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint-400"
        >
          <Star filled={star <= shown} size={size} />
        </button>
      ))}
    </span>
  );
}
