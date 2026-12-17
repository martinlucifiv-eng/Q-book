import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  BadgeCheck,
  CalendarCheck,
  Clock,
  ExternalLink,
  IndianRupee,
  Loader2,
  Phone,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AccessGate } from "@/components/access-gate";
import { Stars } from "@/components/stars";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { categories, formatINR, providerGradient } from "@/data/mock";
import { useApp } from "@/lib/app-store";
import {
  cancelBooking,
  errorMessage,
  fetchListingBookings,
  fetchMyListing,
  fetchProviderReviews,
  setBookingStatus,
  updateMyListing,
  type Booking,
  type MyListing,
  type ServiceInput,
} from "@/lib/api";
import { formatDateLong } from "@/lib/datetime";
import { formatPhoneForStorage, isValidPhone } from "@/lib/validation";

export const Route = createFileRoute("/provider-dashboard")({
  head: () => ({
    meta: [
      { title: "Provider dashboard — Q for business" },
      {
        name: "description",
        content: "Track bookings and revenue, manage your appointment schedule, services, availability and reviews on Q.",
      },
      { property: "og:title", content: "Provider dashboard — Q" },
      { property: "og:description", content: "Your business on Q: schedule, services, reviews and analytics." },
    ],
  }),
  component: () => (
    <AccessGate need="provider">
      <ProviderDashboard />
    </AccessGate>
  ),
});

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function ProviderDashboard() {
  const { user } = useApp();
  const listingQuery = useQuery({
    queryKey: ["me", "listing", user!.id],
    queryFn: () => fetchMyListing(user!.id),
  });

  if (listingQuery.isLoading) return <DashboardSkeleton />;
  if (listingQuery.isError) {
    return (
      <Centered>
        <AlertCircle className="size-6 text-destructive" />
        <p className="text-sm">{errorMessage(listingQuery.error, "We couldn't load your business. Please try again.")}</p>
        <Button variant="outline" size="sm" onClick={() => void listingQuery.refetch()}>
          <RefreshCw className="size-3.5" /> Try again
        </Button>
      </Centered>
    );
  }
  const listing = listingQuery.data;
  if (!listing) {
    return (
      <Centered>
        <h1 className="text-2xl font-extrabold">Set up your business</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Tell us about your business, add services and set your hours. Once verified, customers can book you.
        </p>
        <Button asChild>
          <Link to="/list-your-business">List your business</Link>
        </Button>
      </Centered>
    );
  }
  return <Dashboard listing={listing} />;
}

