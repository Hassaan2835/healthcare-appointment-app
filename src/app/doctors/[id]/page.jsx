import Link from "next/link";
import { notFound } from "next/navigation";
import { doctors } from "@/data/doctors";
import prisma from "@/lib/prisma";
import { serializeDbDoctor } from "@/lib/doctors-api";
import { pageMetadata, physicianJsonLd } from "@/lib/seo";
import ReviewsSection from "@/components/ReviewsSection";

export function generateStaticParams() {
  return doctors.map((doctor) => ({ id: String(doctor.id) }));
}

// Day 25: each doctor gets a real search title and description —
// "<Name> - <Specialty> | HealthCare Appointments" — instead of
// inheriting the generic site title. Unknown ids fall back to the
// site default (the page itself still 404s below).
export async function generateMetadata({ params }) {
  const doctor = await findDoctor(params.id);
  if (!doctor) return {};
  return pageMetadata({
    title:
      doctor.name +
      " - " +
      doctor.specialty +
      (doctor.city ? " in " + doctor.city : ""),
    description:
      "Book an appointment with " +
      doctor.name +
      ", " +
      doctor.specialty +
      " with " +
      doctor.experienceYears +
      " years of experience. Consultation fee Rs. " +
      doctor.fee +
      ".",
    path: "/doctors/" + doctor.id,
  });
}

// Day 23: a real doctor from the database now resolves here too, not
// just the built-in sample doctors — otherwise a patient who finds a
// database doctor in the listing would land on a 404 when opening
// their profile (and could never reach the reviews form). The database
// is tried first; when it cannot be reached the page falls back to the
// sample data exactly as before. Fields the database does not store
// (timings, languages) fall back to neutral defaults below.
async function findDoctor(id) {
  try {
    const record = await prisma.doctor.findUnique({
      where: { id },
      include: { user: { select: { name: true } } },
    });
    if (record) return serializeDbDoctor(record);
  } catch (error) {
    console.error(`Doctor detail page database error for ${id}:`, error);
  }
  return doctors.find((item) => String(item.id) === id) || null;
}

function initials(name) {
  return name
    .replace("Dr. ", "")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
}

export default async function DoctorDetailPage({ params }) {
  const doctor = await findDoctor(params.id);
  if (!doctor) notFound();

  const related = doctors
    .filter((item) => item.specialty === doctor.specialty && String(item.id) !== String(doctor.id))
    .slice(0, 2);

  const facts = [
    { label: "Experience", value: doctor.experienceYears + " years" },
    {
      label: "Rating",
      value:
        doctor.rating !== null && doctor.rating !== undefined
          ? doctor.rating + " (" + doctor.reviews + " reviews)"
          : "No reviews yet",
    },
    { label: "Consultation Fee", value: "Rs. " + doctor.fee },
    { label: "Timings", value: doctor.timings || "Mon - Sat, 9 AM - 6 PM" },
    {
      label: "Languages",
      value:
        doctor.languages && doctor.languages.length > 0
          ? doctor.languages.join(", ")
          : "English, Urdu",
    },
    {
      label: "Availability",
      value: doctor.availableToday ? "Available today" : "Next slot tomorrow",
    },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      {/* Day 25: Physician structured data for this doctor. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(physicianJsonLd(doctor)),
        }}
      />
      <Link href="/doctors" className="text-sm font-medium text-mint-600 dark:text-mint-300 transition hover:text-mint-700 dark:hover:text-mint-200">
        &larr; Back to all doctors
      </Link>

      <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-800/70 shadow-sm dark:shadow-card">
        <div className="relative p-7 sm:p-10">
          <div
            className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-mint-500/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-mint-300 to-mint-600 font-display text-3xl font-bold text-navy-950">
              {initials(doctor.name)}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mint-600 dark:text-mint-400">
                {doctor.specialty}
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
                {doctor.name}
              </h1>
              <p className="mt-1.5 text-slate-700 dark:text-slate-300">{doctor.qualification}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {doctor.hospital} - {doctor.city}
              </p>
            </div>
            <div className="sm:ml-auto">
              <Link
                href={"/appointments?doctor=" + doctor.id}
                className="inline-block w-full rounded-xl bg-mint-400 px-6 py-3 text-center font-semibold text-navy-950 shadow-glow transition hover:bg-mint-300 sm:w-auto"
              >
                Book Appointment
              </Link>
              <p className="mt-2 text-center text-xs text-slate-600 dark:text-slate-400">
                Fee Rs. {doctor.fee} - pay at clinic
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-px border-t border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label} className="bg-slate-100 dark:bg-navy-850 px-7 py-5">
              <p className="text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400">{fact.label}</p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-white">{fact.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-800/70 p-7 sm:p-8">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">About {doctor.name}</h2>
        <p className="mt-3 leading-relaxed text-slate-700 dark:text-slate-300">{doctor.about}</p>
      </div>

      {/* Day 23: Reviews & Ratings — the live average, written reviews
          and, for a patient with a completed visit, the review form. */}
      <ReviewsSection doctorId={String(doctor.id)} />

      {related.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Other {doctor.specialty} specialists
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {related.map((item) => (
              <li key={item.id}>
                <Link
                  href={"/doctors/" + item.id}
                  className="block rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-navy-800/70 p-5 transition hover:border-mint-400/50"
                >
                  <p className="font-semibold text-slate-900 dark:text-white">{item.name}</p>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                    {item.hospital} - {item.city} - Rs. {item.fee}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
