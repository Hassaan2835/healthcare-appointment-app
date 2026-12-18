// Day 26: unit tests for the Day 18 Zod validators — the foundation
// the booking, register, profile, reviews and admin routes rely on.
// Dates use 2099 so "must be in the future" never goes stale.
import { describe, expect, it } from "vitest";
import {
  adminAppointmentStatusSchema,
  adminDoctorUpdateSchema,
  adminUserRoleSchema,
  adminUsersQuerySchema,
  bookingSchema,
  doctorQuerySchema,
  profileSchema,
  registerSchema,
  rescheduleSchema,
  reviewQuerySchema,
  reviewSchema,
  validateBody,
} from "./validation";

const FUTURE_DATE = "2099-06-15";

describe("bookingSchema", () => {
  it("accepts a valid booking and computes dateTime from date + slot", () => {
    const { value, errors } = validateBody(bookingSchema, {
      doctorId: "doc-1",
      date: FUTURE_DATE,
      slot: "10:00 AM",
      reason: "Fever",
    });
    expect(errors).toBeUndefined();
    expect(value.doctorId).toBe("doc-1");
    expect(value.reason).toBe("Fever");
    expect(value.notes).toBe("");
    expect(value.dateTime).toBeInstanceOf(Date);
    expect(value.dateTime.toISOString()).toBe("2099-06-15T05:00:00.000Z");
  });

  it("defaults to a 09:00 start when no slot is given", () => {
    const { value } = validateBody(bookingSchema, {
      doctorId: "doc-1",
      date: FUTURE_DATE,
    });
    expect(value.dateTime.toISOString()).toBe("2099-06-15T04:00:00.000Z");
  });

  it("rejects a missing doctor", () => {
    const { errors } = validateBody(bookingSchema, { date: FUTURE_DATE });
    expect(errors).toContainEqual({
      field: "doctorId",
      message: "Please select a doctor.",
    });
  });

  it("rejects a malformed date", () => {
    const { errors } = validateBody(bookingSchema, {
      doctorId: "doc-1",
      date: "15-06-2099",
    });
    expect(errors).toContainEqual({
      field: "date",
      message: "Please choose a valid appointment date.",
    });
  });

  it("rejects a past date", () => {
    const { errors } = validateBody(bookingSchema, {
      doctorId: "doc-1",
      date: "2000-01-01",
    });
    expect(errors).toContainEqual({
      field: "date",
      message: "Please choose a future date and time.",
    });
  });

  it("rejects an unparseable slot", () => {
    const { errors } = validateBody(bookingSchema, {
      doctorId: "doc-1",
      date: FUTURE_DATE,
      slot: "25:00 PM",
    });
    expect(errors).toContainEqual({
      field: "slot",
      message: "Please pick a valid time slot.",
    });
  });

  it("rejects a reason longer than 500 characters", () => {
    const { errors } = validateBody(bookingSchema, {
      doctorId: "doc-1",
      date: FUTURE_DATE,
      reason: "x".repeat(501),
    });
    expect(errors).toContainEqual({
      field: "reason",
      message: "Reason for visit is too long (max 500 characters).",
    });
  });
});

describe("rescheduleSchema", () => {
  it("accepts a valid reschedule and reports which fields were sent", () => {
    const { value, errors } = validateBody(rescheduleSchema, {
      date: FUTURE_DATE,
      slot: "02:30 PM",
      reason: "Running late",
    });
    expect(errors).toBeUndefined();
    expect(value.dateTime.toISOString()).toBe("2099-06-15T09:30:00.000Z");
    expect(value.hasReason).toBe(true);
    expect(value.hasNotes).toBe(false);
  });

  it("rejects a past date like booking does", () => {
    const { errors } = validateBody(rescheduleSchema, { date: "2000-01-01" });
    expect(errors).toContainEqual({
      field: "date",
      message: "Please choose a future date and time.",
    });
  });
});

describe("registerSchema", () => {
  it("accepts a valid registration and lowercases the email", () => {
    const { value, errors } = validateBody(registerSchema, {
      name: "Ayesha Khan",
      email: "AYESHA@Example.com",
      password: "secret123",
    });
    expect(errors).toBeUndefined();
    expect(value.email).toBe("ayesha@example.com");
    expect(value.phone).toBe("");
  });

  it("rejects a short name, a bad email and a short password together", () => {
    const { errors } = validateBody(registerSchema, {
      name: "A",
      email: "not-an-email",
      password: "12345",
    });
    expect(errors).toHaveLength(3);
    expect(errors.map((e) => e.field)).toEqual(["name", "email", "password"]);
  });
});

describe("profileSchema", () => {
  it("accepts a valid name and phone", () => {
    const { value, errors } = validateBody(profileSchema, {
      name: "Bilal Ahmed",
      phone: "03001234567",
    });
    expect(errors).toBeUndefined();
    expect(value.name).toBe("Bilal Ahmed");
  });

  it("rejects a phone number shorter than 7 characters", () => {
    const { errors } = validateBody(profileSchema, {
      name: "Bilal Ahmed",
      phone: "123",
    });
    expect(errors).toContainEqual({
      field: "phone",
      message: "Please enter a valid phone number.",
    });
  });

  it("strips email and role — they can never change through this route", () => {
    const { value } = validateBody(profileSchema, {
      name: "Bilal Ahmed",
      email: "other@example.com",
      role: "ADMIN",
    });
    expect(value.email).toBeUndefined();
    expect(value.role).toBeUndefined();
  });
});

