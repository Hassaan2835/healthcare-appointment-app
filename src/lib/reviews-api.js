// Day 23: shared helpers for Reviews & Ratings.
//
// Ratings are never stored on the Doctor row — the average and the
// count are computed from Review rows on every read, so the numbers
// on the listing, detail page and API can never drift out of sync
// with the reviews themselves. With one review per patient per doctor
// the average is a plain mean, rounded to one decimal for display.

import prisma from "./prisma";

// One public shape for a review. Only the patient's first name is
// shown — a review never exposes the reviewer's email or id.
export function serializeReview(review) {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    patientName: review.patient?.name
      ? review.patient.name.split(" ")[0]
      : "Patient",
    doctorId: review.doctorId,
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString(),
  };
}

// { average, count } for one doctor, or { average: null, count: 0 }
// when nobody has reviewed them yet. The average is rounded to one
// decimal so "4.666…" displays as 4.7.
export async function getDoctorRatingSummary(doctorId) {
  const result = await prisma.review.aggregate({
    where: { doctorId },
    _avg: { rating: true },
    _count: { rating: true },
  });
  return {
    average:
      result._avg.rating === null
        ? null
        : Math.round(result._avg.rating * 10) / 10,
    count: result._count.rating,
  };
}

// Same summary for many doctors at once, as a Map keyed by doctor id
// (missing ids map to { average: null, count: 0 }). The doctors list
// uses this so one query covers the whole page instead of one per card.
export async function getDoctorsRatingSummaries(doctorIds) {
  const summaries = new Map(
    doctorIds.map((id) => [id, { average: null, count: 0 }])
  );
  if (doctorIds.length === 0) return summaries;
  const groups = await prisma.review.groupBy({
    by: ["doctorId"],
    where: { doctorId: { in: doctorIds } },
    _avg: { rating: true },
    _count: { rating: true },
  });
  for (const group of groups) {
    summaries.set(group.doctorId, {
      average:
        group._avg.rating === null
          ? null
          : Math.round(group._avg.rating * 10) / 10,
      count: group._count.rating,
    });
  }
  return summaries;
}

// May this patient review this doctor? Only after a COMPLETED visit
// with them — booking alone is not enough, and a cancelled visit
// never unlocks a review.
export async function hasCompletedVisit(patientId, doctorId) {
  const visit = await prisma.appointment.findFirst({
    where: {
      patientId,
      doctorId,
      status: "COMPLETED",
    },
    select: { id: true },
  });
  return Boolean(visit);
}
