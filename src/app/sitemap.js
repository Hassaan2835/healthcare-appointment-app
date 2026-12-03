// Day 25: sitemap — the public pages search engines should crawl,
// plus one entry per doctor profile. Doctor ids come from the
// database first (the real, current list) and fall back to the sample
// data when the database cannot be reached, mirroring the listing API.
// Without NEXT_PUBLIC_SITE_URL the entries are relative, which is
// valid for a sitemap served from the site itself.
import prisma from "@/lib/prisma";
import { doctors as sampleDoctors } from "@/data/doctors";

const STATIC_ROUTES = [
  { url: "/", changeFrequency: "weekly", priority: 1 },
  { url: "/doctors", changeFrequency: "daily", priority: 0.9 },
  { url: "/login", changeFrequency: "monthly", priority: 0.3 },
  { url: "/register", changeFrequency: "monthly", priority: 0.3 },
  { url: "/api-docs", changeFrequency: "monthly", priority: 0.5 },
];

export default async function sitemap() {
  let doctorIds = [];
  try {
    const records = await prisma.doctor.findMany({
      where: { available: true },
      select: { id: true, updatedAt: true },
    });
    doctorIds = records.map((record) => ({
      id: record.id,
      updatedAt: record.updatedAt,
    }));
  } catch (error) {
    console.error("Sitemap database error, using sample doctors:", error);
    doctorIds = sampleDoctors.map((doctor) => ({ id: String(doctor.id) }));
  }

  const doctorEntries = doctorIds.map((doctor) => ({
    url: "/doctors/" + doctor.id,
    lastModified: doctor.updatedAt || new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...STATIC_ROUTES, ...doctorEntries];
}
