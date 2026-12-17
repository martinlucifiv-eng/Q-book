import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, Loader2, PartyPopper, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { categories, cities } from "@/data/mock";
import { useApp } from "@/lib/app-store";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, fetchMyListing } from "@/lib/api";
import { friendlyError } from "@/lib/errors";
import { formatPhoneForStorage, isValidPhone } from "@/lib/validation";

export const Route = createFileRoute("/list-your-business")({
  head: () => ({
    meta: [
      { title: "List your business on Q — free provider onboarding" },
      {
        name: "description",
        content: "Add your services, set availability and go live after a quick verification. Free to list on Q.",
      },
      { property: "og:title", content: "List your business on Q" },
      { property: "og:description", content: "Free listing, verified badge and a booking calendar that fills itself." },
    ],
  }),
  component: Onboarding,
});

const STEPS = ["Business", "Services", "Location & hours", "Review"] as const;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

interface DraftService {
  name: string;
  price: string;
  duration: string;
}
type Errors = Record<string, string>;

function Onboarding() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, authReady, becomeProvider, requireAuth } = useApp();
  const [step, setStep] = React.useState(0);
  const [done, setDone] = React.useState(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const [agreed, setAgreed] = React.useState(false);

  const [name, setName] = React.useState("");
  const [owner, setOwner] = React.useState(user?.name ?? "");
  const [phone, setPhone] = React.useState(user?.phone ?? "");
  const [category, setCategory] = React.useState<string>("beauty");
  const [about, setAbout] = React.useState("");
  const [services, setServices] = React.useState<DraftService[]>([{ name: "", price: "", duration: "45" }]);
  const [city, setCity] = React.useState<string>(cities[0] ?? "Chandigarh");
  const [area, setArea] = React.useState("");
  const [days, setDays] = React.useState<string[]>(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  const [openT, setOpenT] = React.useState("10:00");
  const [closeT, setCloseT] = React.useState("20:00");

  // Prefill from the account once we know who they are.
  React.useEffect(() => {
    if (user) {
      setOwner((o) => o || user.name);
      setPhone((p) => p || user.phone);
    }
  }, [user]);

  const existing = useQuery({
    queryKey: ["me", "listing", user?.id],
    queryFn: () => fetchMyListing(user!.id),
    enabled: Boolean(user),
  });

  const validate = (s: number): Errors => {
    const e: Errors = {};
    if (s === 0) {
      if (name.trim().length < 2) e["name"] = "Enter your business name (at least 2 characters).";
      if (!isValidPhone(phone)) e["phone"] = "Enter a valid 10-digit mobile number.";
      if (about.length > 2000) e["about"] = "Keep the description under 2000 characters.";
    }
    if (s === 1) {
      const filled = services.filter((x) => x.name.trim() || x.price || x.duration !== "45");
      if (filled.length === 0) e["services"] = "Add at least one service customers can book.";
      filled.forEach((x, i) => {
        const price = Number(x.price);
        const dur = Number(x.duration);
        if (x.name.trim().length < 2) e[`svc-${i}`] = "Give this service a name.";
        else if (x.price === "" || !Number.isFinite(price) || price < 0 || price > 100000) e[`svc-${i}`] = "Price must be between ₹0 and ₹1,00,000.";
        else if (!Number.isInteger(dur) || dur < 5 || dur > 480) e[`svc-${i}`] = "Duration must be 5 to 480 minutes.";
      });
    }
    if (s === 2) {
      if (days.length === 0) e["days"] = "Choose at least one open day.";
      if (!openT || !closeT || openT >= closeT) e["hours"] = "Closing time must be after opening time.";
    }
    return e;
  };

  const next = () => {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => s + 1);
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      // Read the session directly: this runs right after sign-in, before React state has caught up.
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid) throw new Error("not_signed_in");
      const { error } = await supabase.from("provider_applications").insert({
        user_id: uid,
        business_name: name.trim(),
        owner_name: owner.trim() || null,
        phone: formatPhoneForStorage(phone),
        category,
        about: about.trim() || null,
        city,
        area: area.trim() || null,
        services: services
          .filter((s) => s.name.trim())
          .map((s) => ({ name: s.name.trim(), price: Number(s.price), duration: Number(s.duration) })),
        open_days: days,
        open_time: openT,
        close_time: closeT,
      });
      if (error) {
        if (error.code === "23505") throw new Error("You already have a business listing in review or live.");
        throw error;
      }
      try {
        await becomeProvider();
      } catch {
        // The application is saved; the business panel unlocks on the next role refresh.
        toast.message("Application saved. If the business panel doesn't appear, sign out and back in.");
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["me", "listing"] });
      setDone(true);
      toast.success("Application submitted for verification");
    },
    onError: (err) => {
      const duplicate = err instanceof Error && err.message.startsWith("You already have");
      toast.error(duplicate ? err.message : friendlyError(err, "We couldn't submit your listing. Please try again.").message);
    },
  });

  const submit = () => {
    if (submitMutation.isPending) return;
    for (let s = 0; s < 3; s++) {
      const e = validate(s);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    if (!agreed) {
      setErrors({ terms: "Please confirm the details and accept the partner terms." });
      return;
    }
    // Signed out? Open sign-up, then continue this submission automatically. The form stays filled.
    requireAuth(() => submitMutation.mutate(), {
      mode: "signup",
      role: "provider",
      reason: "Create your free account to submit your business for verification",
    });
  };

  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="animate-in fade-in zoom-in-95 duration-500">
          <div className="mx-auto grid size-16 place-items-center rounded-full bg-success text-success-foreground">
            <PartyPopper className="size-8" />
          </div>
          <h1 className="mt-6 text-3xl font-extrabold">Application received</h1>
          <p className="mt-3 text-muted-foreground">
            Our team reviews new businesses within 48 hours. Meanwhile, fine-tune your services and availability from your dashboard.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
            <Button onClick={() => navigate({ to: "/provider-dashboard" })}>Go to dashboard</Button>
            <Button variant="outline" onClick={() => navigate({ to: "/" })}>
              Back home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const blocking = existing.data && existing.data.status !== "rejected";
  if (authReady && user && blocking) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-2xl font-extrabold">You already have a business on Q</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {existing.data?.businessName} is {existing.data?.status === "approved" ? "live" : "waiting for verification"}. Manage it from your dashboard.
        </p>
        <Button className="mt-6" asChild>
          <Link to="/provider-dashboard">Open dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-extrabold sm:text-4xl">List your business on Q</h1>
      <p className="mt-2 text-muted-foreground">Four short steps. Free to list, and you only hear from customers who are ready to book.</p>

      <ol className="mt-8 flex gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1" aria-current={i === step ? "step" : undefined}>
            <div className={cn("h-1.5 rounded-full", i <= step ? "bg-primary" : "bg-secondary")} />
            <p className={cn("mt-2 text-xs font-medium", i <= step ? "text-foreground" : "text-muted-foreground")}>
              <span className="hidden sm:inline">{s}</span>
              <span className="sm:hidden">{i === step ? s : i + 1}</span>
            </p>
          </li>
        ))}
      </ol>

      <div className="surface-card mt-6 space-y-5 p-5 sm:p-6">
        {step === 0 && (
          <>
            <Row2>
              <Field id="biz-name" label="Business name" error={errors["name"]}>
                <Input id="biz-name" value={name} maxLength={120} autoComplete="organization" placeholder="Lumière Salon & Spa" aria-invalid={errors["name"] ? true : undefined} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field id="biz-owner" label="Owner name">
                <Input id="biz-owner" value={owner} maxLength={100} autoComplete="name" placeholder="Simran Kaur" onChange={(e) => setOwner(e.target.value)} />
              </Field>
            </Row2>
            <Row2>
              <Field id="biz-phone" label="Business mobile number" error={errors["phone"]}>
                <Input id="biz-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} placeholder="98140 22119" aria-invalid={errors["phone"] ? true : undefined} onChange={(e) => setPhone(e.target.value)} />
              </Field>
              <Field id="biz-cat" label="Category">
                <select id="biz-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-base md:text-sm">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
            </Row2>
            <Field id="biz-about" label="About your business" error={errors["about"]}>
              <Textarea id="biz-about" value={about} maxLength={2000} rows={4} placeholder="Tell customers what makes you different…" onChange={(e) => setAbout(e.target.value)} />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <p className="text-sm text-muted-foreground">Add the services customers can book. You can edit these any time.</p>
            {errors["services"] && <p role="alert" className="text-sm text-destructive">{errors["services"]}</p>}
            {services.map((s, i) => (
              <div key={i} className="space-y-1.5">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px_110px_auto] sm:items-end">
                  <Field id={`svc-n-${i}`} label={i === 0 ? "Service name" : "Service"}>
                    <Input id={`svc-n-${i}`} value={s.name} maxLength={80} placeholder="Haircut & Styling" onChange={(e) => setServices((a) => a.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  </Field>
                  <Field id={`svc-p-${i}`} label="Price (₹)">
                    <Input id={`svc-p-${i}`} type="number" inputMode="numeric" min={0} value={s.price} placeholder="599" onChange={(e) => setServices((a) => a.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
                  </Field>
                  <Field id={`svc-d-${i}`} label="Minutes">
                    <Input id={`svc-d-${i}`} type="number" inputMode="numeric" min={5} max={480} value={s.duration} onChange={(e) => setServices((a) => a.map((x, j) => (j === i ? { ...x, duration: e.target.value } : x)))} />
                  </Field>
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove service" disabled={services.length === 1} onClick={() => setServices((a) => a.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                {errors[`svc-${i}`] && <p role="alert" className="text-xs text-destructive">{errors[`svc-${i}`]}</p>}
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" disabled={services.length >= 20} onClick={() => setServices((a) => [...a, { name: "", price: "", duration: "45" }])}>
              Add another service
            </Button>
          </>
        )}

        {step === 2 && (
          <>
            <Row2>
              <Field id="biz-city" label="City">
                <select id="biz-city" value={city} onChange={(e) => setCity(e.target.value)} className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-base md:text-sm">
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field id="biz-area" label="Area / sector">
                <Input id="biz-area" value={area} maxLength={120} placeholder="Sector 17" onChange={(e) => setArea(e.target.value)} />
              </Field>
            </Row2>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Open days</legend>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={days.includes(d)}
                    onClick={() => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]))}
                    className={cn(
                      "min-h-10 rounded-full border border-border px-4 py-1.5 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      days.includes(d) && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
              {errors["days"] && <p role="alert" className="text-xs text-destructive">{errors["days"]}</p>}
            </fieldset>
            <Row2>
              <Field id="open-t" label="Opens at">
                <Input id="open-t" type="time" value={openT} onChange={(e) => setOpenT(e.target.value)} />
              </Field>
              <Field id="close-t" label="Closes at" error={errors["hours"]}>
                <Input id="close-t" type="time" value={closeT} onChange={(e) => setCloseT(e.target.value)} />
              </Field>
            </Row2>
          </>
        )}

        {step === 3 && (
          <div className="space-y-3 text-sm">
            <Summary label="Business" value={name || "—"} />
            <Summary label="Owner" value={owner || "—"} />
            <Summary label="Phone" value={phone || "—"} />
            <Summary label="Category" value={categories.find((c) => c.id === category)?.name ?? "—"} />
            <Summary label="Location" value={`${area ? area + ", " : ""}${city}`} />
            <Summary label="Hours" value={`${days.join(", ")} · ${openT}–${closeT}`} />
            <Summary label="Services" value={services.filter((s) => s.name.trim()).map((s) => `${s.name.trim()} (₹${s.price || 0})`).join(", ") || "—"} />
            <div className="border-t border-border pt-4">
              <div className="flex items-start gap-2.5">
                <Checkbox id="terms" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} aria-describedby={errors["terms"] ? "terms-err" : undefined} />
                <Label htmlFor="terms" className="text-xs font-normal leading-relaxed text-muted-foreground">
                  I confirm the details above are accurate and agree to Q&apos;s partner terms and verification checks.
                </Label>
              </div>
              {errors["terms"] && <p id="terms-err" role="alert" className="mt-2 text-xs text-destructive">{errors["terms"]}</p>}
              {!user && authReady && <p className="mt-3 text-xs text-muted-foreground">You&apos;ll create your free account next. Your answers are kept.</p>}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border pt-5">
          <Button variant="ghost" disabled={step === 0 || submitMutation.isPending} onClick={() => { setErrors({}); setStep(step - 1); }}>
            <ChevronLeft className="size-4" /> Back
          </Button>
          {step < 3 ? (
            <Button onClick={next}>
              Continue <ChevronRight className="size-4" />
            </Button>
          ) : (
            <Button onClick={submit} disabled={submitMutation.isPending} aria-busy={submitMutation.isPending}>
              {submitMutation.isPending ? <Loader2 className="animate-spin" /> : <Check className="size-4" />}
              {submitMutation.isPending ? "Submitting…" : "Submit for verification"}
            </Button>
          )}
        </div>
        {submitMutation.isError && step === 3 && (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(submitMutation.error, "We couldn't submit your listing. Please try again.")}
          </p>
        )}
      </div>
    </div>
  );
}

function Row2({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string | undefined; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
