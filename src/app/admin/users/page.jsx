import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import prisma from "@/lib/prisma";
import AdminUserActions from "@/components/AdminUserActions";
import Pagination from "@/components/Pagination";
import { Button, Input, Select } from "@/components/ui";

export const metadata = {
  // Day 25: short title — the root layout adds the site name. Private
  // page, kept out of search results.
  title: "Manage Users | Admin",
  description:
    "Search users, change their role, or remove accounts from the admin panel.",
  robots: { index: false, follow: false },
};

// Day 24: Admin management — everyone with an account in one place.
// Server component, ADMIN-only. Search by name or email (?q=), filter
// by role (?role=), paginated (10 per page) — the same query rules as
// GET /api/admin/users, which is the API twin of this page. Each row
// carries its role select and delete button (AdminUserActions);
// the admin's own row shows "This is you" instead, because the API
// refuses self-changes anyway.

const USERS_PER_PAGE = 10;

const ROLE_FILTERS = ["all", "PATIENT", "DOCTOR", "ADMIN"];

const ROLE_STYLES = {
  ADMIN: "border-mint-400/30 bg-mint-400/10 text-mint-600 dark:text-mint-300",
  DOCTOR: "border-sky-400/30 bg-sky-400/10 text-sky-600 dark:text-sky-300",
  PATIENT: "border-slate-200 dark:border-white/15 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300",
};

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminUsersPage({ searchParams }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const q = typeof searchParams?.q === "string" ? searchParams.q.trim() : "";
  const roleFilter = ROLE_FILTERS.includes(
    String(searchParams?.role || "").toUpperCase()
  )
    ? String(searchParams.role).toUpperCase()
    : "all";
  const rawPage = Number.parseInt(searchParams?.page || "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const where = {
    ...(roleFilter !== "all" ? { role: roleFilter } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * USERS_PER_PAGE,
      take: USERS_PER_PAGE,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        createdAt: true,
        _count: { select: { appointments: true } },
        doctorProfile: { select: { specialization: true } },
      },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / USERS_PER_PAGE));
  const safePage = Math.min(page, pages);
  const queryString = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(roleFilter !== "all" ? { role: roleFilter } : {}),
  }).toString();

  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mint-600 dark:text-mint-400">
            Admin · Manage
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Users
          </h1>
          <p className="mt-2 max-w-xl text-slate-600 dark:text-slate-400">
            {total} account{total === 1 ? "" : "s"} — change a role or
            remove an account. Deleting a user also removes their
            appointments and reviews.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button href="/admin" variant="outline">
            Back to Admin Dashboard
          </Button>
          <Button href="/admin/appointments">Manage Appointments</Button>
        </div>
      </div>

      <form
        method="get"
        className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-800/70 p-4 shadow-sm dark:shadow-card sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <Input
            id="q"
            name="q"
            label="Search users"
            defaultValue={q}
            placeholder="Name or email…"
          />
        </div>
        <div className="sm:w-44">
          <Select id="role" name="role" label="Role" defaultValue={roleFilter}>
            <option value="all">All roles</option>
            <option value="PATIENT">Patient</option>
            <option value="DOCTOR">Doctor</option>
            <option value="ADMIN">Admin</option>
          </Select>
        </div>
        <Button type="submit">Search</Button>
        {(q || roleFilter !== "all") && (
          <Button href="/admin/users" variant="ghost">
            Clear
          </Button>
        )}
      </form>

      <div className="mt-6">
        {users.length > 0 ? (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-800/70 shadow-sm dark:shadow-card">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  <th scope="col" className="px-5 py-4 font-semibold">
                    User
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Joined
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Bookings
                  </th>
                  <th scope="col" className="px-5 py-4 font-semibold">
                    Manage
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-slate-200 dark:border-white/5 last:border-0 hover:bg-slate-100 dark:hover:bg-white/[0.03]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {user.name}
                        {user.doctorProfile && (
                          <span className="ml-2 text-xs font-normal text-mint-600 dark:text-mint-300">
                            {user.doctorProfile.specialization}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                      {user.phone && (
                        <p className="text-xs text-slate-500">{user.phone}</p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${ROLE_STYLES[user.role] || ROLE_STYLES.PATIENT}`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-700 dark:text-slate-300">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                      {user._count.appointments}
                    </td>
                    <td className="px-5 py-4">
                      <AdminUserActions
                        userId={user.id}
                        userName={user.name}
                        currentRole={user.role}
                        isSelf={user.id === session.user.id}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/15 bg-white dark:bg-navy-800/50 px-6 py-10 text-center">
            <p className="font-medium text-slate-900 dark:text-white">No users found</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Try a different search or role filter.
            </p>
          </div>
        )}
      </div>

      {total > USERS_PER_PAGE && (
        <div className="mt-6">
          <Pagination
            page={safePage}
            pages={pages}
            total={total}
            pageSize={USERS_PER_PAGE}
            hrefForPage={`/admin/users?${queryString}${queryString ? "&" : ""}page={page}`}
          />
        </div>
      )}

      <p className="mt-6 text-sm text-slate-500">
        <Link
          href="/admin/appointments"
          className="font-medium text-mint-600 hover:underline dark:text-mint-400"
        >
          Manage appointments →
        </Link>
      </p>
    </section>
  );
}
