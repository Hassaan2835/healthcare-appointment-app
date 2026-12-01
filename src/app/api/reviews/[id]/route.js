import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ApiError, handleApiError, requireSession } from "@/lib/api-errors";

// DELETE /api/reviews/[id] — remove your own review.
// Auth required. Only the patient who wrote the review — or an admin
// — may delete it. Deleting frees the patient to review that doctor
// again after a future visit.
//
// Responses (all errors are { error, details? } — see api-errors.js):
//   200  review deleted — { message }
//   401  not logged in — { error }
//   403  the review belongs to someone else — { error }
//   404  no review with that id — { error }
//   503  the database cannot be reached — { error }
export async function DELETE(request, { params }) {
  const id = params.id;
  try {
    const session = await requireSession(
      "You must be logged in to delete a review."
    );

    const review = await prisma.review.findUnique({
      where: { id },
      select: { id: true, patientId: true },
    });
    if (!review) {
      throw new ApiError(404, "Review not found.");
    }
    if (
      review.patientId !== session.user.id &&
      session.user.role !== "ADMIN"
    ) {
      throw new ApiError(
        403,
        "You can only delete your own reviews."
      );
    }

    await prisma.review.delete({ where: { id } });

    return NextResponse.json({ message: "Your review has been deleted." });
  } catch (error) {
    return handleApiError(
      error,
      "Your review could not be deleted right now. Please try again later.",
      503
    );
  }
}
