import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import prisma from "@/lib/prisma";
import ProfileForm from "@/components/ProfileForm";
import AvatarUpload from "@/components/AvatarUpload";

export const metadata = {
  // Day 25: short title — the root layout adds the site name. Private
  // page, kept out of search results.
  title: "My Profile",
  description: "Your account details and appointment summary.",
  robots: { index: false, follow: false },
};

// This page is also covered by the auth middleware; the session
// check here is a second layer so the page never renders for guests.
export default async function ProfilePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      _count: { select: { appointments: true } },
    },
  });

  if (!user) {
    redirect("/login");
  }

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        My Profile
      </h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        Your account information is shown below.
      </p>

      <div className="mt-8 grid gap-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-800/70 p-6 shadow-sm dark:shadow-card sm:grid-cols-2">
        <div>
          <p className="text-sm font-medium text-slate-500">Name</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-white">{user.name}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Email</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-white">{user.email}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Phone</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-white">
            {user.phone || "Not added yet"}
          </p>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Account type</p>
          <p className="text-lg font-semibold capitalize text-slate-900 dark:text-white">
            {user.role.toLowerCase()}
          </p>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Member since</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-white">{memberSince}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Appointments booked</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-white">
            {user._count.appointments}
          </p>
        </div>
      </div>

      <AvatarUpload initialImage={user.image || null} userName={user.name} />

      <ProfileForm initialName={user.name} initialPhone={user.phone || ""} />
    </section>
  );
}
