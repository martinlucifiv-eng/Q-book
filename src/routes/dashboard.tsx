import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CalendarDays, Clock, Heart, Loader2, MapPin, RefreshCw, Star, Ticket } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { AccessGate } from "@/components/access-gate";
import { DateStep, TimeStep } from "@/components/booking-dialog";
import { ProviderCard } from "@/components/provider-card";
import { ReviewDialog } from "@/components/review-dialog";
import { cn } from "@/lib/utils";
import { formatINR, getProvider, providers, providerGradient } from "@/data/mock";
import { useApp } from "@/lib/app-store";
import {
  cancelBooking,
  errorMessage,
  fetchMyBookings,
  fetchReviewedBookingIds,
  rescheduleBooking,
  type Booking,
} from "@/lib/api";
import { formatDateLong } from "@/lib/datetime";
import { resolveProvider, useApprovedProviders } from "@/lib/live-providers";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "My bookings — Q customer dashboard" },
      {
        name: "description",
        content:
          "Manage upcoming appointments, reschedule or cancel bookings, leave reviews and revisit your saved providers on Q.",
      },
      { property: "og:title", content: "My bookings — Q" },
      { property: "og:description", content: "Your appointments, reviews and saved providers in one place." },
    ],
  }),
  component: () => (
    <AccessGate need="customer">
      <CustomerDashboard />
    </AccessGate>
  ),
});

const ACTIVE = ["pending", "confirmed"] as const;
const isActive = (b: Booking) => (ACTIVE as readonly string[]).includes(b.status);

