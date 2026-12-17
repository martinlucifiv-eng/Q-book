import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Check, Eye, EyeOff, Loader2, MailCheck, Store, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QMark } from "@/components/brand";
import { cn } from "@/lib/utils";
import { useApp, type Role } from "@/lib/app-store";
import { supabase } from "@/integrations/supabase/client";
import { friendlyAuthError } from "@/lib/errors";
import {
  formatPhoneForStorage,
  passwordStrength,
  signInSchema,
  signUpSchema,
  type SignInValues,
  type SignUpValues,
} from "@/lib/validation";

type Mode = "signin" | "signup";
const RESEND_COOLDOWN = 60;

interface VerifyState {
  email: string;
  password: string;
  /** True right after sign-up (we just sent the email), false when arriving from a blocked sign-in. */
  fresh: boolean;
}

export function AuthDialog() {
  const { authState, setAuthOpen, completeAuth, refreshUser, user, openAuth } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = React.useState<Mode>("signin");
  const [role, setRole] = React.useState<Role>("customer");
  const [formError, setFormError] = React.useState<{ message: string; code: string } | null>(null);
  const [verify, setVerify] = React.useState<VerifyState | null>(null);
  const finishedRef = React.useRef(false);
  const providerSetupRef = React.useRef(false);

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });
  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", phone: "", password: "", accountType: "customer" },
  });

  // Reset every time the dialog opens, honouring the requested tab/role.
  React.useEffect(() => {
    if (!authState.open) return;
    finishedRef.current = false;
    providerSetupRef.current = false;
    setMode(authState.mode);
    setRole(authState.role);
    signUpForm.setValue("accountType", authState.role);
    setFormError(null);
    setVerify(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authState.open]);

  /** Close the dialog, resume the interrupted action, and navigate if a destination was saved. */
  const finish = React.useCallback(
    (message: string) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      toast.success(message);
      signInForm.reset();
      signUpForm.reset();
      const redirect = completeAuth();
      if (providerSetupRef.current) navigate({ to: "/list-your-business" });
      else if (redirect) navigate({ to: redirect });
      providerSetupRef.current = false;
    },
    [completeAuth, navigate, signInForm, signUpForm],
  );

  // Signed in elsewhere (verification link opened in another tab, etc.): just continue.
  React.useEffect(() => {
    if (authState.open && user && !finishedRef.current) {
      finish(verify ? "Email verified. Welcome to Q!" : "Signed in");
    }
  }, [authState.open, user, verify, finish]);

  // Email links that fail (expired / already used) come back as #error_code=… in the URL.
  React.useEffect(() => {
    const hash = window.location.hash;
    if (!hash.includes("error_code")) return;
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const code = params.get("error_code") ?? "";
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    toast.error(
      code === "otp_expired"
        ? "That email link has expired or was already used. Sign in to continue. We can send a new one."
        : friendlyAuthError({ code, message: params.get("error_description") ?? "" }).message,
    );
    openAuth({ mode: "signin" });
    // Runs once on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchMode = (next: Mode) => {
    setMode(next);
    setFormError(null);
  };

  /** Same person, same email: send them to sign-in instead of making a second account. */
  const existingAccount = (email: string) => {
    signInForm.setValue("email", email);
    setMode("signin");
    setFormError({
      code: "user_exists",
      message: "You already have a Q account with this email. Sign in below. One account works as customer and business.",
    });
  };

  const onSignIn = signInForm.handleSubmit(async (values) => {
    setFormError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: values.email.trim(), password: values.password });
    if (error) {
      const f = friendlyAuthError(error);
      if (f.code === "email_not_confirmed") {
        setVerify({ email: values.email.trim(), password: values.password, fresh: false });
        return;
      }
      if (f.code === "invalid_credentials") signInForm.setError("password", { message: f.message });
      else setFormError(f);
      return;
    }
    await refreshUser();
    finish("Signed in");
  });

  const onSignUp = signUpForm.handleSubmit(async (values) => {
    setFormError(null);
    const email = values.email.trim();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: values.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          name: values.name.trim(),
          phone: formatPhoneForStorage(values.phone),
          account_type: values.accountType,
        },
      },
    });
    if (error) {
      const f = friendlyAuthError(error);
      if (f.code === "user_exists") {
        existingAccount(email);
        return;
      }
      if (f.code === "weak_password") signUpForm.setError("password", { message: f.message });
      else if (f.code === "invalid_email") signUpForm.setError("email", { message: f.message });
      else setFormError(f);
      return;
    }
    // Supabase hides duplicates when confirmation is on: the user object comes back with no identities.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      existingAccount(email);
      return;
    }
    providerSetupRef.current = values.accountType === "provider";
    if (!data.session) {
      setVerify({ email, password: values.password, fresh: true });
      return;
    }
    await refreshUser();
    finish("Welcome to Q!");
  });

  const title = verify
    ? "Verify your email"
    : mode === "signin"
      ? "Welcome back"
      : role === "provider"
        ? "Grow your business on Q"
        : "Create your Q account";

  return (
    <Dialog open={authState.open} onOpenChange={setAuthOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <QMark className="mb-1" />
          <DialogTitle className="text-2xl">{title}</DialogTitle>
          <DialogDescription>
            {verify
              ? "One last step before you can book."
              : (authState.reason ?? "Book trusted local services, or grow your business on India's service marketplace.")}
          </DialogDescription>
        </DialogHeader>

        {verify ? (
          <VerifyPanel
            email={verify.email}
            fresh={verify.fresh}
            onVerified={async () => {
              const { error } = await supabase.auth.signInWithPassword({ email: verify.email, password: verify.password });
              if (error) {
                const f = friendlyAuthError(error);
                return f.code === "email_not_confirmed"
                  ? { ok: false as const, message: "We haven't seen your verification yet. Open the link in the email first." }
                  : { ok: false as const, message: f.message };
              }
              await refreshUser();
              return { ok: true as const };
            }}
            onSuccess={() => finish("Email verified. Welcome to Q!")}
            onChangeEmail={() => {
              setVerify(null);
              switchMode("signup");
            }}
          />
        ) : (
          <>
            <div role="tablist" aria-label="Sign in or create account" className="grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1">
              {(["signin", "signup"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={cn(
                    "h-9 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    mode === m ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>

            {formError && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{formError.message}</span>
              </div>
            )}

            {mode === "signin" ? (
              <form noValidate className="space-y-3" onSubmit={onSignIn}>
                <TextField
                  label="Email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  error={signInForm.formState.errors.email?.message}
                  {...signInForm.register("email")}
                />
                <PasswordField
                  label="Password"
                  autoComplete="current-password"
                  error={signInForm.formState.errors.password?.message}
                  {...signInForm.register("password")}
                />
                <div className="flex justify-end">
                  <ForgotPassword getEmail={() => signInForm.getValues("email")} onError={(m) => setFormError({ code: "reset", message: m })} />
                </div>
                <SubmitButton busy={signInForm.formState.isSubmitting}>Sign in</SubmitButton>
              </form>
            ) : (
              <form noValidate className="space-y-3" onSubmit={onSignUp}>
                <fieldset className="space-y-2">
                  <legend className="mb-1.5 text-sm font-medium">I want to</legend>
                  <div className="grid grid-cols-2 gap-2">
                    <RoleCard
                      active={role === "customer"}
                      onClick={() => {
                        setRole("customer");
                        signUpForm.setValue("accountType", "customer");
                      }}
                      icon={<UserIcon className="size-4" />}
                      title="Book services"
                      sub="I'm a customer"
                    />
                    <RoleCard
                      active={role === "provider"}
                      onClick={() => {
                        setRole("provider");
                        signUpForm.setValue("accountType", "provider");
                      }}
                      icon={<Store className="size-4" />}
                      title="List my business"
                      sub="I'm a provider"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">One account does both. You can add a business later.</p>
                </fieldset>
                <TextField
                  label="Full name"
                  autoComplete="name"
                  placeholder="Simran Kaur"
                  error={signUpForm.formState.errors.name?.message}
                  {...signUpForm.register("name")}
                />
                <TextField
                  label="Email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  error={signUpForm.formState.errors.email?.message}
                  {...signUpForm.register("email")}
                />
                <TextField
                  label="Mobile number"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="98140 00000"
                  error={signUpForm.formState.errors.phone?.message}
                  {...signUpForm.register("phone")}
                />
                <PasswordField
                  label="Password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  error={signUpForm.formState.errors.password?.message}
                  {...signUpForm.register("password")}
                />
                <StrengthMeter value={signUpForm.watch("password") ?? ""} />
                <SubmitButton busy={signUpForm.formState.isSubmitting}>
                  {role === "provider" ? "Create business account" : "Create account"}
                </SubmitButton>
                <p className="text-center text-xs text-muted-foreground">
                  By continuing you agree to Q&apos;s Terms and Privacy Policy.
                </p>
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ───────────────────────── verification ───────────────────────── */

function VerifyPanel({
  email,
  fresh,
  onVerified,
  onSuccess,
  onChangeEmail,
}: {
  email: string;
  fresh: boolean;
  onVerified: () => Promise<{ ok: true } | { ok: false; message: string }>;
  onSuccess: () => void;
  onChangeEmail: () => void;
}) {
  const [cooldown, setCooldown] = React.useState(fresh ? RESEND_COOLDOWN : 0);
  const [resending, setResending] = React.useState(false);
  const [checking, setChecking] = React.useState(false);
  const [note, setNote] = React.useState<{ kind: "ok" | "error"; text: string } | null>(null);

  React.useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const resend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setNote(null);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setResending(false);
    if (error) {
      if (/already (confirmed|verified|registered)/i.test(error.message)) {
        setNote({ kind: "ok", text: "Your email is already verified. Tap “I've verified my email” to sign in." });
        return;
      }
      const f = friendlyAuthError(error);
      if (f.code === "rate_limit") setCooldown(Number(f.message.match(/(\d+) seconds/)?.[1] ?? 60));
      setNote({ kind: "error", text: f.message });
      return;
    }
    setCooldown(RESEND_COOLDOWN);
    setNote({ kind: "ok", text: "We sent a fresh link. It can take a minute to arrive. Check spam too." });
  };

  const check = async () => {
    setChecking(true);
    setNote(null);
    const result = await onVerified();
    setChecking(false);
    if (result.ok) onSuccess();
    else setNote({ kind: "error", text: result.message });
  };

  return (
    <div className="flex flex-col items-center rounded-2xl border border-border bg-secondary/40 px-5 py-6 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-accent">
        <MailCheck className="size-6 text-primary" />
      </span>
      <h3 className="mt-4 font-display text-lg font-bold">Check your inbox</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">
        We sent a verification link to <span className="break-all font-medium text-foreground">{email}</span>. Open it to
        activate your account. You&apos;ll be signed in automatically.
      </p>

      {note && (
        <p
          role={note.kind === "error" ? "alert" : "status"}
          className={cn("mt-3 text-xs", note.kind === "error" ? "text-destructive" : "text-success")}
        >
          {note.text}
        </p>
      )}

      <Button type="button" className="mt-5 w-full" disabled={checking} onClick={check}>
        {checking ? <Loader2 className="animate-spin" /> : <Check />} I&apos;ve verified my email
      </Button>
      <Button type="button" variant="outline" className="mt-2 w-full" disabled={cooldown > 0 || resending} onClick={resend}>
        {resending ? <Loader2 className="animate-spin" /> : null}
        {cooldown > 0 ? `Resend email in ${cooldown}s` : "Resend verification email"}
      </Button>
      <button
        type="button"
        className="mt-3 text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        onClick={onChangeEmail}
      >
        Wrong email? Change it
      </button>
    </div>
  );
}

/* ───────────────────────── forgot password ───────────────────────── */

function ForgotPassword({ getEmail, onError }: { getEmail: () => string; onError: (m: string) => void }) {
  const [busy, setBusy] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);

  React.useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = async () => {
    const email = getEmail().trim();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      onError("Enter your email above first, then tap “Forgot password?”.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      const f = friendlyAuthError(error);
      if (f.code === "rate_limit") setCooldown(Number(f.message.match(/(\d+) seconds/)?.[1] ?? 60));
      onError(f.message);
      return;
    }
    setCooldown(RESEND_COOLDOWN);
    // Deliberately vague: never reveal whether an email has an account.
    toast.success("If that email has a Q account, a reset link is on its way.");
  };

  return (
    <button
      type="button"
      onClick={send}
      disabled={busy || cooldown > 0}
      className="min-h-9 text-xs font-medium text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
    >
      {cooldown > 0 ? `Send again in ${cooldown}s` : busy ? "Sending…" : "Forgot password?"}
    </button>
  );
}

/* ───────────────────────── fields ───────────────────────── */

interface FieldProps extends Omit<React.ComponentProps<"input">, "ref"> {
  label: string;
  error?: string | undefined;
}

const TextField = React.forwardRef<HTMLInputElement, FieldProps>(function TextField(
  { label, error, id: idProp, className, ...rest },
  ref,
) {
  const autoId = React.useId();
  const id = idProp ?? autoId;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        ref={ref}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn("h-11 sm:h-10", error && "border-destructive focus-visible:ring-destructive", className)}
        {...rest}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
});

const PasswordField = React.forwardRef<HTMLInputElement, FieldProps>(function PasswordField(
  { label, error, id: idProp, className, ...rest },
  ref,
) {
  const autoId = React.useId();
  const id = idProp ?? autoId;
  const [show, setShow] = React.useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          ref={ref}
          type={show ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn("h-11 pr-11 sm:h-10", error && "border-destructive focus-visible:ring-destructive", className)}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
});

function StrengthMeter({ value }: { value: string }) {
  if (!value) return null;
  const { score, label } = passwordStrength(value);
  const colors = ["bg-secondary", "bg-destructive", "bg-warning", "bg-success/70", "bg-success"];
  return (
    <div className="space-y-1" aria-live="polite">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i <= score ? colors[score] : "bg-secondary")} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Password strength: {label}</p>
    </div>
  );
}

function SubmitButton({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  // `disabled` while react-hook-form is submitting prevents duplicate submissions.
  return (
    <Button type="submit" size="lg" className="h-11 w-full sm:h-10" disabled={busy} aria-busy={busy}>
      {busy && <Loader2 className="animate-spin" />}
      {busy ? "Please wait…" : children}
    </Button>
  );
}

function RoleCard({
  active,
  onClick,
  icon,
  title,
  sub,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  sub: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-xl border border-border p-3 text-left transition-all hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active && "border-primary bg-accent/50 shadow-[var(--shadow-soft)]",
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-secondary">{icon}</span>
      <span className="mt-2 block text-sm font-semibold">{title}</span>
      <span className="block text-xs text-muted-foreground">{sub}</span>
    </button>
  );
}
