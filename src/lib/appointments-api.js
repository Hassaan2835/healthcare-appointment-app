// Day 16: shared helpers for POST /api/appointments.
//
// The Appointment model stores a single `date` DateTime and has no
// separate time-slot column, so the time slot the booking form collects
// ("10:00 AM") is folded into that datetime here. The slot label is
// derived back from the stored datetime when an appointment is
// serialized, so the model stays untouched and the slot still shows
// up in API responses and on the dashboard.
//
// Slots are Pakistan time (Asia/Karachi, UTC+5 year-round, no DST):
// the clinics are in Rawalpindi/Islamabad, so "09:00 AM" means 09:00
// PKT no matter which timezone the server runs in. The stored Date is
// the real instant (09:00 PKT = 04:00 UTC); labels are derived back
// in PKT. Before this fix the slot was folded in as server-local time,
// which on Vercel (UTC) stored 09:00 UTC — five hours late.

const SLOT_PATTERN = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;

export function parseSlot(slot) {
  if (typeof slot !== "string") return null;
  const match = SLOT_PATTERN.exec(slot.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();
  if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null;
  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return { hours, minutes };
}

export function slotLabelFromDate(date) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const pkt = new Date(d.getTime() + PKT_OFFSET_MS);
  let hours = pkt.getUTCHours();
  const minutes = String(pkt.getUTCMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
}

// Combine a "YYYY-MM-DD" date with an optional "HH:MM AM/PM" slot into
// one Date. The date and slot are Pakistan time; the returned Date is
// the matching instant. Without a slot the appointment starts at
// 09:00 PKT. Returns null when the date or the slot is not valid.
export function combineDateAndSlot(dateStr, slot) {
  if (typeof dateStr !== "string" || !DATE_PATTERN.test(dateStr)) return null;
  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = slot ? parseSlot(slot) : { hours: 9, minutes: 0 };
  if (!parsed) return null;
  const wall = new Date(
    Date.UTC(year, month - 1, day, parsed.hours, parsed.minutes, 0, 0)
  );
  if (
    wall.getUTCFullYear() !== year ||
    wall.getUTCMonth() !== month - 1 ||
    wall.getUTCDate() !== day
  ) {
    return null;
  }
  return new Date(wall.getTime() - PKT_OFFSET_MS);
}

// Only the patient who booked an appointment — or an admin — may
// cancel or reschedule it. Doctors cannot change a patient's booking
// from here; that stays with the patient and the admin desk.
export function canManageAppointment(session, appointment) {
  if (!session?.user?.id || !appointment) return false;
  return (
    appointment.patientId === session.user.id ||
    session.user.role === "ADMIN"
  );
}

export function serializeAppointment(appointment) {
  return {
    id: appointment.id,
    doctorId: appointment.doctorId,
    doctorName: appointment.doctor?.user?.name || null,
    specialty: appointment.doctor?.specialization || null,
    date: appointment.date.toISOString(),
    slot: slotLabelFromDate(appointment.date),
    status: appointment.status,
    reason: appointment.reason,
    notes: appointment.notes,
    createdAt: appointment.createdAt.toISOString(),
  };
}
