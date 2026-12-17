import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, CalendarDays, ChevronLeft, Clock, Loader2, PartyPopper, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { formatINR, type Provider, type Service } from "@/data/mock";
import { useApp } from "@/lib/app-store";
import {
  AppError,
  createBooking,
  errorMessage,
  fetchBookedSlots,
  type Booking,
} from "@/lib/api";
import {
  addDays,
  dayName,
  formatDateLong,
  isSlotInFuture,
  minutesOf,
  slotGrid,
  to12h,
  toISODate,
} from "@/lib/datetime";
import { formatPhoneForStorage, isValidPhone } from "@/lib/validation";

const STEPS = ["Service", "Date", "Time", "Confirm"] as const;
const DAYS_AHEAD = 14;
const DEMO_OPEN = "09:00";
const DEMO_CLOSE = "20:00";

function newKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function BookingDialog() {
  const { bookingState, setBookingOpen, user } = useApp();
  const isMobile = useIsMobile();
  const provider = bookingState.provider;

  const [step, setStep] = React.useState(0);
  const [service, setService] = React.useState<Service | null>(null);
  const [date, setDate] = React.useState("");
  const [time, setTime] = React.useState(""); // 24h "HH:MM:SS"
  const [created, setCreated] = React.useState<Booking | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Reset whenever the dialog is (re)opened for a provider.
  React.useEffect(() => {
    if (!bookingState.open || !provider) return;
    const preset = bookingState.serviceId ? provider.services.find((s) => s.id === bookingState.serviceId) : null;
    setService(preset ?? null);
    setStep(preset ? 1 : provider.services.length === 1 ? 1 : 0);
    if (!preset && provider.services.length === 1) setService(provider.services[0] ?? null);
    setDate("");
    setTime("");
    setCreated(null);
    setBusy(false);
  }, [bookingState.open, bookingState.serviceId, provider]);

  const onOpenChange = (open: boolean) => {
    if (!open && busy) return; // don't dismiss mid-submit
    setBookingOpen(open);
  };

  if (!provider || !user) return null;

  const title = step === 4 ? "Booking requested" : `Book at ${provider.name}`;
  const body = (
    <BookingBody
      provider={provider}
      step={step}
      setStep={setStep}
      service={service}
      setService={setService}
      date={date}
      setDate={setDate}
      time={time}
      setTime={setTime}
      created={created}
      onCreated={(b) => {
        setCreated(b);
        setStep(4);
      }}
      busy={busy}
      setBusy={setBusy}
      close={() => setBookingOpen(false)}
      defaultName={user.name}
      defaultPhone={user.phone}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={bookingState.open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92dvh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription className="sr-only">Choose a service, date and time to book.</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={bookingState.open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">Choose a service, date and time to book.</DialogDescription>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}

interface BodyProps {
  provider: Provider;
  step: number;
  setStep: (n: number) => void;
  service: Service | null;
  setService: (s: Service) => void;
  date: string;
  setDate: (d: string) => void;
  time: string;
  setTime: (t: string) => void;
  created: Booking | null;
  onCreated: (b: Booking) => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
  close: () => void;
  defaultName: string;
  defaultPhone: string;
}

function BookingBody(props: BodyProps) {
  const { provider, step, setStep, service, setService, date, setDate, time, setTime, created, close } = props;
  const navigate = useNavigate();

  if (step === 4 && created) {
    const awaiting = created.status === "pending";
    return (
      <div className="animate-in fade-in zoom-in-95 py-4 text-center duration-500" role="status">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-success text-success-foreground">
          <PartyPopper className="size-8" />
        </div>
        <h3 className="mt-5 text-2xl font-bold">{awaiting ? "Request sent!" : "You're booked!"}</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {created.serviceName} at {created.providerName}
        </p>
        <div className="mx-auto mt-6 max-w-sm rounded-2xl border border-border bg-surface p-5 text-left text-sm">
          <Row label="Booking ID" value={created.reference} />
          <Row label="Service" value={created.serviceName} />
          <Row label="Date" value={formatDateLong(created.date)} />
          <Row label="Time" value={created.time} />
          <Row label="Where" value={provider.area ? `${provider.area}, ${provider.city}` : provider.city} />
          <Row label="Amount payable" value={formatINR(created.price)} />
        </div>
        <div className="mx-auto mt-4 max-w-sm rounded-xl bg-accent/50 p-3 text-left text-xs text-accent-foreground">
          <p className="font-semibold">What happens next</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            <li>{awaiting ? "The business will confirm your slot. Check My bookings for updates." : "Your slot is confirmed. Just show up on time."}</li>
            <li>Pay at the venue. Free cancellation until your slot starts.</li>
          </ul>
        </div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            onClick={() => {
              close();
              navigate({ to: "/dashboard" });
            }}
          >
            View my bookings
          </Button>
          <Button variant="outline" onClick={close}>
            Keep browsing
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Stepper step={step} />

      {step === 0 && (
        <div className="mt-5 space-y-2">
          {provider.services.length === 0 && (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              This business hasn&apos;t added bookable services yet. Please check back soon.
            </p>
          )}
          {provider.services.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setService(s);
                setDate("");
                setTime("");
                setStep(1);
              }}
              className={cn(
                "flex w-full items-center justify-between gap-4 rounded-xl border border-border p-4 text-left transition-all hover:border-primary hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                service?.id === s.id && "border-primary bg-accent/40",
              )}
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{s.name}</span>
                {s.description && <span className="mt-0.5 block text-xs text-muted-foreground">{s.description}</span>}
                <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock size={11} /> {s.duration} min
                </span>
              </span>
              <span className="shrink-0 text-sm font-bold">{formatINR(s.price)}</span>
            </button>
          ))}
        </div>
      )}

      {step === 1 && service && (
        <DateStep
          provider={provider}
          service={service}
          date={date}
          onPick={(iso) => {
            setDate(iso);
            setTime("");
            setStep(2);
          }}
        />
      )}

      {step === 2 && service && date && (
        <TimeStep
          provider={provider}
          service={service}
          date={date}
          time={time}
          onPick={(t) => {
            setTime(t);
            setStep(3);
          }}
          onBackToDate={() => setStep(1)}
        />
      )}

      {step === 3 && service && date && time && (
        <ConfirmStep
          {...props}
          service={service}
          onSlotTaken={() => {
            setTime("");
            setStep(2);
          }}
        />
      )}

      {step > 0 && (
        <Button variant="ghost" size="sm" className="mt-4" disabled={props.busy} onClick={() => setStep(step - 1)}>
          <ChevronLeft className="size-4" /> Back
        </Button>
      )}
    </div>
  );
}

/* ───────────────────────── date ───────────────────────── */

export function DateStep({
  provider,
  service,
  date,
  onPick,
}: {
  provider: Provider;
  service: Service;
  date: string;
  onPick: (iso: string) => void;
}) {
  const days = React.useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(new Date(), i)), []);
  const closeTime = provider.live ? (provider.closeTime ?? DEMO_CLOSE) : DEMO_CLOSE;
  return (
    <div className="mt-5">
      <p className="mb-1 flex items-center gap-1.5 text-sm font-medium">
        <CalendarDays size={15} /> Pick a date
      </p>
      <p className="mb-3 text-xs text-muted-foreground">
        {service.name} · {service.duration} min
      </p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {days.map((d) => {
          const iso = toISODate(d);
          const closed = provider.live && !(provider.openDays ?? []).includes(dayName(d));
          // Today is pointless once the last possible start has passed.
          const isToday = iso === toISODate(new Date());
          const pastToday = isToday && !isSlotInFuture(iso, lastStart(closeTime, service.duration));
          const disabled = closed || pastToday;
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              aria-label={`${d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}${closed ? ", closed" : ""}`}
              aria-pressed={date === iso}
              onClick={() => onPick(iso)}
              className={cn(
                "min-h-14 rounded-xl border border-border py-2.5 text-center transition-all hover:border-primary hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                disabled && "cursor-not-allowed opacity-40 hover:border-border hover:bg-transparent",
                date === iso && "border-primary bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              <span className="block text-[10px] uppercase opacity-70">
                {isToday ? "Today" : d.toLocaleDateString("en-IN", { weekday: "short" })}
              </span>
              <span className="block text-base font-bold">{d.getDate()}</span>
              <span className="block text-[10px] opacity-70">{closed ? "Closed" : d.toLocaleDateString("en-IN", { month: "short" })}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function lastStart(closeTime: string, duration: number) {
  const m = minutesOf(closeTime) - duration;
  const h = Math.max(0, Math.floor(m / 60));
  return `${String(h).padStart(2, "0")}:${String(Math.max(0, m % 60)).padStart(2, "0")}:00`;
}

/* ───────────────────────── time ───────────────────────── */

export function TimeStep({
  provider,
  service,
  date,
  time,
  onPick,
  onBackToDate,
}: {
  provider: Provider;
  service: Service;
  date: string;
  time: string;
  onPick: (t: string) => void;
  onBackToDate: () => void;
}) {
  const open = provider.live ? (provider.openTime ?? DEMO_OPEN) : DEMO_OPEN;
  const close = provider.live ? (provider.closeTime ?? DEMO_CLOSE) : DEMO_CLOSE;

  const slotsQuery = useQuery({
    queryKey: ["slots", provider.id, date],
    queryFn: () => fetchBookedSlots(provider.id, date),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: 30_000, // keep availability fresh while the dialog stays open
  });

  const slots = React.useMemo(() => {
    const booked = slotsQuery.data ?? [];
    return slotGrid(open, close, service.duration).map((t) => {
      const start = minutesOf(t);
      const end = start + service.duration;
      const clash = booked.some((b) => {
        const bs = minutesOf(b.time24);
        return start < bs + b.durationMin && bs < end;
      });
      return { time: t, available: !clash && isSlotInFuture(date, t) };
    });
  }, [slotsQuery.data, open, close, service.duration, date]);

  return (
    <div className="mt-5">
      <p className="mb-3 flex items-center gap-1.5 text-sm font-medium">
        <Clock size={15} /> Available times on {formatDateLong(date)}
      </p>

      {slotsQuery.isLoading ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-busy="true" aria-label="Loading times">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-10 rounded-xl" />
          ))}
        </div>
      ) : slotsQuery.isError ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
          <p className="flex items-center gap-2 font-medium text-destructive">
            <AlertCircle className="size-4" /> We couldn&apos;t check availability.
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void slotsQuery.refetch()}>
            <RefreshCw className="size-3.5" /> Try again
          </Button>
        </div>
      ) : slots.some((s) => s.available) ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {slots.map((s) => (
            <button
              key={s.time}
              type="button"
              disabled={!s.available}
              aria-pressed={time === s.time}
              onClick={() => onPick(s.time)}
              className={cn(
                "min-h-10 rounded-xl border border-border py-2.5 text-xs font-medium transition-all hover:border-primary hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !s.available && "cursor-not-allowed text-muted-foreground/50 line-through hover:border-border hover:bg-transparent",
                time === s.time && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {to12h(s.time)}
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-6 text-center">
          <p className="text-sm font-medium">Fully booked on this day</p>
          <p className="mt-1 text-xs text-muted-foreground">Try another date. New slots open up when people cancel.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={onBackToDate}>
            Choose another date
          </Button>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── confirm ───────────────────────── */

function ConfirmStep({
  provider,
  service,
  date,
  time,
  onCreated,
  onSlotTaken,
  busy,
  setBusy,
  defaultName,
  defaultPhone,
}: BodyProps & { service: Service; onSlotTaken: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = React.useState(defaultName);
  const [phone, setPhone] = React.useState(defaultPhone);
  const [notes, setNotes] = React.useState("");
  const [errors, setErrors] = React.useState<{ name?: string; phone?: string }>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const submittingRef = React.useRef(false);
  // One key per exact selection: retries are safe, a different slot is a different booking.
  const idempotencyKey = React.useMemo(() => newKey(), [service.id, date, time]);

  const mutation = useMutation({
    mutationFn: createBooking,
    onSuccess: (b) => {
      void queryClient.invalidateQueries({ queryKey: ["me", "bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["slots", provider.id] });
      onCreated(b);
    },
    onError: (err) => {
      const msg = errorMessage(err, "We couldn't complete your booking. Please try again.");
      if (err instanceof AppError && (err.code === "slot_taken" || err.code === "invalid_date")) {
        void queryClient.invalidateQueries({ queryKey: ["slots", provider.id] });
        toast.error(msg);
        onSlotTaken();
        return;
      }
      setServerError(msg);
    },
    onSettled: () => {
      submittingRef.current = false;
      setBusy(false);
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || mutation.isPending) return; // ignore double taps
    const next: { name?: string; phone?: string } = {};
    if (name.trim().length < 2) next.name = "Enter your full name";
    if (!isValidPhone(phone)) next.phone = "Enter a valid 10-digit mobile number";
    setErrors(next);
    if (next.name || next.phone) return;
    if (!isSlotInFuture(date, time)) {
      setServerError("That time has just passed. Please choose a later slot.");
      onSlotTaken();
      return;
    }
    setServerError(null);
    submittingRef.current = true;
    setBusy(true);
    mutation.mutate({
      providerKey: provider.id,
      providerName: provider.name,
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      durationMin: service.duration,
      live: Boolean(provider.live),
      date,
      time24: time,
      customerName: name.trim(),
      customerPhone: formatPhoneForStorage(phone),
      notes: notes.trim(),
      idempotencyKey,
    });
  };

  return (
    <form noValidate onSubmit={submit} className="mt-5 space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-4 text-sm sm:p-5">
        <Row label="Provider" value={provider.name} />
        <Row label="Service" value={`${service.name} · ${service.duration} min`} />
        <Row label="Date" value={formatDateLong(date)} />
        <Row label="Time" value={to12h(time)} />
        <Row label="Address" value={provider.area ? `${provider.area}, ${provider.city}` : provider.city} />
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          <span className="font-semibold">Total</span>
          <span className="text-lg font-bold">{formatINR(service.price)}</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="bk-name">Your name</Label>
          <Input
            id="bk-name"
            value={name}
            autoComplete="name"
            className="h-11 sm:h-10"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "bk-name-err" : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && <p id="bk-name-err" role="alert" className="text-xs text-destructive">{errors.name}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bk-phone">Mobile number</Label>
          <Input
            id="bk-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            placeholder="98140 00000"
            className="h-11 sm:h-10"
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={errors.phone ? "bk-phone-err" : undefined}
            onChange={(e) => setPhone(e.target.value)}
          />
          {errors.phone && <p id="bk-phone-err" role="alert" className="text-xs text-destructive">{errors.phone}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bk-notes">Notes for the business (optional)</Label>
        <Textarea id="bk-notes" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      {serverError && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> <span>{serverError}</span>
        </div>
      )}

      <p className="text-xs text-muted-foreground">Pay at the venue. Free cancellation until your slot starts.</p>
      <Button type="submit" className="h-11 w-full" size="lg" disabled={busy || mutation.isPending} aria-busy={mutation.isPending}>
        {mutation.isPending ? <Loader2 className="animate-spin" /> : <Check className="size-4" />}
        {mutation.isPending ? "Booking…" : serverError ? "Try again" : "Confirm booking"}
      </Button>
    </form>
  );
}

/* ───────────────────────── bits ───────────────────────── */

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Booking progress">
      {STEPS.map((label, i) => (
        <li key={label} className="flex-1" aria-current={i === step ? "step" : undefined}>
          <div className={cn("h-1.5 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-secondary")} />
          <p className={cn("mt-1.5 text-[11px] font-medium", i <= step ? "text-foreground" : "text-muted-foreground")}>
            <span className="sr-only">Step {i + 1}: </span>
            {label}
          </p>
        </li>
      ))}
    </ol>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
