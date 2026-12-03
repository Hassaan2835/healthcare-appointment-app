import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import prisma from "@/lib/prisma";
import DashboardStats from "@/components/DashboardStats";
import AppointmentCard from "@/components/AppointmentCard";
import Pagination from "@/components/Pagination";
import { Button } from "@/components/ui";

export const metadata = {
  // Day 25: short title — the root layout adds the site name. Private
  // page, kept out of search results.
  title: "My Dashboard",
  description:
    "Your upcoming and past appointments, at a glance. Book, track and manage your visits.",
  robots: { index: false, follow: false },
};

// Day 11: Patient Dashboard.
// Server component, protected by both the auth middleware and the
// session check below. Reads real appointments from Prisma.
//
// Day 16: bookings are saved through POST /api/appointments, so a real
// booking now shows up here instead of the empty state below.
//
// Day 22: the appointments list is filterable by status and paginated
// (5 per page) through ?status=…&page=… — with many bookings the page
// used to render every appointment at once.
export default async function DashboardPage({ searchParams }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      appointments: {
        include: {
          doctor: {
            include: { user: { select: { name: true } } },
          },
        },
        orderBy: { date: "asc" },
      },
    },
  });

  if (!user) {
    redirect("/login");
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const appointments = user.appointments || [];
  const isUpcoming = (appointment) =>
    new Date(appointment.date) >= todayStart &&
    (appointment.status === "PENDING" || appointment.status === "CONFIRMED");

  const upcoming = appointments.filter(isUpcoming);

  const stats = {
    total: appointments.length,
    upcoming: upcoming.length,
    completed: appointments.filter((a) => a.status === "COMPLETED").length,
    cancelled: appointments.filter((a) => a.status === "CANCELLED").length,
  };

  const nextAppointment = upcoming[0] || null;
  const firstName = user.name.split(" ")[0];

  // Day 22: status filter + pagination for the appointments list.
  // "Past" means a visit date already gone by (cancelled bookings have
  // their own filter instead of hiding inside Past). Upcoming sorts
  // soonest-first; every other view sorts newest-first.
  const APPOINTMENTS_PER_PAGE = 5;
  const STATUS_FILTERS = [
    { value: "all", label: "All" },
    { value: "upcoming", label: "Upcoming" },
    { value: "past", label: "Past" },
    { value: "cancelled", label: "Cancelled" },
    { value: "completed", label: "Completed" },
  ];
  const statusFilter = STATUS_FILTERS.some(
    (filter) => filter.value === searchParams?.status
  )
    ? searchParams.status
    : "all";
  const isPast = (appointment) =>
    new Date(appointment.date) < todayStart &&
    appointment.status !== "CANCELLED";
  const filteredAppointments = appointments
    .filter((appointment) =>
      statusFilter === "all"
        ? true
        : statusFilter === "upcoming"
          ? isUpcoming(appointment)
          : statusFilter === "past"
            ? isPast(appointment)
            : appointment.status === statusFilter.toUpperCase()
    )
    .sort((a, b) =>
      statusFilter === "upcoming"
        ? new Date(a.date) - new Date(b.date)
        : new Date(b.date) - new Date(a.date)
    );
  const appointmentPages = Math.max(
    1,
    Math.ceil(filteredAppointments.length / APPOINTMENTS_PER_PAGE)
  );
  const requestedPage = Number.parseInt(searchParams?.page || "1", 10);
  const appointmentPage =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, appointmentPages)
      : 1;
  const pagedAppointments = filteredAppointments.slice(
    (appointmentPage - 1) * APPOINTMENTS_PER_PAGE,
    appointmentPage * APPOINTMENTS_PER_PAGE
  );
  const emptyFilterMessage =
    statusFilter === "upcoming"
      ? "You have no upcoming visits. Book your next appointment in under a minute."
      : statusFilter === "past"
        ? "No past visits yet — completed appointments will show up here."
        : statusFilter === "cancelled"
          ? "No cancelled appointments."
          : statusFilter === "completed"
            ? "No completed appointments yet."
            : "When you book a visit it will show up here with the doctor, date and status.";

  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mint-600 dark:text-mint-400">
            Patient dashboard
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-2 max-w-xl text-slate-600 dark:text-slate-400">
            {nextAppointment
              ? "Your next visit is coming up — details are below."
              : "You have no upcoming visits. Book your next appointment in under a minute."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button href="/appointments">Book Appointment</Button>
          <Button href="/doctors" variant="outline">
            Find Doctors
          </Button>
        </div>
      </div>

      <div className="mt-8">
        <DashboardStats stats={stats} />
      </div>

      {nextAppointment && (
        <div className="mt-8 rounded-2xl border border-mint-400/30 bg-white dark:bg-navy-800/80 p-6 shadow-sm dark:shadow-card">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mint-600 dark:text-mint-400">
            Next appointment
          </p>
          <div className="mt-4">
            <AppointmentCard appointment={nextAppointment} />
          </div>
        </div>
      )}

      {/* Day 22: one appointments list with a status filter and
          pagination, instead of the old ever-growing Upcoming + Past
          sections. Filter pills are links so the view is shareable and
          survives a refresh; changing the filter resets to page 1. */}
      <div className="mt-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            My appointments
          </h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter appointments by status">
            {STATUS_FILTERS.map((filter) => (
              <Link
                key={filter.value}
                href={`/dashboard?status=${filter.value}`}
                aria-current={statusFilter === filter.value ? "true" : undefined}
                className={
                  statusFilter === filter.value
                    ? "rounded-full bg-mint-400 px-4 py-2 text-sm font-semibold text-navy-950"
                    : "rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-navy-800/60 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:border-mint-400/60 hover:text-mint-600 dark:hover:text-mint-300"
                }
              >
                {filter.label}
              </Link>
            ))}
          </div>
        </div>

        {pagedAppointments.length > 0 ? (
          <>
            <div className="mt-4 grid gap-4">
              {pagedAppointments.map((appointment) => (
                <AppointmentCard key={appointment.id} appointment={appointment} />
              ))}
            </div>
            <Pagination
              page={appointmentPage}
              pages={appointmentPages}
              total={filteredAppointments.length}
              pageSize={APPOINTMENTS_PER_PAGE}
              hrefForPage={`/dashboard?status=${statusFilter}&page={page}`}
            />
          </>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-200 dark:border-white/15 bg-white dark:bg-navy-800/50 px-6 py-10 text-center">
            <p className="font-medium text-slate-900 dark:text-white">No appointments found</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
              {emptyFilterMessage}
            </p>
            <Link
              href="/doctors"
              className="mt-5 inline-block rounded-xl bg-mint-400 px-5 py-2.5 text-sm font-semibold text-navy-950 transition hover:bg-mint-300"
            >
              Browse Doctors
            </Link>
          </div>
        )}
      </div>

      <p className="mt-10 text-center text-sm text-slate-500">
        Need to change your details?{" "}
        <Link href="/profile" className="font-medium text-mint-600 dark:text-mint-300 hover:text-mint-700 dark:hover:text-mint-400">
          Go to My Profile
        </Link>
      </p>
    </section>
  );
}
