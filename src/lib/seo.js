// Day 25: shared SEO configuration and helpers.
//
// The live site URL is not known yet, so canonical links and absolute
// Open Graph URLs are only emitted when NEXT_PUBLIC_SITE_URL is set
// (see .env.example). Until the owner supplies the deployed URL, pages
// still get full titles, descriptions, Open Graph/Twitter tags and
// structured data — just no invented canonical URL.

export const SITE_NAME = "HealthCare Appointments";

export const SITE_DESCRIPTION =
  "Book appointments with verified doctors in Rawalpindi and Islamabad - premium care, transparent fees, zero waiting.";

export const SITE_KEYWORDS = [
  "doctor appointment",
  "book doctor online",
  "Rawalpindi doctors",
  "Islamabad doctors",
  "online doctor booking Pakistan",
  "healthcare appointments",
  "verified doctors",
];

// Absolute base URL for canonical links and Open Graph, when the
// deployed site URL is known. Undefined locally / until configured.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")
  : undefined;

function absoluteUrl(path) {
  if (!SITE_URL) return undefined;
  return SITE_URL + (path.startsWith("/") ? path : "/" + path);
}

// Metadata for one page. `title` is the short page title — the root
// layout applies the "%s | HealthCare Appointments" template. Pass
// `noindex: true` for pages that must never appear in search results
// (auth pages, private areas).
export function pageMetadata({ title, description, path, noindex = false }) {
  const metadata = {
    title,
    description: description || SITE_DESCRIPTION,
  };

  if (path) {
    metadata.openGraph = {
      title,
      description: description || SITE_DESCRIPTION,
      type: "website",
      ...(SITE_URL ? { url: absoluteUrl(path) } : {}),
    };
    metadata.twitter = {
      card: "summary",
      title,
      description: description || SITE_DESCRIPTION,
    };
    if (SITE_URL) {
      metadata.alternates = { canonical: absoluteUrl(path) };
    }
  }

  if (noindex) {
    metadata.robots = { index: false, follow: false };
  }

  return metadata;
}

// Structured data for the home page: the clinic as a MedicalBusiness.
export function organizationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "MedicalBusiness",
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    areaServed: ["Rawalpindi", "Islamabad"],
    medicalSpecialty: [
      "General Consultation",
      "Cardiology",
      "Dermatology",
      "Pediatrics",
      "Dental Care",
      "Eye Care",
    ],
  };
  if (SITE_URL) data.url = SITE_URL;
  return data;
}

// Structured data for a doctor detail page.
export function physicianJsonLd(doctor) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Physician",
    name: doctor.name,
    description: doctor.about || doctor.bio || SITE_DESCRIPTION,
    medicalSpecialty: doctor.specialty,
    ...(doctor.hospital ? { address: { "@type": "PostalAddress", addressLocality: doctor.city || "Rawalpindi" } } : {}),
    ...(doctor.rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: doctor.rating,
            reviewCount: doctor.reviews || 0,
          },
        }
      : {}),
  };
  if (SITE_URL) data.url = absoluteUrl("/doctors/" + doctor.id);
  return data;
}
