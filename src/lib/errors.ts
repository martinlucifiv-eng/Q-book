/**
 * Turns anything thrown by Supabase / fetch into a short, human message.
 * Raw backend text (PGRST116, "JWT expired", stack traces) must never reach the UI.
 */

export interface FriendlyError {
  /** Stable machine code, useful for branching in the UI. */
  code: string;
  message: string;
}

const DB_MESSAGES: Record<string, string> = {
  not_signed_in: "Please sign in to continue.",
  not_allowed: "You don't have permission to do that.",
  not_found: "We couldn't find that record. It may have been removed.",
  slot_taken: "Sorry, that time was just booked by someone else. Please pick another slot.",
  invalid_date: "That date or time isn't available any more. Please choose another.",
  invalid_input: "Some details look incorrect. Please check them and try again.",
  invalid_transition: "This booking can't be changed any further.",
  too_late: "It's too late to change this booking.",
  too_many_bookings: "You have too many active bookings. Please cancel one before booking again.",
  provider_unavailable: "This business isn't accepting bookings right now.",
  provider_closed: "The business is closed at that time. Please pick a time within opening hours.",
  own_listing: "You can't book your own business.",
  already_reviewed: "You've already reviewed this booking.",
};

function textOf(err: unknown): { message: string; code: string; status?: number } {
  if (typeof err === "string") return { message: err, code: "" };
  if (err && typeof err === "object") {
    const e = err as { message?: unknown; code?: unknown; status?: unknown; name?: unknown };
    return {
      message: typeof e.message === "string" ? e.message : "",
      code: typeof e.code === "string" ? e.code : "",
      ...(typeof e.status === "number" ? { status: e.status } : {}),
    };
  }
  return { message: "", code: "" };
}

export function isNetworkError(err: unknown): boolean {
  const { message } = textOf(err);
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|timeout/i.test(message);
}

export function isSessionExpired(err: unknown): boolean {
  const { message, code, status } = textOf(err);
  return (
    status === 401 ||
    code === "PGRST301" ||
    /jwt expired|invalid jwt|refresh token|session (expired|missing)|not authenticated/i.test(message)
  );
}

/** Generic data / RPC errors (bookings, listings, dashboards …). */
export function friendlyError(err: unknown, fallback = "Something went wrong. Please try again."): FriendlyError {
  const { message, code } = textOf(err);
  if (isNetworkError(err)) {
    return { code: "network", message: "We can't reach Q right now. Check your internet connection and try again." };
  }
  if (isSessionExpired(err)) {
    return { code: "session_expired", message: "Your session expired. Please sign in again." };
  }
  const key = message.trim();
  if (DB_MESSAGES[key]) return { code: key, message: DB_MESSAGES[key] };
  // Postgres raises "<our code>" inside longer text in some drivers.
  for (const k of Object.keys(DB_MESSAGES)) {
    if (message.includes(k)) return { code: k, message: DB_MESSAGES[k]! };
  }
  if (code === "23505") return { code: "duplicate", message: "That already exists." };
  if (code === "42501") return { code: "not_allowed", message: DB_MESSAGES["not_allowed"]! };
  if (code === "23514" || code === "22P02" || code === "23502") {
    return { code: "invalid_input", message: DB_MESSAGES["invalid_input"]! };
  }
  return { code: "unknown", message: fallback };
}

/** Auth-specific errors (sign in, sign up, reset, resend). */
export function friendlyAuthError(err: unknown): FriendlyError {
  const { message, code } = textOf(err);
  const m = message.toLowerCase();
  if (isNetworkError(err)) {
    return { code: "network", message: "We can't reach Q right now. Check your internet connection and try again." };
  }
  if (code === "invalid_credentials" || m.includes("invalid login credentials")) {
    return {
      code: "invalid_credentials",
      message: "That email and password don't match. Check them or reset your password.",
    };
  }
  if (code === "email_not_confirmed" || m.includes("email not confirmed")) {
    return { code: "email_not_confirmed", message: "Your email isn't verified yet. Check your inbox for the link." };
  }
  if (code === "user_already_exists" || code === "email_exists" || m.includes("already registered")) {
    return { code: "user_exists", message: "An account with this email already exists. Try signing in instead." };
  }
  if (code === "weak_password" || m.includes("password should be") || m.includes("weak password")) {
    return { code: "weak_password", message: "Choose a stronger password with at least 8 characters, letters and numbers." };
  }
  if (code === "same_password" || m.includes("different from the old password")) {
    return { code: "same_password", message: "Your new password must be different from the old one." };
  }
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || /rate limit|too many|after \d+ seconds/i.test(message)) {
    const secs = message.match(/after (\d+) seconds/i)?.[1];
    return {
      code: "rate_limit",
      message: secs
        ? `Too many attempts. Please wait ${secs} seconds and try again.`
        : "Too many attempts. Please wait a minute and try again.",
    };
  }
  if (code === "validation_failed" || m.includes("unable to validate email") || m.includes("invalid format")) {
    return { code: "invalid_email", message: "That email address doesn't look right." };
  }
  if (code === "signup_disabled") {
    return { code: "signup_disabled", message: "Sign-ups are paused right now. Please try again later." };
  }
  if (code === "session_not_found" || code === "bad_jwt" || isSessionExpired(err)) {
    return { code: "session_expired", message: "Your session expired. Please sign in again." };
  }
  if (code === "otp_expired" || m.includes("expired") || m.includes("invalid or has expired")) {
    return { code: "link_expired", message: "That link has expired. Request a new one and try again." };
  }
  return { code: "unknown", message: "Something went wrong. Please try again." };
}
