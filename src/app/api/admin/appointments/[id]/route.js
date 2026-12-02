import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { sendAppointmentEmail } from "@/lib/email";
import { serializeAppointment } from "@/lib/appointments-api";
import { adminAppointmentStatusSchema, validateBody } from "@/lib/validation";
import {
  ApiError,
  handleApiError,
  parseJsonBody,
  validationError,
} from "@/lib/api-errors";

// PATCH /api/admin/appointments/[id] — move a booking along its
// lifecycle. Admin only. Body: { status } — CONFIRMED, COMPLETED or
// CANCELLED.
//
//   PENDING   → CONFIRMED (the clinic accepts the booking) or
//               CANCELLED
//   CONFIRMED → COMPLETED (the visit happened) or CANCELLED
//   COMPLETED / CANCELLED → closed, 409 — a finished booking is
//   history and cannot be reopened.
//
// The patient is emailed about the change (Day 19 templates, extended
// with "confirmed" and "completed" on Day 24); a failed send never
// fails the status change.
//
// Responses (all errors are { error, details? } — see api-errors.js):
//   200  status changed — { message, appointment }
//   400  missing or invalid status — { error, details }
//   401  not logged in — { error }
//   403  not an admin — { error }
//   404  no appointment with that id — { error }
//   409  the appointment is already closed — { error }
//   503  the database cannot be reached — { error }

const ALLOWED_FROM = {
  CONFIRMED: ["PENDING"],
  COMPLETED: ["CONFIRMED"],
  CANCELLED: ["PENDING", "CONFIRMED"],
};

const EMAIL_TYPE = {
  CONFIRMED: "confirmed",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

const includeDoctor = {
  doctor: { include: { user: { select: { name: true } } } },
  patient: { select: { name: true, email: true } },
};

export async function PATCH(request, { params }) {
  try {
    await requireAdmin(
      "You must be signed in as an admin to manage appointments."
    );
    const body = await parseJsonBody(request);
    const { value, errors } = validateBody(adminAppointmentStatusSchema, body);
    if (errors) throw validationError(errors);

    const appointment = await prisma.appointment.findUnique({
      where: { id: params.id },
      include: includeDoctor,
    });
    if (!appointment) {
      throw new ApiError(404, "Appointment not found.");
    }
    if (!ALLOWED_FROM[value.status].includes(appointment.status)) {
      throw new ApiError(
        409,
        appointment.status === "CANCELLED"
          ? "This appointment is already cancelled."
          : appointment.status === "COMPLETED"
            ? "This visit is already complete."
            : `A ${appointment.status.toLowerCase()} appointment cannot be marked ${value.status.toLowerCase()}.`
      );
    }

    const updated = await prisma.appointment.update({
      where: { id: appointment.id },
      data: { status: value.status },
      include: includeDoctor,
    });

    // Day 19: tell the patient. A failed send never fails the change.
    await sendAppointmentEmail(EMAIL_TYPE[value.status], updated);

    const message =
      value.status === "CONFIRMED"
        ? "Appointment confirmed."
        : value.status === "COMPLETED"
          ? "Visit marked complete."
          : "Appointment cancelled.";

    return NextResponse.json({
      message,
      appointment: serializeAppointment(updated),
    });
  } catch (error) {
    return handleApiError(
      error,
      "The appointment could not be updated right now. Please try again later.",
      503
    );
  }
}
