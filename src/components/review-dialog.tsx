import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { errorMessage, submitReview, type Booking } from "@/lib/api";

const CRITERIA = ["Overall", "Punctuality", "Quality of work", "Value for money"] as const;
type Criterion = (typeof CRITERIA)[number];

export function ReviewDialog({
  booking,
  open,
  onOpenChange,
}: {
  booking: Booking | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [scores, setScores] = React.useState<Partial<Record<Criterion, number>>>({});
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setScores({});
      setText("");
      setError(null);
    }
  }, [open]);

  const mutation = useMutation({
    mutationFn: submitReview,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["me", "reviewed"] });
      void queryClient.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Thanks! Your review is live.");
      onOpenChange(false);
    },
    onError: (err) => setError(errorMessage(err, "We couldn't submit your review. Please try again.")),
  });

  if (!booking) return null;

  const submit = () => {
    if (mutation.isPending) return;
    if (!scores["Overall"]) {
      setError("Please give an overall rating.");
      return;
    }
    setError(null);
    mutation.mutate({
      bookingId: booking.id,
      rating: scores["Overall"],
      punctuality: scores["Punctuality"] ?? 0,
      quality: scores["Quality of work"] ?? 0,
      value: scores["Value for money"] ?? 0,
      body: text.trim(),
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !mutation.isPending && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rate {booking.providerName}</DialogTitle>
          <DialogDescription>{booking.serviceName} · your feedback helps other customers choose well.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {CRITERIA.map((c) => (
            <div key={c} role="group" aria-label={c} className="flex items-center justify-between gap-4">
              <span className="text-sm">{c}</span>
              <span className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${c}: ${n} star${n > 1 ? "s" : ""}`}
                    aria-pressed={(scores[c] ?? 0) >= n}
                    onClick={() => setScores((s) => ({ ...s, [c]: n }))}
                    className="grid size-9 place-items-center rounded-md transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Star className={cn("size-5", n <= (scores[c] ?? 0) ? "fill-warning text-warning" : "text-muted-foreground/40")} />
                  </button>
                ))}
              </span>
            </div>
          ))}

          <Textarea
            rows={4}
            maxLength={1000}
            value={text}
            aria-label="Your review"
            onChange={(e) => setText(e.target.value)}
            placeholder="Tell others how it went…"
          />

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button className="w-full" disabled={mutation.isPending} onClick={submit}>
            {mutation.isPending && <Loader2 className="animate-spin" />} Submit review
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
