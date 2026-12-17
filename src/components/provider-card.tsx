import { Link } from "@tanstack/react-router";
import { Heart, MapPin, BadgeCheck, Clock } from "lucide-react";
import { RatingPill } from "@/components/stars";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { availabilityLabel, formatINR, providerGradient, type Provider } from "@/data/mock";
import { useApp } from "@/lib/app-store";

export function ProviderCard({
  provider,
  className,
  onHover,
}: {
  provider: Provider;
  className?: string;
  onHover?: (id: string | null) => void;
}) {
  const { isFavorite, toggleFavorite, openBooking } = useApp();
  const fav = isFavorite(provider.id);

  return (
    <div
      className={cn("surface-card group relative overflow-hidden", className)}
      onMouseEnter={() => onHover?.(provider.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <Link
        to="/provider/$providerId"
        params={{ providerId: provider.id }}
        className="block"
        aria-label={provider.name}
      >
        <div
          className="relative h-40 w-full overflow-hidden"
          style={{ background: providerGradient(provider.hue) }}
        >
          <span className="absolute inset-0 bg-[radial-gradient(120%_100%_at_20%_0%,rgba(255,255,255,0.35),transparent_60%)]" />
          <span className="absolute bottom-3 left-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold">
            {provider.area}
          </span>
          {!provider.live && provider.availability === "today" && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-1 text-xs font-semibold text-success-foreground">
              <Clock size={11} /> Available today
            </span>
          )}
        </div>
      </Link>

      <button
        type="button"
        onClick={() => toggleFavorite(provider.id)}
        aria-label={fav ? "Remove from favourites" : "Save to favourites"}
        aria-pressed={fav}
        className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-background/90 shadow-sm transition-transform hover:scale-110 active:scale-95"
      >
        <Heart className={cn("size-4", fav ? "fill-primary text-primary" : "text-foreground")} />
      </button>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <Link to="/provider/$providerId" params={{ providerId: provider.id }} className="min-w-0">
            <h3 className="flex items-center gap-1.5 truncate text-base font-semibold">
              {provider.name}
              {provider.verified && <BadgeCheck className="size-4 shrink-0 text-primary" />}
            </h3>
          </Link>
          {provider.reviewCount > 0 && <RatingPill value={provider.rating} className="shrink-0" />}
        </div>

        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin size={12} /> {provider.city}
          {!provider.live && ` · ${provider.distanceKm} km away`} ·{" "}
          {provider.reviewCount > 0 ? `${provider.reviewCount.toLocaleString("en-IN")} reviews` : "New"}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {provider.tags.slice(0, 3).map((t) => (
            <span key={t} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground">
              {t}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <div>
            <p className="text-xs text-muted-foreground">{provider.live ? provider.hours : availabilityLabel[provider.availability]}</p>
            <p className="text-sm font-semibold">
              From {formatINR(provider.startingPrice)}
              {provider.startingPrice > 0 && (
                <span className="font-normal text-muted-foreground"> onwards</span>
              )}
            </p>
          </div>
          <Button size="sm" className="h-9 px-4" disabled={provider.services.length === 0} onClick={() => openBooking(provider)}>
            Book
          </Button>
        </div>
      </div>
    </div>
  );
}
