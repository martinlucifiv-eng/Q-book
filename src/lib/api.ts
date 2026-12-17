import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { friendlyError } from "@/lib/errors";
import { to12h } from "@/lib/datetime";

export type BookingRow = Database["public"]["Tables"]["bookings"]["Row"];
export type BookingStatus = Database["public"]["Enums"]["booking_status"];

/** Throws a plain Error carrying a human message so callers/UI never see backend text. */
export class AppError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

function fail(err: unknown, fallback?: string): never {
  const f = friendlyError(err, fallback);
  throw new AppError(f.code, f.message);
}

export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof AppError) return err.message;
  return friendlyError(err, fallback).message;
}

export interface Booking {
  id: string;
  reference: string;
  providerKey: string;
  providerApplicationId: string | null;
  providerName: string;
  serviceId: string;
  serviceName: string;
  price: number;
  durationMin: number;
  date: string; // yyyy-mm-dd
  time: string; // "09:00 AM"
  time24: string; // "09:00:00"
  status: BookingStatus;
  customerName: string;
  customerPhone: string | null;
  notes: string | null;
  createdAt: string;
}

export function toBooking(r: BookingRow): Booking {
  return {
    id: r.id,
    reference: r.reference,
    providerKey: r.provider_key,
    providerApplicationId: r.provider_application_id,
    providerName: r.provider_name,
    serviceId: r.service_id,
    serviceName: r.service_name,
    price: Number(r.price),
    durationMin: r.duration_min,
    date: r.booking_date,
    time: to12h(r.slot_time),
    time24: r.slot_time,
    status: r.status,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    notes: r.notes,
    createdAt: r.created_at,
  };
}

/* ───────────── customer bookings ───────────── */

export async function fetchMyBookings(userId: string): Promise<Booking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("customer_id", userId)
    .order("booking_date", { ascending: false })
    .order("slot_time", { ascending: false })
    .limit(200);
  if (error) fail(error, "We couldn't load your bookings. Please try again.");
  return (data ?? []).map(toBooking);
}

export interface BookedSlot {
  time24: string;
  durationMin: number;
}

export async function fetchBookedSlots(providerKey: string, dateISO: string): Promise<BookedSlot[]> {
  const { data, error } = await supabase.rpc("get_booked_slots", {
    p_provider_key: providerKey,
    p_date: dateISO,
  });
  if (error) fail(error, "We couldn't check availability. Please try again.");
  return (data ?? []).map((r) => ({ time24: r.slot_time, durationMin: r.duration_min }));
}

export interface CreateBookingInput {
  providerKey: string;
  providerName: string;
  serviceId: string;
  serviceName: string;
  price: number;
  durationMin: number;
  live: boolean;
  date: string;
  time24: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
  idempotencyKey: string;
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const { data, error } = await supabase.rpc("create_booking", {
    p_provider_key: input.providerKey,
    p_service_id: input.serviceId,
    p_date: input.date,
    p_time: input.time24,
    p_customer_name: input.customerName,
    p_customer_phone: input.customerPhone,
    p_notes: input.notes ?? "",
    p_idempotency_key: input.idempotencyKey,
    // For live listings the server ignores these and reads the real values from the database.
    p_demo_provider_name: input.providerName,
    p_demo_service_name: input.serviceName,
    p_demo_price: input.price,
    p_demo_duration: input.durationMin,
  });
  if (error) fail(error, "We couldn't complete your booking. Please try again.");
  if (!data) throw new AppError("unknown", "We couldn't complete your booking. Please try again.");
  return toBooking(data);
}

export async function cancelBooking(id: string): Promise<Booking> {
  const { data, error } = await supabase.rpc("cancel_booking", { p_booking_id: id });
  if (error) fail(error, "We couldn't cancel this booking. Please try again.");
  return toBooking(data);
}

export async function rescheduleBooking(id: string, dateISO: string, time24: string): Promise<Booking> {
  const { data, error } = await supabase.rpc("reschedule_booking", {
    p_booking_id: id,
    p_date: dateISO,
    p_time: time24,
  });
  if (error) fail(error, "We couldn't reschedule this booking. Please try again.");
  return toBooking(data);
}

export async function setBookingStatus(id: string, status: BookingStatus): Promise<Booking> {
  const { data, error } = await supabase.rpc("set_booking_status", { p_booking_id: id, p_status: status });
  if (error) fail(error, "We couldn't update this booking. Please try again.");
  return toBooking(data);
}

/* ───────────── reviews ───────────── */

export interface ReviewRow {
  id: string;
  booking_id: string;
  provider_key: string;
  author_name: string;
  rating: number;
  punctuality: number | null;
  quality: number | null;
  value: number | null;
  body: string | null;
  created_at: string;
}

// customer_id is not readable by clients, so always list columns (never select "*").
const REVIEW_COLUMNS = "id,booking_id,provider_key,author_name,rating,punctuality,quality,value,body,created_at";

export async function fetchProviderReviews(providerKey: string): Promise<ReviewRow[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .eq("provider_key", providerKey)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) fail(error, "We couldn't load reviews. Please try again.");
  return (data ?? []) as ReviewRow[];
}

export async function fetchReviewedBookingIds(bookingIds: string[]): Promise<string[]> {
  if (bookingIds.length === 0) return [];
  const { data, error } = await supabase.from("reviews").select("booking_id").in("booking_id", bookingIds);
  if (error) fail(error);
  return (data ?? []).map((r) => r.booking_id);
}

export interface ReviewInput {
  bookingId: string;
  rating: number;
  punctuality: number;
  quality: number;
  value: number;
  body: string;
}