function CustomerDashboard() {
  const { user, favorites } = useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = user!.id;

  const bookingsQuery = useQuery({
    queryKey: ["me", "bookings", userId],
    queryFn: () => fetchMyBookings(userId),
  });
  const bookings = bookingsQuery.data ?? [];

  const completedIds = React.useMemo(
    () => bookings.filter((b) => b.status === "completed").map((b) => b.id),
    [bookings],
  );
  const reviewedQuery = useQuery({
    queryKey: ["me", "reviewed", completedIds],
    queryFn: () => fetchReviewedBookingIds(completedIds),
    enabled: completedIds.length > 0,
  });
  const reviewed = new Set(reviewedQuery.data ?? []);

  const live = useApprovedProviders();
  const saved = React.useMemo(
    () => [...providers, ...live.providers].filter((p) => favorites.includes(p.id)),
    [favorites, live.providers],
  );

  const [reschedule, setReschedule] = React.useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<Booking | null>(null);
  const [reviewTarget, setReviewTarget] = React.useState<Booking | null>(null);

  // Upcoming = still active AND not in the past; an active booking whose time passed is awaiting completion.
  const now = Date.now();
  const startsAt = (b: Booking) => new Date(`${b.date}T${b.time24}`).getTime();
  const upcoming = bookings.filter((b) => isActive(b) && startsAt(b) + b.durationMin * 60_000 >= now).reverse();
  const past = bookings.filter((b) => !upcoming.includes(b));
  const completed = bookings.filter((b) => b.status === "completed");
  const spend = completed.reduce((s, b) => s + b.price, 0);

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelBooking(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["me", "bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
      toast.success("Booking cancelled");
      setCancelTarget(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err, "We couldn't cancel this booking. Please try again."));
      setCancelTarget(null);
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold sm:text-3xl">Hi, {user!.name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Everything you&apos;ve booked on Q, in one place.</p>
        </div>
        <Button variant="outline" onClick={() => navigate({ to: "/search" })}>
          Book something new
        </Button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat icon={Ticket} label="Upcoming" value={String(upcoming.length)} loading={bookingsQuery.isLoading} />
        <Stat icon={Star} label="Completed" value={String(completed.length)} loading={bookingsQuery.isLoading} />
        <Stat icon={CalendarDays} label="Total spend" value={formatINR(spend)} loading={bookingsQuery.isLoading} />
      </div>

      {bookingsQuery.isError ? (
        <div role="alert" className="surface-card mt-8 grid place-items-center gap-3 p-10 text-center">
          <AlertCircle className="size-6 text-destructive" />
          <p className="text-sm">{errorMessage(bookingsQuery.error, "We couldn't load your bookings. Please try again.")}</p>
          <Button variant="outline" size="sm" onClick={() => void bookingsQuery.refetch()}>
            <RefreshCw className="size-3.5" /> Try again
          </Button>
        </div>
      ) : (
        <Tabs defaultValue="upcoming" className="mt-8">
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
            <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
            <TabsTrigger value="saved">Saved ({saved.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="mt-5 space-y-4">
            {bookingsQuery.isLoading && <ListSkeleton />}
            {!bookingsQuery.isLoading && upcoming.length === 0 && (
              <Empty
                text="No upcoming appointments yet."
                action={
                  <Button asChild size="sm">
                    <Link to="/search">Find a service</Link>
                  </Button>
                }
              />
            )}
            {upcoming.map((b) => (
              <BookingRow key={b.id} booking={b}>
                <Button variant="outline" size="sm" onClick={() => setReschedule(b)}>
                  Reschedule
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setCancelTarget(b)}>
                  Cancel
                </Button>
              </BookingRow>
            ))}
          </TabsContent>

          <TabsContent value="past" className="mt-5 space-y-4">
            {bookingsQuery.isLoading && <ListSkeleton />}
            {!bookingsQuery.isLoading && past.length === 0 && <Empty text="Your booking history will appear here." />}
            {past.map((b) => (
              <BookingRow key={b.id} booking={b}>
                {b.status === "completed" && !reviewed.has(b.id) && (
                  <Button size="sm" onClick={() => setReviewTarget(b)}>
                    <Star className="size-4" /> Leave a review
                  </Button>
                )}
                {reviewed.has(b.id) && <span className="text-xs text-muted-foreground">Review submitted</span>}
                <Button variant="outline" size="sm" asChild>
                  <Link to="/provider/$providerId" params={{ providerId: b.providerKey }}>
                    Book again
                  </Link>
                </Button>
              </BookingRow>
            ))}
          </TabsContent>

          <TabsContent value="saved" className="mt-5">
            {saved.length === 0 ? (
              <Empty text="Tap the heart on any provider to save it here." />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {saved.map((p) => (
                  <ProviderCard key={p.id} provider={p} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      <RescheduleDialog booking={reschedule} onClose={() => setReschedule(null)} />

      <AlertDialog open={!!cancelTarget} onOpenChange={(v) => !v && !cancelMutation.isPending && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelTarget?.serviceName} at {cancelTarget?.providerName} on{" "}
              {cancelTarget ? `${formatDateLong(cancelTarget.date)} at ${cancelTarget.time}` : ""}. Cancelling is free
              until the slot starts.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelMutation.isPending}>Keep booking</AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelMutation.isPending}
              onClick={(e) => {
                e.preventDefault(); // keep the dialog open until the request finishes
                if (cancelTarget && !cancelMutation.isPending) cancelMutation.mutate(cancelTarget.id);
              }}
            >
              {cancelMutation.isPending && <Loader2 className="animate-spin" />} Yes, cancel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ReviewDialog booking={reviewTarget} open={!!reviewTarget} onOpenChange={(v) => !v && setReviewTarget(null)} />
    </div>
  );
}

function RescheduleDialog({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [date, setDate] = React.useState("");
  const [time, setTime] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setDate("");
    setTime("");
    setError(null);
  }, [booking?.id]);

  const providerQuery = useQuery({
    queryKey: ["provider", booking?.providerKey],
    queryFn: () => resolveProvider(booking!.providerKey),
    enabled: Boolean(booking),
    staleTime: 60_000,
  });
  const provider = providerQuery.data;

  const mutation = useMutation({
    mutationFn: () => rescheduleBooking(booking!.id, date, time),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["me", "bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
      toast.success("Appointment rescheduled");
      onClose();
    },
    onError: (err) => {
      setError(errorMessage(err, "We couldn't reschedule this booking. Please try again."));
      setTime("");
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
    },
  });

  const service = booking
    ? { id: booking.serviceId, name: booking.serviceName, duration: booking.durationMin, price: booking.price, description: "" }
    : null;

  return (
    <Dialog open={!!booking} onOpenChange={(v) => !v && !mutation.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reschedule appointment</DialogTitle>
          <DialogDescription>
            {booking?.serviceName} at {booking?.providerName}
          </DialogDescription>
        </DialogHeader>
        {providerQuery.isLoading && <Skeleton className="h-40 w-full" />}
        {providerQuery.isError || (providerQuery.isSuccess && !provider) ? (
          <p role="alert" className="text-sm text-destructive">
            We couldn&apos;t load this business&apos;s availability. Please try again later.
          </p>
        ) : null}
        {provider && service && booking && (
          <div className="space-y-4">
            <DateStep provider={provider} service={service} date={date} onPick={(iso) => { setDate(iso); setTime(""); setError(null); }} />
            {date && <TimeStep provider={provider} service={service} date={date} time={time} onPick={setTime} onBackToDate={() => setDate("")} />}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button className="w-full" disabled={!date || !time || mutation.isPending} onClick={() => mutation.mutate()}>
              {mutation.isPending && <Loader2 className="animate-spin" />} Confirm new slot
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const STATUS_LABEL: Record<Booking["status"], string> = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

function BookingRow({ booking, children }: { booking: Booking; children: React.ReactNode }) {
  const provider = getProvider(booking.providerKey);
  return (
    <div className="surface-card flex flex-wrap items-center gap-4 p-4 sm:p-5">
      <span
        className="hidden size-14 shrink-0 rounded-xl sm:block"
        style={{ background: provider ? providerGradient(provider.hue) : providerGradient(260) }}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate font-semibold">{booking.serviceName}</p>
        <p className="truncate text-sm text-muted-foreground">{booking.providerName}</p>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CalendarDays size={12} /> {formatDateLong(booking.date)}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={12} /> {booking.time}
          </span>
          {provider && (
            <span className="flex items-center gap-1">
              <MapPin size={12} /> {provider.area}, {provider.city}
            </span>
          )}
          <span>#{booking.reference}</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            booking.status === "confirmed" && "bg-success/15 text-success",
            booking.status === "pending" && "bg-warning/20 text-warning-foreground",
            booking.status === "completed" && "bg-secondary text-secondary-foreground",
            booking.status === "cancelled" && "bg-destructive/10 text-destructive",
          )}
        >
          {STATUS_LABEL[booking.status]}
        </span>
        <span className="font-bold">{formatINR(booking.price)}</span>
      </div>
      <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">{children}</div>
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

function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading bookings" className="space-y-4">
      {[0, 1].map((i) => (
        <Skeleton key={i} className="h-24 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function Empty({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="surface-card grid place-items-center gap-3 p-10 text-center sm:p-12">
      <Heart className="size-6 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}
