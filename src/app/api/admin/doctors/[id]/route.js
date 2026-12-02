import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { adminDoctorUpdateSchema, validateBody } from "@/lib/validation";
import {
  ApiError,
  handleApiError,
  parseJsonBody,
  validationError,
} from "@/lib/api-errors";

// PATCH /api/admin/doctors/[id] — update a doctor's listing details.
// Admin only. Body: any of { specialization, fee, experience,
// available } — only the fields sent are updated, so the admin
// dashboard's availability toggle can send { available: false }
// on its own.
//
// Responses (all errors are { error, details? } — see api-errors.js):
//   200  doctor updated — { message, doctor }
//   400  missing or invalid fields — { error, details }
//   401  not logged in — { error }
//   403  not an admin — { error }
//   404  no doctor with that id — { error }
//   503  the database cannot be reached — { error }
export async function PATCH(request, { params }) {
  try {
    await requireAdmin(
      "You must be signed in as an admin to manage doctors."
    );
    const body = await parseJsonBody(request);
    const { value, errors } = validateBody(adminDoctorUpdateSchema, body);
    if (errors) throw validationError(errors);

    const doctor = await prisma.doctor.findUnique({
      where: { id: params.id },
      include: { user: { select: { name: true } } },
    });
    if (!doctor) {
      throw new ApiError(404, "Doctor not found.");
    }

    const updated = await prisma.doctor.update({
      where: { id: doctor.id },
      data: value,
      include: { user: { select: { name: true } } },
    });

    return NextResponse.json({
      message: `${updated.user.name}'s details have been updated.`,
      doctor: {
        id: updated.id,
        name: updated.user.name,
        specialization: updated.specialization,
        fee: updated.fee,
        experience: updated.experience,
        available: updated.available,
      },
    });
  } catch (error) {
    return handleApiError(
      error,
      "The doctor could not be updated right now. Please try again later.",
      503
    );
  }
}
