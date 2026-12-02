import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { assertNotLastAdmin, requireAdmin } from "@/lib/admin";
import { adminUserRoleSchema, validateBody } from "@/lib/validation";
import {
  ApiError,
  handleApiError,
  parseJsonBody,
  validationError,
} from "@/lib/api-errors";

// PATCH / DELETE /api/admin/users/[id] — manage one user. Admin only.
//
// PATCH — change a user's role. Body: { role } — PATIENT, DOCTOR or
//   ADMIN. An admin cannot change their own role, and the last admin
//   cannot be demoted (promote another admin first). Changing a user
//   to DOCTOR does not create a doctor profile — that still needs
//   the doctor's own details — it only changes what they may do.
//   200  role changed — { message, user }
//   400  missing or invalid role — { error, details }
//   401  not logged in — { error }
//   403  not an admin, or changing your own role — { error }
//   404  no user with that id — { error }
//   409  the last admin cannot be demoted — { error }
//   503  the database cannot be reached — { error }
//
// DELETE — remove a user. Their appointments, reviews and doctor
//   profile (if any) go with them through the Prisma cascades, so no
//   orphaned records are left behind. An admin cannot delete
//   themselves, and the last admin cannot be deleted.
//   200  user deleted — { message }
//   401 / 403 / 404 / 409 / 503 as above.
export async function PATCH(request, { params }) {
  try {
    const session = await requireAdmin(
      "You must be signed in as an admin to manage users."
    );
    const body = await parseJsonBody(request);
    const { value, errors } = validateBody(adminUserRoleSchema, body);
    if (errors) throw validationError(errors);

    const user = await prisma.user.findUnique({
      where: { id: params.id },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) {
      throw new ApiError(404, "User not found.");
    }
    if (user.id === session.user.id) {
      throw new ApiError(403, "You cannot change your own role.");
    }
    if (user.role === "ADMIN" && value.role !== "ADMIN") {
      await assertNotLastAdmin(prisma, user.id);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { role: value.role },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({
      message: `${updated.name}'s role is now ${updated.role}.`,
      user: updated,
    });
  } catch (error) {
    return handleApiError(
      error,
      "The role could not be changed right now. Please try again later.",
      503
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await requireAdmin(
      "You must be signed in as an admin to manage users."
    );

    const user = await prisma.user.findUnique({
      where: { id: params.id },
      select: { id: true, name: true, role: true },
    });
    if (!user) {
      throw new ApiError(404, "User not found.");
    }
    if (user.id === session.user.id) {
      throw new ApiError(403, "You cannot delete your own account.");
    }
    if (user.role === "ADMIN") {
      await assertNotLastAdmin(prisma, user.id);
    }

    await prisma.user.delete({ where: { id: user.id } });

    return NextResponse.json({
      message: `${user.name}'s account has been deleted.`,
    });
  } catch (error) {
    return handleApiError(
      error,
      "The user could not be deleted right now. Please try again later.",
      503
    );
  }
}
