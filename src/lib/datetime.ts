/** Local-calendar helpers. `toISOString()` is UTC and returns *yesterday* in India before 05:30. */

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export function dayName(d: Date): (typeof DAY_NAMES)[number] {
  return DAY_NAMES[d.getDay()]!;
}

/** "09:30:00" | "09:30" -> "09:30 AM" */
export function to12h(time: string): string {
  const [hStr, mStr] = time.split(":");
  const h = Number(hStr);
  const m = Number(mStr ?? 0);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "09:30 AM" -> "09:30:00" */
export function to24h(label: string): string {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label.trim());
  if (!match) return label;
  let h = Number(match[1]);
  const mins = match[2]!;
  const pm = match[3]!.toUpperCase() === "PM";
  if (pm && h < 12) h += 12;
  if (!pm && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${mins}:00`;
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(":");
  return Number(h) * 60 + Number(m ?? 0);
}

export function fromMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
}

/**
 * Candidate start times for a day: from opening to closing in `step`-minute steps, keeping only
 * those where the service still ends before closing.
 */
export function slotGrid(openTime: string, closeTime: string, durationMin: number, step = 45): string[] {
  const open = minutesOf(openTime);
  const close = minutesOf(closeTime);
  const out: string[] = [];
  for (let t = open; t + durationMin <= close; t += step) out.push(fromMinutes(t));
  return out;
}

/** True if the slot start is at least 30 minutes from now (mirrors the database rule). */
export function isSlotInFuture(dateISO: string, time24: string, now = new Date()): boolean {
  const [y, mo, d] = dateISO.split("-").map(Number);
  const [h, mi] = time24.split(":").map(Number);
  const slot = new Date(y ?? 1970, (mo ?? 1) - 1, d ?? 1, h ?? 0, mi ?? 0);
  return slot.getTime() > now.getTime() + 30 * 60 * 1000;
}

export function formatDateLong(dateISO: string): string {
  const d = new Date(dateISO + "T00:00:00");
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