function Dashboard({ listing }: { listing: MyListing }) {
  const queryClient = useQueryClient();
  const live = listing.status === "approved";

  const bookingsQuery = useQuery({
    queryKey: ["me", "provider-bookings", listing.id],
    queryFn: () => fetchListingBookings(listing.id),
    enabled: live,
  });
  const reviewsQuery = useQuery({
    queryKey: ["reviews", listing.id],
    queryFn: () => fetchProviderReviews(listing.id),
    enabled: live,
  });
  const bookings = bookingsQuery.data ?? [];
  const reviews = reviewsQuery.data ?? [];

  const stats = React.useMemo(() => computeStats(bookings, reviews.map((r) => r.rating)), [bookings, reviews]);

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["me", "provider-bookings", listing.id] });
    void queryClient.invalidateQueries({ queryKey: ["slots"] });
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "confirmed" | "completed" }) => setBookingStatus(id, status),
    onSuccess: (_b, v) => {
      toast.success(v.status === "confirmed" ? "Appointment confirmed" : "Marked as completed");
      refreshAll();
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      refreshAll();
    },
  });
  const [cancelTarget, setCancelTarget] = React.useState<Booking | null>(null);
  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelBooking(id),
    onSuccess: () => {
      toast.success("Booking cancelled. The customer will see the update.");
      setCancelTarget(null);
      refreshAll();
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setCancelTarget(null);
    },
  });

  const hue = categories.findIndex((c) => c.id === listing.category) * 40 + 12;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span
            className="grid size-14 shrink-0 place-items-center rounded-2xl text-2xl font-extrabold text-white"
            style={{ background: providerGradient(hue) }}
            aria-hidden="true"
          >
            {listing.businessName.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
              <span className="truncate">{listing.businessName}</span>
              {live && <BadgeCheck className="size-6 shrink-0 text-primary" aria-label="Verified" />}
            </h1>
            <p className="truncate text-sm text-muted-foreground">
              {listing.area ? `${listing.area}, ` : ""}
              {listing.city}
              {reviews.length > 0 && (
                <>
                  {" · "}
                  <Stars value={stats.rating} /> {stats.rating.toFixed(1)}
                </>
              )}
            </p>
          </div>
        </div>
        {live && (
          <Button variant="outline" asChild>
            <Link to="/provider/$providerId" params={{ providerId: listing.id }}>
              <ExternalLink className="size-4" /> View public page
            </Link>
          </Button>
        )}
      </div>

      {listing.status === "pending" && (
        <Notice tone="info" title="Your listing is under review">
          We verify every business before it goes live, usually within 48 hours. You can finish setting up services and hours
          meanwhile. Customers can&apos;t book you until you&apos;re approved.
        </Notice>
      )}
      {listing.status === "rejected" && (
        <Notice tone="error" title="Your listing wasn't approved">
          Your listing isn&apos;t visible to customers. Review your details below, then contact Q support to be reconsidered.
        </Notice>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <Stat icon={CalendarCheck} label="Bookings this month" value={String(stats.monthBookings)} loading={bookingsQuery.isLoading} />
        <Stat icon={IndianRupee} label="Revenue this month" value={formatINR(stats.monthRevenue)} loading={bookingsQuery.isLoading} />
        <Stat icon={Clock} label="Upcoming" value={String(stats.upcoming)} loading={bookingsQuery.isLoading} />
        <Stat icon={Star} label="Average rating" value={reviews.length ? stats.rating.toFixed(1) : "—"} loading={reviewsQuery.isLoading} />
      </div>

      <Tabs defaultValue={live ? "overview" : "business"} className="mt-8">
        <TabsList className="h-auto w-full flex-wrap justify-start sm:w-auto">
          {live && <TabsTrigger value="overview">Overview</TabsTrigger>}
          {live && <TabsTrigger value="schedule">Bookings</TabsTrigger>}
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="availability">Availability</TabsTrigger>
          <TabsTrigger value="business">Business</TabsTrigger>
          {live && <TabsTrigger value="reviews">Reviews ({reviews.length})</TabsTrigger>}
        </TabsList>

        {live && (
          <TabsContent value="overview" className="mt-5 grid gap-6 lg:grid-cols-5">
            <div className="surface-card p-5 sm:p-6 lg:col-span-3">
              <h2 className="font-bold">Revenue, last 6 months</h2>
              <p className="text-xs text-muted-foreground">Completed bookings only</p>
              {stats.series.every((s) => s.revenue === 0) ? (
                <EmptyChart text="Revenue shows up here once you complete your first booking." />
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis tickLine={false} axisLine={false} fontSize={12} width={48} tickFormatter={(v: number) => `₹${v >= 1000 ? Math.round(v / 1000) + "k" : v}`} />
                      <Tooltip formatter={(v) => [formatINR(Number(v)), "Revenue"]} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                      <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2.5} fill="url(#revFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
            <div className="surface-card p-5 sm:p-6 lg:col-span-2">
              <h2 className="font-bold">Service mix</h2>
              <p className="text-xs text-muted-foreground">Share of non-cancelled bookings</p>
              {stats.mix.length === 0 ? (
                <EmptyChart text="No bookings yet." />
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={stats.mix} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                        {stats.mix.map((_, i) => (
                          <Cell key={i} fill={`oklch(0.68 0.14 ${(12 + i * 38) % 360})`} stroke="var(--background)" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                      <Tooltip formatter={(v) => [`${v}`, "Bookings"]} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </TabsContent>
        )}

        {live && (
          <TabsContent value="schedule" className="mt-5">
            {bookingsQuery.isError ? (
              <Centered>
                <p className="text-sm">{errorMessage(bookingsQuery.error, "We couldn't load your bookings.")}</p>
                <Button variant="outline" size="sm" onClick={() => void bookingsQuery.refetch()}>
                  <RefreshCw className="size-3.5" /> Try again
                </Button>
              </Centered>
            ) : bookingsQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            ) : bookings.length === 0 ? (
              <div className="surface-card p-10 text-center text-sm text-muted-foreground">
                No bookings yet. Share your public page to get your first one.
              </div>
            ) : (
              <div className="surface-card divide-y divide-border">
                {bookings.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-5">
                    <div className="w-32 shrink-0 text-sm">
                      <p className="font-semibold">{formatDateLong(b.date)}</p>
                      <p className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="size-3.5 text-primary" /> {b.time}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1 basis-44">
                      <p className="truncate font-semibold">{b.serviceName}</p>
                      <p className="truncate text-sm text-muted-foreground">{b.customerName}</p>
                      {b.customerPhone && b.status !== "cancelled" && (
                        <a href={`tel:${b.customerPhone.replace(/\s/g, "")}`} className="mt-0.5 inline-flex items-center gap-1 text-xs text-primary hover:underline">
                          <Phone className="size-3" /> {b.customerPhone}
                        </a>
                      )}
                      {b.notes && <p className="mt-1 text-xs italic text-muted-foreground">“{b.notes}”</p>}
                    </div>
                    <span className="font-bold">{formatINR(b.price)}</span>
                    <StatusBadge status={b.status} />
                    <div className="flex gap-2">
                      {b.status === "pending" && (
                        <Button size="sm" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ id: b.id, status: "confirmed" })}>
                          Accept
                        </Button>
                      )}
                      {b.status === "confirmed" && (
                        <Button size="sm" variant="outline" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ id: b.id, status: "completed" })}>
                          Mark completed
                        </Button>
                      )}
                      {(b.status === "pending" || b.status === "confirmed") && (
                        <Button size="sm" variant="ghost" onClick={() => setCancelTarget(b)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        )}

        <TabsContent value="services" className="mt-5">
          <ServicesEditor listing={listing} />
        </TabsContent>
        <TabsContent value="availability" className="mt-5">
          <AvailabilityEditor listing={listing} />
        </TabsContent>
        <TabsContent value="business" className="mt-5">
          <BusinessEditor listing={listing} />
        </TabsContent>

        {live && (
          <TabsContent value="reviews" className="mt-5 space-y-4">
            {reviewsQuery.isLoading && <Skeleton className="h-24" />}
            {!reviewsQuery.isLoading && reviews.length === 0 && (
              <div className="surface-card p-10 text-center text-sm text-muted-foreground">
                Reviews appear here after customers complete a booking with you.
              </div>
            )}
            {reviews.map((r) => (
              <div key={r.id} className="surface-card p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">{r.author_name}</p>
                    <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </div>
                  <Stars value={r.rating} />
                </div>
                {r.body && <p className="mt-3 text-sm text-muted-foreground">{r.body}</p>}
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                  {r.punctuality && <span>Punctuality {r.punctuality}/5</span>}
                  {r.quality && <span>Quality {r.quality}/5</span>}
                  {r.value && <span>Value {r.value}/5</span>}
                </div>
              </div>
            ))}
          </TabsContent>
        )}
      </Tabs>

      <AlertDialog open={!!cancelTarget} onOpenChange={(v) => !v && !cancelMutation.isPending && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelTarget?.customerName}&apos;s {cancelTarget?.serviceName} on{" "}
              {cancelTarget ? `${formatDateLong(cancelTarget.date)} at ${cancelTarget.time}` : ""} will be cancelled and the slot freed up.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelMutation.isPending}>Keep booking</AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (cancelTarget && !cancelMutation.isPending) cancelMutation.mutate(cancelTarget.id);
              }}
            >
              {cancelMutation.isPending && <Loader2 className="animate-spin" />} Yes, cancel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ───────────────────────── editors ───────────────────────── */

function useSaveListing(listing: MyListing, okMessage: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Parameters<typeof updateMyListing>[1]) => updateMyListing(listing.id, patch),
    onSuccess: () => {
      toast.success(okMessage);
      void queryClient.invalidateQueries({ queryKey: ["me", "listing"] });
      void queryClient.invalidateQueries({ queryKey: ["providers"] });
      void queryClient.invalidateQueries({ queryKey: ["provider", listing.id] });
    },
    onError: (err) => toast.error(errorMessage(err, "We couldn't save your changes. Please try again.")),
  });
}

interface DraftService {
  name: string;
  price: string;
  duration: string;
}

function ServicesEditor({ listing }: { listing: MyListing }) {
  const [rows, setRows] = React.useState<DraftService[]>(() =>
    listing.services.map((s) => ({ name: s.name, price: String(s.price), duration: String(s.duration) })),
  );
  const [errors, setErrors] = React.useState<Record<number, string>>({});
  const save = useSaveListing(listing, "Services saved");

  const update = (i: number, patch: Partial<DraftService>) =>
    setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const onSave = () => {
    const errs: Record<number, string> = {};
    const out: ServiceInput[] = [];
    rows.forEach((r, i) => {
      const price = Number(r.price);
      const duration = Number(r.duration);
      if (r.name.trim().length < 2 || r.name.trim().length > 80) errs[i] = "Service name must be 2 to 80 characters.";
      else if (!Number.isFinite(price) || price < 0 || price > 100000) errs[i] = "Price must be between ₹0 and ₹1,00,000.";
      else if (!Number.isInteger(duration) || duration < 5 || duration > 480) errs[i] = "Duration must be 5 to 480 minutes.";
      else out.push({ name: r.name.trim(), price, duration });
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (out.length === 0) {
      toast.error("Add at least one service so customers can book you.");
      return;
    }
    save.mutate({ services: out });
  };

  return (
    <div className="space-y-3">
      {rows.length === 0 && (
        <div className="surface-card p-8 text-center text-sm text-muted-foreground">No services yet. Add your first one.</div>
      )}
      {rows.map((r, i) => (
        <div key={i} className="surface-card p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_130px_130px_auto] sm:items-end">
            <Field label="Service name" id={`svc-name-${i}`}>
              <Input id={`svc-name-${i}`} value={r.name} maxLength={80} onChange={(e) => update(i, { name: e.target.value })} placeholder="Haircut & Styling" />
            </Field>
            <Field label="Price (₹)" id={`svc-price-${i}`}>
              <Input id={`svc-price-${i}`} type="number" inputMode="numeric" min={0} value={r.price} onChange={(e) => update(i, { price: e.target.value })} />
            </Field>
            <Field label="Minutes" id={`svc-dur-${i}`}>
              <Input id={`svc-dur-${i}`} type="number" inputMode="numeric" min={5} max={480} value={r.duration} onChange={(e) => update(i, { duration: e.target.value })} />
            </Field>
            <Button variant="ghost" size="icon" aria-label={`Remove ${r.name || "service"}`} onClick={() => setRows((a) => a.filter((_, j) => j !== i))}>
              <Trash2 className="size-4" />
            </Button>
          </div>
          {errors[i] && (
            <p role="alert" className="mt-2 text-xs text-destructive">
              {errors[i]}
            </p>
          )}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setRows((a) => [...a, { name: "", price: "", duration: "45" }])} disabled={rows.length >= 50}>
          <Plus className="size-4" /> Add service
        </Button>
        <Button onClick={onSave} disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />} Save services
        </Button>
      </div>
    </div>
  );
}

function AvailabilityEditor({ listing }: { listing: MyListing }) {
  const [days, setDays] = React.useState<string[]>(listing.openDays);
  const [open, setOpen] = React.useState(listing.openTime?.slice(0, 5) ?? "10:00");
  const [close, setClose] = React.useState(listing.closeTime?.slice(0, 5) ?? "20:00");
  const [error, setError] = React.useState<string | null>(null);
  const save = useSaveListing(listing, "Availability saved");

  const onSave = () => {
    if (days.length === 0) {
      setError("Choose at least one day you accept bookings.");
      return;
    }
    if (!open || !close || open >= close) {
      setError("Closing time must be after opening time.");
      return;
    }
    setError(null);
    save.mutate({ open_days: days, open_time: open, close_time: close });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="surface-card p-5 sm:p-6">
        <h2 className="font-bold">Opening hours</h2>
        <p className="text-xs text-muted-foreground">Customers can only book inside these hours.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Field label="Opens at" id="open-time">
            <Input id="open-time" type="time" value={open} onChange={(e) => setOpen(e.target.value)} />
          </Field>
          <Field label="Closes at" id="close-time">
            <Input id="close-time" type="time" value={close} onChange={(e) => setClose(e.target.value)} />
          </Field>
        </div>
      </div>
      <div className="surface-card p-5 sm:p-6">
        <h2 className="font-bold">Accepting bookings</h2>
        <p className="text-xs text-muted-foreground">Turn off days you need off.</p>
        <div className="mt-4 space-y-2.5">
          {WEEK.map((d) => (
            <div key={d} className="flex items-center justify-between">
              <span className="text-sm font-medium">{d}</span>
              <Switch
                checked={days.includes(d)}
                onCheckedChange={(v) => setDays((cur) => (v ? [...cur, d] : cur.filter((x) => x !== d)))}
                aria-label={`Accept bookings on ${d}`}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="lg:col-span-2">
        {error && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button onClick={onSave} disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />} Save availability
        </Button>
      </div>
    </div>
  );
}

function BusinessEditor({ listing }: { listing: MyListing }) {
  const [owner, setOwner] = React.useState(listing.ownerName ?? "");
  const [phone, setPhone] = React.useState(listing.phone ?? "");
  const [area, setArea] = React.useState(listing.area ?? "");
  const [about, setAbout] = React.useState(listing.about ?? "");
  const [errors, setErrors] = React.useState<{ phone?: string }>({});
  const save = useSaveListing(listing, "Business details saved");

  const onSave = () => {
    if (phone.trim() && !isValidPhone(phone)) {
      setErrors({ phone: "Enter a valid 10-digit mobile number" });
      return;
    }
    setErrors({});
    save.mutate({
      owner_name: owner.trim() || null,
      phone: phone.trim() ? formatPhoneForStorage(phone) : null,
      area: area.trim() || null,
      about: about.trim() || null,
    });
  };

  return (
    <div className="surface-card max-w-2xl space-y-4 p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business name" id="biz-name">
          <Input id="biz-name" value={listing.businessName} disabled />
        </Field>
        <Field label="City" id="biz-city">
          <Input id="biz-city" value={listing.city} disabled />
        </Field>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">Name, city and category are locked after verification. Contact support to change them.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Owner name" id="biz-owner">
          <Input id="biz-owner" value={owner} maxLength={100} onChange={(e) => setOwner(e.target.value)} />
        </Field>
        <Field label="Business phone" id="biz-phone">
          <Input id="biz-phone" type="tel" inputMode="tel" value={phone} aria-invalid={errors.phone ? true : undefined} onChange={(e) => setPhone(e.target.value)} />
          {errors.phone && <p role="alert" className="text-xs text-destructive">{errors.phone}</p>}
        </Field>
      </div>
      <Field label="Area / sector" id="biz-area">
        <Input id="biz-area" value={area} maxLength={120} onChange={(e) => setArea(e.target.value)} />
      </Field>
      <Field label="About your business" id="biz-about">
        <Textarea id="biz-about" rows={5} maxLength={2000} value={about} onChange={(e) => setAbout(e.target.value)} />
      </Field>
      <Button onClick={onSave} disabled={save.isPending}>
        {save.isPending && <Loader2 className="animate-spin" />} Save changes
      </Button>
    </div>
  );
}

/* ───────────────────────── helpers ───────────────────────── */

function computeStats(bookings: Booking[], ratings: number[]) {
  const now = new Date();
  const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
  const thisMonth = monthKey(now);
  const inMonth = bookings.filter((b) => b.status !== "cancelled" && monthKey(new Date(b.date + "T00:00:00")) === thisMonth);
  const monthRevenue = inMonth.filter((b) => b.status === "completed").reduce((s, b) => s + b.price, 0);
  const series = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const key = monthKey(d);
    const revenue = bookings
      .filter((b) => b.status === "completed" && monthKey(new Date(b.date + "T00:00:00")) === key)
      .reduce((s, b) => s + b.price, 0);
    return { month: d.toLocaleDateString("en-IN", { month: "short" }), revenue };
  });
  const counts = new Map<string, number>();
  bookings.filter((b) => b.status !== "cancelled").forEach((b) => counts.set(b.serviceName, (counts.get(b.serviceName) ?? 0) + 1));
  const mix = [...counts.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  const upcoming = bookings.filter((b) => b.status === "pending" || b.status === "confirmed").length;
  const rating = ratings.length ? ratings.reduce((s, r) => s + r, 0) / ratings.length : 0;
  return { monthBookings: inMonth.length, monthRevenue, series, mix, upcoming, rating };
}

function StatusBadge({ status }: { status: Booking["status"] }) {
  if (status === "pending") return <Badge variant="outline" className="text-warning-foreground">Pending</Badge>;
  if (status === "confirmed") return <Badge className="bg-success/15 text-success">Confirmed</Badge>;
  if (status === "completed") return <Badge variant="secondary">Completed</Badge>;
  return <Badge variant="outline" className="bg-destructive/10 text-destructive">Cancelled</Badge>;
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function Notice({ tone, title, children }: { tone: "info" | "error"; title: string; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className={`mt-5 rounded-xl border p-4 text-sm ${tone === "error" ? "border-destructive/30 bg-destructive/10" : "border-primary/20 bg-accent/50"}`}
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted-foreground">{children}</p>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  loading,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  loading?: boolean;
}) {
  return (
    <div className="surface-card flex items-center gap-4 p-4 sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {loading ? <Skeleton className="mt-1 h-6 w-16" /> : <p className="truncate text-xl font-bold">{value}</p>}
      </div>
    </div>
  );
}

function EmptyChart({ text }: { text: string }) {
  return <div className="mt-4 grid h-48 place-items-center rounded-xl bg-secondary/50 px-6 text-center text-sm text-muted-foreground">{text}</div>;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto grid max-w-md place-items-center gap-3 px-4 py-24 text-center">{children}</div>;
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-10 sm:px-6" aria-busy="true" aria-label="Loading your business">
      <Skeleton className="h-14 w-72" />
      <div className="grid gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

