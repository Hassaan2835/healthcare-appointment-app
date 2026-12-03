import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import prisma from "@/lib/prisma";
import AdminAppointmentsTable from "@/components/AdminAppointmentsTable";
import Pagination from "@/components/Pagination";
import { Button } from "@/components/ui";

export const metadata = {
  // Day 25: short title — the root layout adds the site name. Private
  // page, kept out of search results.
  title: "Manage Appointments | Admin",
  description:
    "Confirm, complete or cancel bookings from the admin panel.",
  robots: { index: false, follow: false },
};

// Day 24: Admin management — all bookings in one place.
// Server component, ADMIN-only (the middleware already requires a
// session; the role check below sends anyone else to their own
// dashboard). Status filter (?status=PENDING|CONFIRMED|COMPLETED|
// CANCELLED|all) + pagination (10 per page) through the same
// Pagination primitive the patient dashboard uses (Day 22).
// The table's Actions column calls PATCH
// /api/admin/appointments/[id] and refreshes on success.

const APPOINTMENTS_PER_PAGE = 10;

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default async function AdminAppointmentsPage({ searchParams }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const statusFilter = STATUS_FILTERS.some(
    (filter) => filter.value === searchParams?.status
  )
    ? searchParams.status
    : "all";
  const rawPage = Number.parseInt(searchParams?.page || "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const where =
    statusFilter === "all" ? {} : { status: statusFilter };

  const [total, appointments] = await Promise.all([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * APPOINTMENTS_PER_PAGE,
      take: APPOINTMENTS_PER_PAGE,
      include: {
        patient: { select: { name: true, email: true } },
        doctor: {
          include: { user: { select: { name: true } } },
        },
      },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / APPOINTMENTS_PER_PAGE));
  const safePage = Math.min(page, pages);

  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mint-600 dark:text-mint-400">
            Admin · Manage
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Appointments
          </h1>
          <p className="mt-2 max-w-xl text-slate-600 dark:text-slate-400">
            Confirm new bookings, mark visits complete, or cancel them.
            Patients are emailed about every change.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button href="/admin" variant="outline">
            Back to Admin Dashboard
          </Button>
          <Button href="/admin/users">Manage Users</Button>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {STATUS_FILTERS.map((filter) => {
          const isActive = filter.value === statusFilter;
          return (
            <Link
              key={filter.value}
              href={`/admin/appointments?status=${filter.value}`}
              aria-current={isActive ? "true" : undefined}
              className={
                isActive
                  ? "rounded-full bg-mint-400 px-4 py-2 text-sm font-semibold text-navy-950"
                  : "rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-800/60 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:border-mint-400/60 hover:text-mint-600 dark:hover:text-mint-300"
              }
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      <div className="mt-6">
        {appointments.length > 0 ? (
          <AdminAppointmentsTable appointments={appointments} showActions />
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/15 bg-white dark:bg-navy-800/50 px-6 py-10 text-center">
            <p className="font-medium text-slate-900 dark:text-white">No appointments here</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
              {statusFilter === "all"
                ? "Bookings will appear here as soon as patients start booking visits."
                : `No ${statusFilter.toLowerCase()} appointments right now.`}
            </p>
          </div>
        )}
      </div>

      {total > APPOINTMENTS_PER_PAGE && (
        <div className="mt-6">
          <Pagination
            page={safePage}
            pages={pages}
            total={total}
            pageSize={APPOINTMENTS_PER_PAGE}
            hrefForPage={`/admin/appointments?status=${statusFilter}&page={page}`}
          />
        </div>
      )}
    </section>
  );
}
