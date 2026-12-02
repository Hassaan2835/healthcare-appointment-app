// Day 24: shared admin guard for the /api/admin/* routes.
//
// Every admin route starts with requireAdmin(): the caller must be
// signed in (401) and hold the ADMIN role (403). The session role
// comes from the JWT set at sign-in (see src/lib/auth-options.js),
// so no extra database read is needed for the check itself.

import { ApiError, requireSession } from "./api-errors";

export async function requireAdmin(
  message = "You must be signed in as an admin to do that."
) {
  const session = await requireSession(message);
  if (session.user.role !== "ADMIN") {
    throw new ApiError(403, "Only admins can do that.");
  }
  return session;
}

// An admin may never remove the last admin account — demoting or
// deleting it would lock everyone out of /admin. Callers pass the
// user being changed; the check counts the other admins.
export async function assertNotLastAdmin(prisma, userId) {
  const otherAdmins = await prisma.user.count({
    where: { role: "ADMIN", id: { not: userId } },
  });
  if (otherAdmins === 0) {
    throw new ApiError(
      409,
      "This is the last admin account — promote another admin first."
    );
  }
}
