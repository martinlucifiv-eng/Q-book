import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search as SearchIcon, MapPin, SlidersHorizontal, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProviderCard } from "@/components/provider-card";
import { cn } from "@/lib/utils";
import { useApprovedProviders } from "@/lib/live-providers";
import { useVisibleCategories } from "@/lib/categories";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/lib/app-store";
import { cities, providers, formatINR, popularSearches, type CategoryId } from "@/data/mock";

type SearchParams = {
  q?: string | undefined;
  city?: string | undefined;
  category?: string | undefined;
};

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
    city: typeof search["city"] === "string" ? search["city"] : undefined,
    category: typeof search["category"] === "string" ? search["category"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Search local services near you — Q" },
      {
        name: "description",
        content:
          "Filter salons, clinics, tutors, gyms and home services by rating, price, distance and availability. Compare and book on Q.",
      },
      { property: "og:title", content: "Search local services near you — Q" },
      {
        property: "og:description",
        content: "Compare providers by rating, price and distance, then book instantly.",
      },
    ],
  }),
  component: SearchPage,
});

type Sort = "recommended" | "rating" | "distance" | "price";

function SearchPage() {
  const params = Route.useSearch();
  const navigate = useNavigate();
  const { location: savedLocation, hydrated } = useApp();
  const liveQuery = useApprovedProviders();
  const categories = useVisibleCategories();
  const all = React.useMemo(
    () => [...providers, ...liveQuery.providers].filter((p) => categories.some((c) => c.id === p.category)),
    [liveQuery.providers, categories],
  );

  const [q, setQ] = React.useState(params.q ?? "");
  const [city, setCity] = React.useState(params.city ?? "All cities");
  const [category, setCategory] = React.useState<string>(params.category ?? "all");
  const [minRating, setMinRating] = React.useState(0);
  const [maxPrice, setMaxPrice] = React.useState(25000);
  const [maxDistance, setMaxDistance] = React.useState(10);
  const [todayOnly, setTodayOnly] = React.useState(false);
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);
  const [sort, setSort] = React.useState<Sort>("recommended");
  const [hovered, setHovered] = React.useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  React.useEffect(() => {
    setQ(params.q ?? "");
    setCity(params.city ?? (hydrated && savedLocation?.city ? savedLocation.city : "All cities"));
    setCategory(params.category ?? "all");
  }, [params.q, params.city, params.category, hydrated, savedLocation?.city]);

  const results = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = all.filter((p) => {
      if (category !== "all" && p.category !== (category as CategoryId)) return false;
      if (city !== "All cities" && p.city !== city) return false;
      if (p.rating < minRating) return false;
      if (p.startingPrice > maxPrice) return false;
      if (p.distanceKm > maxDistance) return false;
      if (todayOnly && p.availability !== "today") return false;
      if (verifiedOnly && !p.verified) return false;
      if (needle) {
        const hay = [p.name, p.tagline, p.area, p.city, p.about, ...p.tags, ...p.services.map((s) => s.name)]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(needle)) {
          const words = needle.split(/\s+/).filter((w) => w.length > 3);
          if (!words.some((w) => hay.includes(w))) return false;
        }
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sort === "rating") return b.rating - a.rating;
      if (sort === "distance") return a.distanceKm - b.distanceKm;
      if (sort === "price") return a.startingPrice - b.startingPrice;
      return b.rating * Math.log(b.reviewCount + 1) - a.rating * Math.log(a.reviewCount + 1);
    });
    return list;
  }, [all, q, city, category, minRating, maxPrice, maxDistance, todayOnly, verifiedOnly, sort]);

  const applySearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      to: "/search",
      search: { q: q || undefined, city: city === "All cities" ? undefined : city, category: category === "all" ? undefined : category },
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Search bar */}
      <form
        onSubmit={applySearch}
        className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-[var(--shadow-soft)] sm:flex-row"
      >
        <div className="flex flex-1 items-center gap-2 px-3 py-2.5">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search services or businesses"
            aria-label="Search"
            className="w-full bg-transparent text-base outline-none sm:text-sm"
          />
        </div>
        <div className="flex items-center gap-2 px-3 py-2.5 sm:border-l sm:border-border">
          <MapPin className="size-4 shrink-0 text-muted-foreground" />
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="City"
            className="w-full bg-transparent text-base outline-none sm:w-36 sm:text-sm"
          >
            <option>All cities</option>
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <Button type="submit">Search</Button>
      </form>

      {/* Category pills */}
      <div className="mt-5 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Pill active={category === "all"} onClick={() => setCategory("all")}>
          All
        </Pill>
        {categories.map((c) => (
          <Pill key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
            {c.name}
          </Pill>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)_340px]">
        {/* Filters */}
        <aside className={cn("lg:block", filtersOpen ? "block" : "hidden")}>
          <div className="surface-card sticky top-24 space-y-6 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="size-4" /> Filters
            </h2>

            <FilterBlock label={`Minimum rating: ${minRating.toFixed(1)}+`}>
              <Slider value={[minRating]} min={0} max={5} step={0.5} onValueChange={(v) => setMinRating(v[0] ?? 0)} />
            </FilterBlock>

            <FilterBlock label={`Starting price up to ${formatINR(maxPrice)}`}>
              <Slider value={[maxPrice]} min={0} max={25000} step={500} onValueChange={(v) => setMaxPrice(v[0] ?? 0)} />
            </FilterBlock>

            <FilterBlock label={`Within ${maxDistance} km`}>
              <Slider value={[maxDistance]} min={1} max={10} step={1} onValueChange={(v) => setMaxDistance(v[0] ?? 1)} />
            </FilterBlock>

            <div className="space-y-3 border-t border-border pt-4">
              <CheckRow id="today" label="Available today" checked={todayOnly} onChange={setTodayOnly} />
              <CheckRow id="verified" label="Verified only" checked={verifiedOnly} onChange={setVerifiedOnly} />
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                setMinRating(0);
                setMaxPrice(25000);
                setMaxDistance(10);
                setTodayOnly(false);
                setVerifiedOnly(false);
              }}
            >
              Reset filters
            </Button>
          </div>
        </aside>

        {/* Results */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{results.length}</span> provider{results.length === 1 ? "" : "s"} found
              {city !== "All cities" ? ` in ${city}` : ""}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="lg:hidden"
                onClick={() => setFiltersOpen((v) => !v)}
              >
                <SlidersHorizontal className="size-4" /> Filters
              </Button>
              <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
                <SelectTrigger className="w-44" aria-label="Sort by">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recommended">Recommended</SelectItem>
                  <SelectItem value="rating">Top rated</SelectItem>
                  <SelectItem value="distance">Nearest</SelectItem>
                  <SelectItem value="price">Lowest price</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {liveQuery.isError && (
            <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm">
              <span className="flex-1">We couldn&apos;t load every business. Some results may be missing.</span>
              <Button size="sm" variant="outline" onClick={() => void liveQuery.refetch()}>
                Retry
              </Button>
            </div>
          )}

          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {results.map((p) => (
              <ProviderCard key={p.id} provider={p} onHover={setHovered} />
            ))}
            {liveQuery.isLoading &&
              Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" aria-hidden="true" />)}
          </div>

          {results.length === 0 && !liveQuery.isLoading && (
            <div className="surface-card mt-4 p-8 text-center sm:p-10">
              <p className="font-semibold">No providers match your search</p>
              <p className="mt-1 text-sm text-muted-foreground">Try a broader search, another city, or clear your filters.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQ("");
                    setCategory("all");
                    setCity("All cities");
                    setMinRating(0);
                    setMaxPrice(25000);
                    setMaxDistance(10);
                    setTodayOnly(false);
                    setVerifiedOnly(false);
                    navigate({ to: "/search", search: {} });
                  }}
                >
                  Clear everything
                </Button>
              </div>
              <p className="mt-5 text-xs text-muted-foreground">Popular searches</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {popularSearches.slice(0, 4).map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="rounded-full border border-border px-3 py-1 text-xs transition-colors hover:border-primary hover:text-primary"
                    onClick={() => navigate({ to: "/search", search: { q: term } })}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Map panel */}
        <aside className="hidden lg:block">
          <div className="surface-card sticky top-24 overflow-hidden p-0">
            <div className="relative h-[520px] bg-[linear-gradient(0deg,transparent_24%,oklch(0.9_0.01_60)_25%,oklch(0.9_0.01_60)_26%,transparent_27%,transparent_74%,oklch(0.9_0.01_60)_75%,oklch(0.9_0.01_60)_76%,transparent_77%),linear-gradient(90deg,transparent_24%,oklch(0.9_0.01_60)_25%,oklch(0.9_0.01_60)_26%,transparent_27%,transparent_74%,oklch(0.9_0.01_60)_75%,oklch(0.9_0.01_60)_76%,transparent_77%)] bg-surface bg-[length:48px_48px]">
              {results.slice(0, 9).map((p, i) => (
                <span
                  key={p.id}
                  className={cn(
                    "absolute -translate-x-1/2 -translate-y-full rounded-full px-2.5 py-1 text-xs font-bold shadow-[var(--shadow-soft)] transition-all",
                    hovered === p.id
                      ? "z-10 scale-110 bg-primary text-primary-foreground"
                      : "bg-card text-foreground",
                  )}
                  style={{
                    left: `${18 + ((i * 29) % 68)}%`,
                    top: `${20 + ((i * 37) % 62)}%`,
                  }}
                >
                  {formatINR(p.startingPrice)}
                </span>
              ))}
              <div className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-medium shadow-[var(--shadow-soft)]">
                <Navigation className="size-3.5 text-primary" /> Map preview
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "min-h-10 shrink-0 rounded-full border border-border px-4 py-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary",
      )}
    >
      {children}
    </button>
  );
}

function FilterBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function CheckRow({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <Label htmlFor={id} className="text-sm font-normal">
        {label}
      </Label>
    </div>
  );
}
