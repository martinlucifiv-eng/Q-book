import * as React from "react";
import { useRouterState } from "@tanstack/react-router";
import { Loader2, MapPin, Navigation } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cities } from "@/data/mock";
import { useApp } from "@/lib/app-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function LocationDialog() {
  const {
    hydrated,
    location,
    locationPromptDismissed,
    locationOpen,
    setLocationOpen,
    setLocation,
  } = useApp();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [detecting, setDetecting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (hydrated && pathname === "/" && !location && !locationPromptDismissed) {
      setLocationOpen(true);
    }
  }, [hydrated, pathname, location, locationPromptDismissed, setLocationOpen]);

  const choose = (city: string, source: "detected" | "chosen", label?: string) => {
    setLocation({ city, label, source });
    setLocationOpen(false);
    toast.success(`Showing services in ${city}`);
  };

  const detect = () => {
    setError(null);
    if (!("geolocation" in navigator)) {
      setError("Your browser can't share location — pick a city instead.");
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`,
          );
          const data = (await res.json()) as {
            city?: string;
            locality?: string;
            principalSubdivision?: string;
          };
          const detected =
            data.city || data.locality || data.principalSubdivision || "Your area";
          const match = cities.find((c) => c.toLowerCase() === detected.toLowerCase());
          choose(match ?? detected, "detected", detected);
        } catch {
          setDetecting(false);
          setError("Couldn't read your location — pick a city instead.");
          return;
        }
        setDetecting(false);
      },
      () => {
        setDetecting(false);
        setError("Location permission denied — pick a city instead.");
      },
      { timeout: 10000 },
    );
  };

  return (
    <Dialog open={locationOpen} onOpenChange={(open) => setLocationOpen(open, !open)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-extrabold">
            <MapPin className="size-5 text-primary" /> Where are you looking for services?
          </DialogTitle>
          <DialogDescription>
            We&apos;ll recommend the best businesses near you first. You can change this anytime.
          </DialogDescription>
        </DialogHeader>

        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={detect}
          disabled={detecting}
        >
          {detecting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Navigation className="size-4 text-primary" />
          )}
          {detecting ? "Finding you…" : "Use my current location"}
        </Button>

        {error && <p className="text-xs text-destructive">{error}</p>}

        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Or pick a city</p>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => choose(c, "chosen")}
                className={cn(
                  "rounded-full border border-border px-4 py-1.5 text-sm transition-all hover:border-primary hover:text-primary",
                  location?.city === c && "border-primary bg-primary text-primary-foreground",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
