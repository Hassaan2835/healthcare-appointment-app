import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { adminUsersQuerySchema, validateBody } from "@/lib/validation";
import { handleApiError } from "@/lib/api-errors";

// GET /api/admin/users — list users for the admin panel.
// Admin only. Search by name or email (?q=), filter by role
// (?role=PATIENT|DOCTOR|ADMIN|all), paginated (?page, ?limit —
// default 10, max 50). Passwords are never returned.
//
// Responses (all errors are { error, details? } — see api-errors.js):
//   200  a page of users — { users, total, page, limit, pages }
//   401  not logged in — { error }
//   403  not an admin — { error }
//   503  the database cannot be reached — { error }
export async function GET(request) {
  try {
    await requireAdmin("You must be signed in as an admin to manage users.");

    const query = Object.fromEntries(request.nextUrl.searchParams);
    const { value } = validateBody(adminUsersQuerySchema, query);
    const { q, role, page, limit } = value;

    const where = {
      ...(role !== "all" ? { role } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          phone: true,
          createdAt: true,
          _count: { select: { appointments: true } },
          doctorProfile: { select: { id: true, specialization: true } },
        },
      }),
    ]);

    return NextResponse.json({
      users: users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        createdAt: user.createdAt,
        appointments: user._count.appointments,
        isDoctor: Boolean(user.doctorProfile),
        specialization: user.doctorProfile?.specialization || null,
      })),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    return handleApiError(
      error,
      "Users could not be loaded right now. Please try again later.",
      503
    );
  }
}
