import * as React from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Search, MapPin, ArrowRight, ShieldCheck, Zap, Star, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryBar } from "@/components/category-bar";
import { ProviderCard } from "@/components/provider-card";
import { cities, popularSearches, providers } from "@/data/mock";
import { useApp } from "@/lib/app-store";
import { useApprovedProviders } from "@/lib/live-providers";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Q — Find. Compare. Book. Local services across India" },
      {
        name: "description",
        content:
          "Search salons, clinics, tutors, gyms, home services and more near you. Compare ratings and prices, then book a slot instantly on Q.",
      },
      { property: "og:title", content: "Q — Find. Compare. Book." },
      {
        property: "og:description",
        content: "India's premium marketplace for booking trusted local services.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const navigate = useNavigate();
  const { openAuth, location, hydrated, openLocation, user } = useApp();
  const liveQuery = useApprovedProviders();
  const [q, setQ] = React.useState("");
  const [city, setCity] = React.useState("Chandigarh");

  React.useEffect(() => {
    if (hydrated && location?.city) setCity(location.city);
  }, [hydrated, location?.city]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ to: "/search", search: { q: q || undefined, city } });
  };

  const everyone = React.useMemo(() => [...providers, ...liveQuery.providers], [liveQuery.providers]);
  const inCity = everyone.filter((p) => p.city === city);
  // Copy before sorting: Array.sort mutates, and `providers` is shared module state.
  const popular = [...(inCity.length ? inCity : everyone)]
    .sort((a, b) => b.rating * Math.log(b.reviewCount + 2) - a.rating * Math.log(a.reviewCount + 2))
    .slice(0, 8);

  return (
    <>
      {/* Hero */}
      <section className="hero-mesh relative overflow-hidden border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 md:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-medium backdrop-blur">
              <Zap className="size-3.5 text-primary" /> Verified local businesses across 6 cities
            </span>
            <h1 className="mt-6 text-4xl leading-[1.05] font-extrabold min-[380px]:text-5xl sm:text-6xl md:text-7xl">
              Find. Compare. <span className="text-primary">Book.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              Everything from a hair spa in Sector 17 to a dentist, tutor or AC repair — discovered,
              compared and booked in under a minute.
            </p>

            <form
              onSubmit={submit}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-[var(--shadow-lift)] sm:flex-row"
            >
              <div className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5">
                <Search className="size-4 shrink-0 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Salon, dentist, tutor, AC repair…"
                  aria-label="Service"
                  className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
                />
              </div>
              <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 sm:border-l sm:border-border">
                <MapPin className="size-4 shrink-0 text-muted-foreground" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  aria-label="City"
                  className="w-full bg-transparent text-base outline-none sm:w-32 sm:text-sm"
                >
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <Button type="submit" size="lg" className="sm:px-8">
                Search
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs text-muted-foreground">Popular:</span>
              {popularSearches.map((p) => (
                <Link
                  key={p}
                  to="/search"
                  search={{ q: p, city }}
                  className="rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-medium backdrop-blur transition-colors hover:border-primary hover:text-primary"
                >
                  {p}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-14">
        <div className="mx-auto mb-6 max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold">Browse by category</h2>
          <p className="mt-1 text-sm text-muted-foreground">From salons and clinics to tutors and home repairs.</p>
        </div>
        <CategoryBar />
      </section>

      {/* Popular near you */}
      <section className="py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-bold">
                <TrendingUp className="size-5 text-primary" /> Popular near you
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {inCity.length
                  ? `Highest rated businesses in ${city} right now.`
                  : `No listings in ${city} yet — showing top rated across India.`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={openLocation}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition-colors hover:border-primary"
              >
                <MapPin className="size-3.5 text-primary" /> {city} · Change
              </button>
              <Button variant="outline" onClick={() => navigate({ to: "/search" })}>
                View all <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((p) => (
              <ProviderCard key={p.id} provider={p} />
            ))}
            {liveQuery.isLoading &&
              Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" aria-hidden="true" />)}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="py-16">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:px-6 md:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Verified businesses", body: "Every listing is reviewed by our team before it goes live on Q." },
            { icon: Star, title: "Reviews you can trust", body: "Ratings come only from customers who actually completed a booking." },
            { icon: Zap, title: "Real-time slots", body: "See what's free and lock it in. A slot can never be double-booked." },
          ].map((f) => (
            <div key={f.title} className="surface-card p-6">
              <f.icon className="size-6 text-primary" />
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* List your business */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-ink p-8 text-ink-foreground sm:p-14">
          <span className="absolute -top-24 -right-16 size-72 rounded-full bg-primary/30 blur-3xl" />
          <div className="relative grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="text-3xl font-extrabold sm:text-4xl">
                Own a business? Fill your calendar with Q.
              </h2>
              <p className="mt-4 max-w-md text-sm opacity-80">
                Join the salons, clinics, tutors and home-service pros taking bookings on Q. Free
                to list, quick to set up, and you only pay your own staff.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button size="lg" onClick={() => navigate({ to: "/list-your-business" })}>
                  List your business
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
                  onClick={() => openAuth({ mode: "signin", role: "provider", reason: "Sign in to manage your business" })}
                >
                  {user ? "Open my dashboard" : "Provider sign in"}
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[
                { k: "₹0", v: "to list your business" },
                { k: "48 hrs", v: "typical verification time" },
                { k: "Free", v: "customer reviews & ratings" },
              ].map((s) => (
                <div key={s.k} className="rounded-2xl bg-ink-foreground/10 p-4">
                  <p className="font-display text-2xl font-extrabold">{s.k}</p>
                  <p className="mt-1 text-xs opacity-75">{s.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
