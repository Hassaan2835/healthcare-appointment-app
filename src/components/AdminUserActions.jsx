// Day 24: Admin management — actions on one user.
//
// Lives inside the admin users table. The role select calls PATCH
// /api/admin/users/[id] as soon as it changes; Delete asks once for
// confirmation, then calls DELETE on the same route. Both refresh
// the page on success. The admin's own row is rendered without
// actions — the API refuses self-changes anyway, so the UI never
// offers a button that cannot work.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

const ROLES = ["PATIENT", "DOCTOR", "ADMIN"];

export default function AdminUserActions({ userId, userName, currentRole, isSelf }) {
  const router = useRouter();
  const [role, setRole] = useState(currentRole);
  const [busy, setBusy] = useState(null); // "role" | "delete" | null
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState("");

  async function changeRole(nextRole) {
    setRole(nextRole);
    setBusy("role");
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await response.json();
      if (!response.ok) {
        setRole(currentRole);
        setError(data.error || "Could not change the role.");
        return;
      }
      router.refresh();
    } catch {
      setRole(currentRole);
      setError("Could not change the role. Please check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  async function deleteUser() {
    setBusy("delete");
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not delete the user.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not delete the user. Please check your connection and try again.");
    } finally {
      setBusy(null);
      setConfirmingDelete(false);
    }
  }

  if (isSelf) {
    return <span className="text-xs text-slate-500">This is you</span>;
  }

  if (confirmingDelete) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm font-medium text-slate-900 dark:text-white">
          Delete {userName}?
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Their appointments and reviews go with them.
        </p>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex gap-2">
          <Button variant="danger" size="sm" loading={busy === "delete"} onClick={deleteUser}>
            Yes, delete
          </Button>
          <Button variant="ghost" size="sm" disabled={busy !== null} onClick={() => setConfirmingDelete(false)}>
            Keep
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`role-${userId}`}>
          Role for {userName}
        </label>
        <select
          id={`role-${userId}`}
          value={role}
          disabled={busy !== null}
          onChange={(event) => changeRole(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 dark:border-white/15 dark:bg-navy-900 dark:text-white"
        >
          {ROLES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy !== null}
          onClick={() => setConfirmingDelete(true)}
        >
          Delete
        </Button>
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
