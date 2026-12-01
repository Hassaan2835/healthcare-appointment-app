import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth-options";
import {
  getDoctorRatingSummary,
  hasCompletedVisit,
  serializeReview,
} from "@/lib/reviews-api";
import { doctors as sampleDoctors } from "@/data/doctors";
import { reviewQuerySchema, reviewSchema, validateBody } from "@/lib/validation";
import {
  ApiError,
  handleApiError,
  parseJsonBody,
  requireSession,
  validationError,
} from "@/lib/api-errors";

// GET /api/doctors/[id]/reviews — public list of a doctor's reviews.
// Query params: page (>= 1, default 1), limit (1-50, default 10).
//
// Response: { average, count, reviews, total, page, limit, pages,
//             canReview, myReview, source }
//   average / count — the doctor's mean rating and review count.
//   canReview — true when the signed-in patient has a COMPLETED visit
//     with this doctor (they may then post, or edit their review).
//   myReview — the signed-in patient's own review, if any, so the
//     form can prefill it for editing; null otherwise.
//   source — "database" for a real doctor, "sample" for one of the
//     built-in sample doctors: those carry their fixed rating/count
//     from src/data/doctors.js and no written reviews, and they cannot
//     be reviewed (there is no database record to attach one to).
export async function GET(request, { params }) {
  const id = params.id;
  const { value: query } = validateBody(
    reviewQuerySchema,
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  const { page, limit } = query;

  try {
    const session = await getServerSession(authOptions);

    const record = await prisma.doctor.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!record) {
      const sample = sampleDoctors.find((doctor) => String(doctor.id) === id);
      if (!sample) {
        throw new ApiError(404, "Doctor not found.");
      }
      return NextResponse.json({
        average: sample.rating,
        count: sample.reviews,
        reviews: [],
        total: 0,
        page,
        limit,
        pages: 1,
        canReview: false,
        myReview: null,
        source: "sample",
      });
    }

    const [summary, total, reviews, myReview] = await Promise.all([
      getDoctorRatingSummary(id),
      prisma.review.count({ where: { doctorId: id } }),
      prisma.review.findMany({
        where: { doctorId: id },
        include: { patient: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      session?.user?.id
        ? prisma.review.findUnique({
            where: {
              patientId_doctorId: {
                patientId: session.user.id,
                doctorId: id,
              },
            },
          })
        : null,
    ]);

    const canReview = session?.user?.id
      ? await hasCompletedVisit(session.user.id, id)
      : false;

    return NextResponse.json({
      average: summary.average,
      count: summary.count,
      reviews: reviews.map(serializeReview),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
      canReview,
      myReview: myReview ? serializeReview(myReview) : null,
      source: "database",
    });
  } catch (error) {
    return handleApiError(
      error,
      "Reviews are unavailable right now. Please try again later.",
      503
    );
  }
}

// POST /api/doctors/[id]/reviews — leave (or update) a review.
// Auth required. Body: { rating (1-5), comment? } — validated by
// reviewSchema (Zod, Day 18). One review per patient per doctor: a
// second POST updates the existing review instead of adding another.
//
// A review needs a COMPLETED appointment with the doctor — booking
// alone does not unlock it, so only real patients rate a visit.
//
// Responses (all errors are { error, details? } — see api-errors.js):
//   201  review created — { message, review }
//   200  review updated — { message, review }
//   400  missing or invalid fields — { error, details }
//   401  not logged in — { error }
//   403  no completed visit with this doctor — { error }
//   404  doctorId is not a doctor in the system — { error }
//   503  the database cannot be reached — { error }
export async function POST(request, { params }) {
  const id = params.id;
  try {
    const session = await requireSession(
      "You must be logged in to leave a review."
    );
    const body = await parseJsonBody(request);
    const { value, errors } = validateBody(reviewSchema, body);
    if (errors) throw validationError(errors);

    const doctor = await prisma.doctor.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!doctor) {
      throw new ApiError(
        404,
        "Doctor not found. Reviews are only available for doctors listed in the system."
      );
    }

    const visited = await hasCompletedVisit(session.user.id, id);
    if (!visited) {
      throw new ApiError(
        403,
        "You can review a doctor after a completed visit with them."
      );
    }

    const existing = await prisma.review.findUnique({
      where: {
        patientId_doctorId: { patientId: session.user.id, doctorId: id },
      },
    });

    const data = {
      rating: value.rating,
      comment: value.comment || null,
    };

    const review = existing
      ? await prisma.review.update({
          where: { id: existing.id },
          data,
          include: { patient: { select: { name: true } } },
        })
      : await prisma.review.create({
          data: {
            ...data,
            patientId: session.user.id,
            doctorId: id,
          },
          include: { patient: { select: { name: true } } },
        });

    return NextResponse.json(
      {
        message: existing
          ? "Your review has been updated."
          : "Thank you — your review has been posted.",
        review: serializeReview(review),
      },
      { status: existing ? 200 : 201 }
    );
  } catch (error) {
    return handleApiError(
      error,
      "Your review could not be saved right now. Please try again later.",
      503
    );
  }
}