export async function submitReview(input: ReviewInput): Promise<void> {
  const { error } = await supabase.rpc("submit_review", {
    p_booking_id: input.bookingId,
    p_rating: input.rating,
    p_punctuality: input.punctuality,
    p_quality: input.quality,
    p_value: input.value,
    p_body: input.body,
  });
  if (error) fail(error, "We couldn't submit your review. Please try again.");
}

/* ───────────── favourites ───────────── */

export async function fetchFavorites(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from("favorites").select("provider_key").eq("user_id", userId);
  if (error) fail(error);
  return (data ?? []).map((r) => r.provider_key);
}

export async function addFavorite(userId: string, providerKey: string): Promise<void> {
  const { error } = await supabase.from("favorites").insert({ user_id: userId, provider_key: providerKey });
  // 23505 = already saved; treat as success so double clicks are harmless.
  if (error && error.code !== "23505") fail(error, "We couldn't save this provider. Please try again.");
}

export async function removeFavorite(userId: string, providerKey: string): Promise<void> {
  const { error } = await supabase
    .from("favorites")
    .delete()
    .eq("user_id", userId)
    .eq("provider_key", providerKey);
  if (error) fail(error, "We couldn't update your saved providers. Please try again.");
}

/* ───────────── provider (business owner) ───────────── */

// A type alias (not an interface) so it is assignable to the Supabase `Json` column type.
export type ServiceInput = {
  name: string;
  price: number;
  duration: number;
};

export interface MyListing {
  id: string;
  businessName: string;
  ownerName: string | null;
  phone: string | null;
  category: string;
  about: string | null;
  city: string;
  area: string | null;
  services: ServiceInput[];
  openDays: string[];
  openTime: string | null;
  closeTime: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

function parseServices(raw: unknown): ServiceInput[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) => s as { name?: unknown; price?: unknown; duration?: unknown })
    .filter((s) => typeof s?.name === "string")
    .map((s) => ({
      name: String(s.name),
      price: Number(s.price) || 0,
      duration: Number(s.duration) || 45,
    }));
}

export async function fetchMyListing(userId: string): Promise<MyListing | null> {
  const { data, error } = await supabase
    .from("provider_applications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail(error, "We couldn't load your business. Please try again.");
  if (!data) return null;
  return {
    id: data.id,
    businessName: data.business_name,
    ownerName: data.owner_name,
    phone: data.phone,
    category: data.category,
    about: data.about,
    city: data.city,
    area: data.area,
    services: parseServices(data.services),
    openDays: data.open_days ?? [],
    openTime: data.open_time,
    closeTime: data.close_time,
    status: (["pending", "approved", "rejected"].includes(data.status) ? data.status : "pending") as MyListing["status"],
    createdAt: data.created_at,
  };
}

export interface ListingUpdate {
  owner_name?: string | null;
  phone?: string | null;
  about?: string | null;
  area?: string | null;
  services?: ServiceInput[];
  open_days?: string[];
  open_time?: string | null;
  close_time?: string | null;
}

export async function updateMyListing(id: string, patch: ListingUpdate): Promise<void> {
  const { error } = await supabase.from("provider_applications").update(patch).eq("id", id);
  if (error) fail(error, "We couldn't save your changes. Please try again.");
}

export async function fetchListingBookings(applicationId: string): Promise<Booking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("provider_application_id", applicationId)
    .order("booking_date", { ascending: false })
    .order("slot_time", { ascending: true })
    .limit(500);
  if (error) fail(error, "We couldn't load your bookings. Please try again.");
  return (data ?? []).map(toBooking);
}

/* ───────────── admin ───────────── */

export interface AdminStats {
  approved_providers: number;
  pending_providers: number;
  bookings_total: number;
  bookings_today: number;
  bookings_upcoming: number;
  gmv_completed: number;
  customers: number;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const { data, error } = await supabase.rpc("admin_stats");
  if (error) fail(error, "We couldn't load platform statistics.");
  return data as unknown as AdminStats;
}

export interface AdminApplication {
  id: string;
  businessName: string;
  ownerName: string | null;
  phone: string | null;
  category: string;
  city: string;
  area: string | null;
  about: string | null;
  services: ServiceInput[];
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export async function fetchAdminApplications(): Promise<AdminApplication[]> {
  const { data, error } = await supabase
    .from("provider_applications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) fail(error, "We couldn't load applications.");
  return (data ?? []).map((d) => ({
    id: d.id,
    businessName: d.business_name,
    ownerName: d.owner_name,
    phone: d.phone,
    category: d.category,
    city: d.city,
    area: d.area,
    about: d.about,
    services: parseServices(d.services),
    status: (["pending", "approved", "rejected"].includes(d.status) ? d.status : "pending") as AdminApplication["status"],
    createdAt: d.created_at,
  }));
}

export async function fetchAdminBookings(): Promise<Booking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) fail(error, "We couldn't load bookings.");
  return (data ?? []).map(toBooking);
}

export async function reviewApplication(id: string, decision: "approve" | "reject"): Promise<void> {
  const { error } =
    decision === "approve"
      ? await supabase.rpc("approve_provider_application", { p_app_id: id })
      : await supabase.rpc("reject_provider_application", { p_app_id: id });
  if (error) fail(error, "We couldn't update this application. Please try again.");
}

export async function fetchCategorySettings(): Promise<Record<string, boolean>> {
  const { data, error } = await supabase.from("category_settings").select("category_id,visible");
  if (error) fail(error);
  return Object.fromEntries((data ?? []).map((r) => [r.category_id, r.visible]));
}

export async function saveCategoryVisibility(categoryId: string, visible: boolean): Promise<void> {
  const { error } = await supabase
    .from("category_settings")
    .upsert({ category_id: categoryId, visible, updated_at: new Date().toISOString() });
  if (error) fail(error, "We couldn't update this category. Please try again.");
}
