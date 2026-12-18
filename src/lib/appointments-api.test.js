// Day 26: unit tests for the Day 16 booking helpers — slot parsing,
// date folding, who may manage a booking, and API serialisation.
import { describe, expect, it } from "vitest";
import {
  canManageAppointment,
  combineDateAndSlot,
  parseSlot,
  serializeAppointment,
  slotLabelFromDate,
} from "./appointments-api";

describe("parseSlot", () => {
  it("parses morning and afternoon slots", () => {
    expect(parseSlot("10:00 AM")).toEqual({ hours: 10, minutes: 0 });
    expect(parseSlot("02:30 PM")).toEqual({ hours: 14, minutes: 30 });
    expect(parseSlot("9:05 pm")).toEqual({ hours: 21, minutes: 5 });
  });

  it("handles the 12-hour edge cases", () => {
    expect(parseSlot("12:00 AM")).toEqual({ hours: 0, minutes: 0 });
    expect(parseSlot("12:30 PM")).toEqual({ hours: 12, minutes: 30 });
  });

  it("returns null for anything that is not a real slot", () => {
    expect(parseSlot("25:00 PM")).toBeNull();
    expect(parseSlot("13:00 PM")).toBeNull();
    expect(parseSlot("10:60 AM")).toBeNull();
    expect(parseSlot("10:00")).toBeNull();
    expect(parseSlot("tomorrow")).toBeNull();
    expect(parseSlot(null)).toBeNull();
    expect(parseSlot(1000)).toBeNull();
  });
});

describe("combineDateAndSlot", () => {
  it("folds a date and slot into one Date, reading the slot as Pakistan time", () => {
    const date = combineDateAndSlot("2099-06-15", "10:00 AM");
    expect(date).toBeInstanceOf(Date);
    // 10:00 PKT (UTC+5) is 05:00 UTC, whatever timezone tests run in.
    expect(date.toISOString()).toBe("2099-06-15T05:00:00.000Z");
  });

  it("defaults to 09:00 PKT when no slot is given", () => {
    const date = combineDateAndSlot("2099-06-15", null);
    expect(date.toISOString()).toBe("2099-06-15T04:00:00.000Z");
  });

  it("returns null for impossible dates and bad slots", () => {
    expect(combineDateAndSlot("2099-02-30", "10:00 AM")).toBeNull();
    expect(combineDateAndSlot("15-06-2099", "10:00 AM")).toBeNull();
    expect(combineDateAndSlot("2099-06-15", "25:00 PM")).toBeNull();
    expect(combineDateAndSlot(null, "10:00 AM")).toBeNull();
  });
});

describe("slotLabelFromDate", () => {
  it("derives the slot label back from a stored datetime, in Pakistan time", () => {
    // Stored instants are UTC; labels are PKT (UTC+5).
    expect(slotLabelFromDate(new Date(Date.UTC(2099, 5, 15, 9, 30)))).toBe("02:30 PM");
    expect(slotLabelFromDate(new Date(Date.UTC(2099, 5, 15, 4, 0)))).toBe("09:00 AM");
    expect(slotLabelFromDate(new Date(Date.UTC(2099, 5, 14, 19, 15)))).toBe("12:15 AM");
    // Round trip: a combined slot labels back as itself.
    expect(slotLabelFromDate(combineDateAndSlot("2099-06-15", "09:00 AM"))).toBe("09:00 AM");
  });

  it("returns an empty string for an invalid date", () => {
    expect(slotLabelFromDate("not a date")).toBe("");
  });
});

describe("canManageAppointment", () => {
  const appointment = { patientId: "patient-1" };

  it("lets the booking patient manage their own appointment", () => {
    expect(
      canManageAppointment({ user: { id: "patient-1", role: "PATIENT" } }, appointment)
    ).toBe(true);
  });

  it("lets an admin manage anyone's appointment", () => {
    expect(
      canManageAppointment({ user: { id: "admin-1", role: "ADMIN" } }, appointment)
    ).toBe(true);
  });

  it("blocks other patients and doctors", () => {
    expect(
      canManageAppointment({ user: { id: "patient-2", role: "PATIENT" } }, appointment)
    ).toBe(false);
    expect(
      canManageAppointment({ user: { id: "doctor-1", role: "DOCTOR" } }, appointment)
    ).toBe(false);
  });

  it("blocks anonymous sessions and missing appointments", () => {
    expect(canManageAppointment(null, appointment)).toBe(false);
    expect(canManageAppointment({ user: {} }, appointment)).toBe(false);
    expect(
      canManageAppointment({ user: { id: "patient-1" } }, null)
    ).toBe(false);
  });
});

describe("serializeAppointment", () => {
  it("flattens the doctor and derives the slot label", () => {
    const out = serializeAppointment({
      id: "appt-1",
      doctorId: "doc-1",
      doctor: { user: { name: "Dr. Ayesha Khan" }, specialization: "Cardiology" },
      date: new Date(2099, 5, 15, 14, 30),
      status: "CONFIRMED",
      reason: "Checkup",
      notes: "",
      createdAt: new Date(2099, 5, 1, 10, 0),
    });
    expect(out).toEqual({
      id: "appt-1",
      doctorId: "doc-1",
      doctorName: "Dr. Ayesha Khan",
      specialty: "Cardiology",
      date: new Date(2099, 5, 15, 14, 30).toISOString(),
      slot: "02:30 PM",
      status: "CONFIRMED",
      reason: "Checkup",
      notes: "",
      createdAt: new Date(2099, 5, 1, 10, 0).toISOString(),
    });
  });

  it("tolerates a missing doctor relation", () => {
    const out = serializeAppointment({
      id: "appt-2",
      doctorId: "doc-9",
      doctor: null,
      date: new Date(2099, 5, 15, 9, 0),
      status: "PENDING",
      reason: "",
      notes: "",
      createdAt: new Date(2099, 5, 1, 10, 0),
    });
    expect(out.doctorName).toBeNull();
    expect(out.specialty).toBeNull();
    expect(out.slot).toBe("09:00 AM");
  });
});
