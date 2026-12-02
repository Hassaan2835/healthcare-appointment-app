// Day 24: Admin management — availability toggle for one doctor.
//
// Lives in the doctors list on the admin dashboard. One click calls
// PATCH /api/admin/doctors/[id] with the flipped availability and
// refreshes the page on success, so the listing and the doctor
// detail page stop offering the doctor for new bookings at once.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminDoctorAvailabilityToggle({ doctorId, available }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/doctors/${doctorId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ available: !available }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not update availability.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not update availability. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={available}
        aria-label={available ? "Mark doctor unavailable" : "Mark doctor available"}
        disabled={busy}
        onClick={toggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          available ? "bg-mint-400" : "bg-slate-300 dark:bg-white/20"
        } disabled:opacity-60`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            available ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </span>
  );
}
