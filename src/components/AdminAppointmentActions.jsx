// Day 24: Admin management — actions on one appointment.
//
// Lives inside the admin appointments table. Which buttons show
// depends on the booking's current status: a PENDING booking can be
// confirmed or cancelled, a CONFIRMED one completed or cancelled,
// and a closed booking (COMPLETED / CANCELLED) gets no buttons.
// Cancelling asks once for confirmation. Every action calls PATCH
// /api/admin/appointments/[id] and refreshes the page on success so
// the table and the stats update without a manual reload.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

export default function AdminAppointmentActions({ appointmentId, status }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null); // "CONFIRMED" | "COMPLETED" | "CANCELLED" | null
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [error, setError] = useState("");

  async function changeStatus(nextStatus) {
    setBusy(nextStatus);
    setError("");
    try {
      const response = await fetch(`/api/admin/appointments/${appointmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not update the appointment.");
        return;
      }
      setConfirmingCancel(false);
      router.refresh();
    } catch {
      setError("Could not update the appointment. Please check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  if (status === "COMPLETED" || status === "CANCELLED") {
    return <span className="text-xs text-slate-500">—</span>;
  }

  if (confirmingCancel) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm font-medium text-slate-900 dark:text-white">
          Cancel this booking?
        </p>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex gap-2">
          <Button
            variant="danger"
            size="sm"
            loading={busy === "CANCELLED"}
            onClick={() => changeStatus("CANCELLED")}
          >
            Yes, cancel it
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy !== null}
            onClick={() => setConfirmingCancel(false)}
          >
            Keep it
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="flex flex-wrap gap-2">
        {status === "PENDING" && (
          <Button
            size="sm"
            loading={busy === "CONFIRMED"}
            disabled={busy !== null}
            onClick={() => changeStatus("CONFIRMED")}
          >
            Confirm
          </Button>
        )}
        {status === "CONFIRMED" && (
          <Button
            size="sm"
            loading={busy === "COMPLETED"}
            disabled={busy !== null}
            onClick={() => changeStatus("COMPLETED")}
          >
            Complete
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          disabled={busy !== null}
          onClick={() => setConfirmingCancel(true)}
        >
          Cancel
        </Button>
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
