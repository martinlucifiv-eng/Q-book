import * as React from "react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Camera, Clock, Heart, MapPin, Phone, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars, RatingPill } from "@/components/stars";
import { cn } from "@/lib/utils";
import { availabilityLabel, formatINR, providerGradient, type Provider } from "@/data/mock";
import { useApp } from "@/lib/app-store";
import { fetchProviderReviews, type ReviewRow } from "@/lib/api";
import { resolveProvider } from "@/lib/live-providers";

export const Route = createFileRoute("/provider/$providerId")({
  loader: async ({ params, context }) => {
    const provider = await context.queryClient.fetchQuery({
      queryKey: ["provider", params.providerId],
      queryFn: () => resolveProvider(params.providerId),
      staleTime: 60_000,
    });
    if (!provider) throw notFound();
    return { provider };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Provider not found — Q" }, { name: "robots", content: "noindex" }] };
    }
    const p = loaderData.provider;
    const title = `${p.name} — ${p.area ? p.area + ", " : ""}${p.city} | Book on Q`;
    const description = `${p.tagline}.${p.reviewCount > 0 ? ` Rated ${p.rating}/5 from ${p.reviewCount} reviews.` : ""} Services from ${formatINR(p.startingPrice)}. Book a slot on Q.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-4 py-28 text-center">
      <h1 className="text-2xl font-bold">We couldn&apos;t find that business</h1>
      <p className="mt-2 text-sm text-muted-foreground">It may have been removed or the link is incorrect.</p>
      <Button className="mt-6" asChild>
        <a href="/search">Browse services</a>
      </Button>
    </div>
  ),
  component: ProviderProfile,
});

const avg = (nums: (number | null)[]) => {
  const v = nums.filter((n): n is number => typeof n === "number");
  return v.length ? v.reduce((s, n) => s + n, 0) / v.length : 0;
};

function ProviderProfile() {
  const { provider } = Route.useLoaderData();
  const { openBooking, toggleFavorite, isFavorite, user } = useApp();
  const fav = isFavorite(provider.id);

  const reviewsQuery = useQuery({
    queryKey: ["reviews", provider.id],
    queryFn: () => fetchProviderReviews(provider.id),
    staleTime: 30_000,
  });
  const dbReviews = reviewsQuery.data ?? [];

  const summary = React.useMemo(() => buildSummary(provider, dbReviews), [provider, dbReviews]);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: provider.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return; // user closed the share sheet
      toast.error("Couldn't copy the link. You can copy it from the address bar.");
    }
  };

  const book = (serviceId?: string) => openBooking(provider, serviceId);

  return (
    <div>
      <div className="relative h-44 w-full sm:h-72" style={{ background: providerGradient(provider.hue) }}>
        <span className="absolute inset-0 bg-[radial-gradient(120%_100%_at_20%_0%,rgba(255,255,255,0.35),transparent_60%)]" />
        {!provider.live && (
          <span className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1.5 text-xs font-medium">
            <Camera className="size-3.5" /> 24 photos
          </span>
        )}
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="surface-card relative -mt-14 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold sm:text-3xl">
                {provider.name}
                {provider.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                    <BadgeCheck className="size-3.5" /> Verified
                  </span>
                )}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">{provider.tagline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                {summary.count > 0 ? (
                  <span className="flex items-center gap-1.5">
                    <RatingPill value={summary.rating} /> {summary.count.toLocaleString("en-IN")} review{summary.count === 1 ? "" : "s"}
                  </span>
                ) : (
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium">New on Q</span>
                )}
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} /> {provider.area ? `${provider.area}, ` : ""}
                  {provider.city}
                  {!provider.live && ` · ${provider.distanceKm} km`}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={14} /> {provider.hours}
                </span>
                {provider.phone && (
                  <a href={`tel:${provider.phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 hover:text-foreground hover:underline">
                    <Phone size={14} /> {provider.phone}
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => toggleFavorite(provider.id)} aria-label={fav ? "Remove from saved" : "Save provider"} aria-pressed={fav}>
                <Heart className={cn("size-4", fav && "fill-primary text-primary")} />
              </Button>
              <Button variant="outline" size="icon" aria-label="Share" onClick={() => void share()}>
                <Share2 className="size-4" />
              </Button>
              <Button size="lg" disabled={provider.services.length === 0} onClick={() => book()}>
                Book now
              </Button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
            {!provider.live && (
              <span className="rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success">
                {availabilityLabel[provider.availability]}
              </span>
            )}
            {provider.tags.map((t) => (
              <span key={t} className="rounded-full bg-secondary px-3 py-1 text-xs">
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-8">
            {!provider.live && (
              <section>
                <h2 className="text-xl font-bold">Gallery</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="aspect-4/3 rounded-xl" style={{ background: providerGradient((provider.hue + i * 24) % 360) }} aria-hidden="true" />
                  ))}
                </div>
              </section>
            )}

            {provider.about && (
              <section>
                <h2 className="text-xl font-bold">About</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{provider.about}</p>
              </section>
            )}

            <section>
              <h2 className="text-xl font-bold">Services</h2>
              <div className="mt-4 space-y-3">
                {provider.services.length === 0 && (
                  <p className="surface-card p-6 text-sm text-muted-foreground">This business hasn&apos;t listed services yet.</p>
                )}
                {provider.services.map((s) => (
                  <div key={s.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="min-w-0">
                      <p className="font-semibold">{s.name}</p>
                      {s.description && <p className="mt-0.5 text-sm text-muted-foreground">{s.description}</p>}
                      <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock size={11} /> {s.duration} min
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold">{formatINR(s.price)}</span>
                      <Button size="sm" onClick={() => book(s.id)} aria-label={`Book ${s.name}`}>
                        Book
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <ReviewsSection provider={provider} reviews={dbReviews} loading={reviewsQuery.isLoading} summary={summary} />
          </div>

          <aside>
            <div className="surface-card top-24 p-5 lg:sticky">
              <p className="text-sm text-muted-foreground">Starting from</p>
              <p className="font-display text-3xl font-extrabold">{formatINR(provider.startingPrice)}</p>
              {!provider.live && <p className="mt-1 text-xs text-success">{availabilityLabel[provider.availability]}</p>}
              <Button className="mt-4 w-full" size="lg" disabled={provider.services.length === 0} onClick={() => book()}>
                Book an appointment
              </Button>
              <Button variant="outline" className="mt-2 w-full" onClick={() => toggleFavorite(provider.id)}>
                <Heart className={cn("size-4", fav && "fill-primary text-primary")} />
                {fav ? "Saved" : user ? "Save for later" : "Sign in to save"}
              </Button>
              <div className="mt-5 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <p>Free cancellation until your slot starts.</p>
                <p>Pay directly at the venue. No prepayment needed.</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

interface Summary {
  rating: number;
  count: number;
  /** Percent of reviews per star, 5→1. Only available when we have real review rows. */
  breakdown: { star: number; pct: number }[] | null;
  criteria: { label: string; value: number }[] | null;
}

function buildSummary(provider: Provider, rows: ReviewRow[]): Summary {
  if (rows.length === 0) {
    // Demo listings keep their showcase figures; live listings with no reviews show none.
    if (provider.live) return { rating: 0, count: 0, breakdown: null, criteria: null };
    return {
      rating: provider.rating,
      count: provider.reviewCount,
      breakdown: [5, 4, 3, 2, 1].map((star, i) => ({ star, pct: [72, 19, 5, 3, 1][i] ?? 0 })),
      criteria: [
        { label: "Punctuality", value: 4.8 },
        { label: "Quality of work", value: 4.9 },
        { label: "Value for money", value: 4.6 },
      ],
    };
  }
  const base = provider.live ? 0 : provider.reviewCount;
  const count = base + rows.length;
  const rating = provider.live ? avg(rows.map((r) => r.rating)) : (provider.rating * base + rows.reduce((s, r) => s + r.rating, 0)) / count;
  return {
    rating: Math.round(rating * 10) / 10,
    count,
    breakdown: [5, 4, 3, 2, 1].map((star) => ({
      star,
      pct: Math.round((rows.filter((r) => r.rating === star).length / rows.length) * 100),
    })),
    criteria: [
      { label: "Punctuality", value: avg(rows.map((r) => r.punctuality)) },
      { label: "Quality of work", value: avg(rows.map((r) => r.quality)) },
      { label: "Value for money", value: avg(rows.map((r) => r.value)) },
    ].filter((c) => c.value > 0),
  };
}

function ReviewsSection({
  provider,
  reviews,
  loading,
  summary,
}: {
  provider: Provider;
  reviews: ReviewRow[];
  loading: boolean;
  summary: Summary;
}) {
  return (
    <section>
      <h2 className="text-xl font-bold">Reviews</h2>
      {loading && <Skeleton className="mt-4 h-32 w-full rounded-2xl" />}
      {!loading && summary.count === 0 && (
        <div className="surface-card mt-4 p-8 text-center text-sm text-muted-foreground">
          No reviews yet. Reviews appear after customers complete a booking.
        </div>
      )}
      {summary.count > 0 && (
        <>
          <div className="surface-card mt-4 grid gap-6 p-5 sm:grid-cols-[200px_minmax(0,1fr)] sm:p-6">
            <div className="text-center sm:text-left">
              <p className="font-display text-5xl font-extrabold">{summary.rating.toFixed(1)}</p>
              <Stars value={summary.rating} className="mt-2" />
              <p className="mt-1 text-xs text-muted-foreground">{summary.count.toLocaleString("en-IN")} verified reviews</p>
            </div>
            {summary.breakdown && (
              <div className="space-y-2">
                {summary.breakdown.map((b) => (
                  <div key={b.star} className="flex items-center gap-3">
                    <span className="w-6 text-xs text-muted-foreground">{b.star}★</span>
                    <Progress value={b.pct} className="h-2 flex-1" aria-label={`${b.star} star reviews`} />
                    <span className="w-9 text-right text-xs text-muted-foreground">{b.pct}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {summary.criteria && summary.criteria.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {summary.criteria.map((c) => (
                <div key={c.label} className="flex items-center justify-between rounded-xl border border-border bg-card p-3 text-sm">
                  <span className="text-muted-foreground">{c.label}</span>
                  <span className="flex items-center gap-2 font-semibold">
                    <Stars value={c.value} size={12} /> {c.value.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <div className="mt-6 space-y-4">
        {reviews.map((r) => (
          <ReviewCard key={r.id} name={r.author_name} date={new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} rating={r.rating} text={r.body ?? ""} />
        ))}
        {!provider.live &&
          provider.reviews.map((r) => <ReviewCard key={r.id} name={r.author} date={r.date} rating={r.rating} text={r.text} />)}
      </div>
    </section>
  );
}

function ReviewCard({ name, date, rating, text }: { name: string; date: string; rating: number; text: string }) {
  return (
    <div className="surface-card p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-secondary text-sm font-bold" aria-hidden="true">
          {name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
        </span>
        <div>
          <p className="text-sm font-semibold">{name}</p>
          <p className="text-xs text-muted-foreground">{date}</p>
        </div>
        <Stars value={rating} className="ml-auto" />
      </div>
      {text && <p className="mt-3 text-sm text-muted-foreground">{text}</p>}
    </div>
  );
}