describe("doctorQuerySchema", () => {
  it("defaults to an unfiltered, newest-first first page", () => {
    const { value } = validateBody(doctorQuerySchema, {});
    expect(value).toEqual({
      q: "",
      specialty: "",
      available: null,
      minFee: null,
      maxFee: null,
      minExperience: null,
      sort: "newest",
      page: 1,
      limit: 20,
    });
  });

  it("parses the typed filters and clamps the limit to 50", () => {
    const { value } = validateBody(doctorQuerySchema, {
      q: "cardio",
      available: "TRUE",
      minFee: "1000",
      maxFee: "5000",
      minExperience: "5",
      sort: "FEE-ASC",
      page: "3",
      limit: "100",
    });
    expect(value.available).toBe(true);
    expect(value.minFee).toBe(1000);
    expect(value.maxFee).toBe(5000);
    expect(value.minExperience).toBe(5);
    expect(value.sort).toBe("fee-asc");
    expect(value.page).toBe(3);
    expect(value.limit).toBe(50);
  });

  it("falls back to safe defaults for garbage values instead of erroring", () => {
    const { value, errors } = validateBody(doctorQuerySchema, {
      available: "maybe",
      minFee: "abc",
      sort: "bogus",
      page: "-2",
      limit: "abc",
    });
    expect(errors).toBeUndefined();
    expect(value.available).toBeNull();
    expect(value.minFee).toBeNull();
    expect(value.sort).toBe("newest");
    expect(value.page).toBe(1);
    expect(value.limit).toBe(20);
  });
});

describe("reviewSchema", () => {
  it("accepts a 1–5 rating with an optional comment", () => {
    const { value, errors } = validateBody(reviewSchema, {
      rating: 5,
      comment: "Great doctor.",
    });
    expect(errors).toBeUndefined();
    expect(value.rating).toBe(5);
  });

  it("rejects ratings outside 1–5 and fractional stars", () => {
    expect(validateBody(reviewSchema, { rating: 0 }).errors).toContainEqual({
      field: "rating",
      message: "Please choose a star rating between 1 and 5.",
    });
    expect(validateBody(reviewSchema, { rating: 6 }).errors).toContainEqual({
      field: "rating",
      message: "Please choose a star rating between 1 and 5.",
    });
    expect(validateBody(reviewSchema, { rating: 4.5 }).errors).toContainEqual({
      field: "rating",
      message: "Please choose a whole number of stars.",
    });
  });

  it("rejects a comment longer than 1000 characters", () => {
    const { errors } = validateBody(reviewSchema, {
      rating: 4,
      comment: "x".repeat(1001),
    });
    expect(errors).toContainEqual({
      field: "comment",
      message: "Your review is too long (max 1000 characters).",
    });
  });
});

describe("reviewQuerySchema", () => {
  it("defaults to page 1 with 10 per page and clamps the limit", () => {
    expect(validateBody(reviewQuerySchema, {}).value).toEqual({
      page: 1,
      limit: 10,
    });
    expect(validateBody(reviewQuerySchema, { limit: "99" }).value.limit).toBe(
      50
    );
  });
});

describe("admin schemas", () => {
  it("adminUsersQuerySchema normalises the role and falls back to 'all'", () => {
    const { value } = validateBody(adminUsersQuerySchema, {
      role: "doctor",
      page: "2",
    });
    expect(value.role).toBe("DOCTOR");
    expect(value.page).toBe(2);
    expect(validateBody(adminUsersQuerySchema, { role: "bogus" }).value.role).toBe(
      "all"
    );
  });

  it("adminUserRoleSchema only accepts a real role", () => {
    expect(
      validateBody(adminUserRoleSchema, { role: "DOCTOR" }).errors
    ).toBeUndefined();
    expect(validateBody(adminUserRoleSchema, { role: "SUPERADMIN" }).errors).toHaveLength(
      1
    );
  });

  it("adminAppointmentStatusSchema rejects PENDING — admins move bookings forward", () => {
    expect(
      validateBody(adminAppointmentStatusSchema, { status: "CONFIRMED" }).errors
    ).toBeUndefined();
    expect(
      validateBody(adminAppointmentStatusSchema, { status: "PENDING" }).errors
    ).toHaveLength(1);
  });

  it("adminDoctorUpdateSchema accepts a lone availability toggle", () => {
    const { value, errors } = validateBody(adminDoctorUpdateSchema, {
      available: false,
    });
    expect(errors).toBeUndefined();
    expect(value.available).toBe(false);
  });

  it("adminDoctorUpdateSchema requires at least one field and sane numbers", () => {
    expect(validateBody(adminDoctorUpdateSchema, {}).errors).toContainEqual({
      field: "body",
      message: "Nothing to update — send at least one field.",
    });
    expect(
      validateBody(adminDoctorUpdateSchema, { fee: -1 }).errors
    ).toContainEqual({
      field: "fee",
      message: "Consultation fee cannot be negative.",
    });
  });
});

describe("validateBody", () => {
  it("returns { errors } with field + message pairs on failure", () => {
    const { value, errors } = validateBody(registerSchema, {
      name: "A",
      email: "bad",
      password: "x",
    });
    expect(value).toBeUndefined();
    expect(errors[0]).toEqual({
      field: "name",
      message: "Please enter your full name.",
    });
  });

  it("treats a missing body as an empty object", () => {
    const { errors } = validateBody(registerSchema, null);
    expect(errors.length).toBeGreaterThan(0);
  });
});
