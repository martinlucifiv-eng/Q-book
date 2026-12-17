import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { friendlyAuthError } from "@/lib/errors";
import { newPasswordSchema } from "@/lib/validation";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password · Q" },
      { name: "description", content: "Choose a new password for your Q account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

const schema = z
  .object({ password: newPasswordSchema, confirm: z.string().min(1, "Re-enter your new password") })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });
type Values = z.infer<typeof schema>;

function ResetPassword() {
  const navigate = useNavigate();
  // "checking" until we know whether the emailed link produced a recovery session.
  const [state, setState] = React.useState<"checking" | "ready" | "invalid">("checking");
  const [error, setError] = React.useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), mode: "onTouched", defaultValues: { password: "", confirm: "" } });

  React.useEffect(() => {
    let active = true;
    const hash = window.location.hash;
    if (hash.includes("error_code")) {
      setState("invalid");
      return undefined;
    }
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && active) setState("ready");
    });
    // The recovery link signs the user in; give the client a moment to process the URL.
    const timer = setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      if (active) setState(data.session ? "ready" : "invalid");
    }, 1200);
    return () => {
      active = false;
      clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, []);

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) {
      const f = friendlyAuthError(err);
      if (f.code === "weak_password" || f.code === "same_password") form.setError("password", { message: f.message });
      else setError(f.message);
      return;
    }
    toast.success("Password updated. You're signed in.");
    navigate({ to: "/dashboard" });
  });

  if (state === "checking") {
    return (
      <div className="mx-auto grid max-w-sm place-items-center gap-3 px-4 py-24 text-center" role="status">
        <Loader2 className="size-6 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Verifying your reset link…</p>
      </div>
    );
  }

  if (state === "invalid") {
    return (
      <div className="mx-auto max-w-sm px-4 py-20 text-center">
        <AlertCircle className="mx-auto size-8 text-destructive" />
        <h1 className="mt-4 font-display text-2xl font-bold">This link has expired</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Reset links work once and expire quickly. Request a new one from the sign-in screen (“Forgot password?”).
        </p>
        <Button className="mt-6" asChild>
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-display text-3xl font-bold">Set a new password</h1>
      <p className="mt-2 text-sm text-muted-foreground">Use at least 8 characters with a letter and a number.</p>
      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <form noValidate onSubmit={onSubmit} className="mt-6 space-y-4">
        <PasswordField id="np" label="New password" autoComplete="new-password" error={form.formState.errors.password?.message} {...form.register("password")} />
        <PasswordField id="cp" label="Confirm password" autoComplete="new-password" error={form.formState.errors.confirm?.message} {...form.register("confirm")} />
        <Button type="submit" className="h-11 w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Loader2 className="animate-spin" />} Save password
        </Button>
      </form>
    </div>
  );
}

interface PwProps extends Omit<React.ComponentProps<"input">, "ref"> {
  label: string;
  error?: string | undefined;
}

const PasswordField = React.forwardRef<HTMLInputElement, PwProps>(function PasswordField({ label, error, id, ...rest }, ref) {
  const [show, setShow] = React.useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          ref={ref}
          type={show ? "text" : "password"}
          className="h-11 pr-11"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-err`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
});
