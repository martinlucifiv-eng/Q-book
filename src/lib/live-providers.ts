import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { categories, getProvider, type CategoryId, type Provider, type Service } from "@/data/mock";
import { to12h } from "@/lib/datetime";

/** Row of the public `provider_listings` view (no owner id, no private fields). */
export interface ListingRow {
  id: string | null;
  business_name: string | null;
  category: string | null;
  about: string | null;
  city: string | null;
  area: string | null;
  phone: string | null;
  services: unknown;
  open_days: string[] | null;
  open_time: string | null;
  close_time: string | null;
  avg_rating: number | null;
  review_count: number | null;
}

const hueByCategory: Record<string, number> = {
  beauty: 12,
  healthcare: 200,
  education: 265,
  fitness: 40,
  home: 155,
  automotive: 250,
  events: 330,
  professional: 220,
};

interface RawService {
  name?: unknown;
  price?: unknown;
  duration?: unknown;
}

export function applicationToProvider(row: ListingRow): Provider {
  const raw: RawService[] = Array.isArray(row.services) ? (row.services as RawService[]) : [];
  // Service ids are positional ("s1", "s2" …) and must stay in sync with create_booking in SQL.
  const services: Service[] = raw
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s && typeof s.name === "string" && s.name.trim() !== "")
    .map(({ s, i }) => ({
      id: "s" + (i + 1),
      name: String(s.name),
      duration: Number(s.duration) > 0 ? Number(s.duration) : 45,
      price: Number(s.price) >= 0 ? Number(s.price) : 0,
      description: "",
    }));
  const prices = services.map((s) => s.price);
  const startingPrice = prices.length ? Math.min(...prices) : 0;
  const category = (row.category ?? "professional") as CategoryId;
  const cat = categories.find((c) => c.id === category);
  const area = row.area ?? "";
  const city = row.city ?? "";
  const reviewCount = row.review_count ?? 0;
  return {
    id: row.id ?? "",
    name: row.business_name ?? "Business",
    category,
    tagline: `${cat?.name ?? category} · ${area ? area + ", " : ""}${city}`,
    about: row.about ?? "",
    city,
    area,
    distanceKm: 5,
    rating: reviewCount > 0 ? Number(row.avg_rating ?? 0) : 0,
    reviewCount,
    startingPrice,
    verified: true,
    availability: "this-week",
    tags: ["New on Q"],
    hue: hueByCategory[category] ?? 260,
    services,
    reviews: [],
    hours:
      row.open_time && row.close_time
        ? `${to12h(row.open_time)} – ${to12h(row.close_time)}`
        : "By appointment",
    phone: row.phone ?? "",
    live: true,
    openDays: row.open_days ?? [],
    openTime: row.open_time ?? "09:00",
    closeTime: row.close_time ?? "18:00",
  };
}

const LISTING_COLUMNS =
  "id,business_name,category,about,city,area,phone,services,open_days,open_time,close_time,avg_rating,review_count";

export async function fetchApprovedProviders(): Promise<Provider[]> {
  const { data, error } = await supabase
    .from("provider_listings")
    .select(LISTING_COLUMNS)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).filter((r) => r.id).map((r) => applicationToProvider(r as ListingRow));
}

export async function fetchLiveProvider(id: string): Promise<Provider | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  const { data, error } = await supabase
    .from("provider_listings")
    .select(LISTING_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? applicationToProvider(data as ListingRow) : null;
}

export const liveProvidersKey = ["providers", "live"] as const;

/** Approved businesses submitted through "List your business", merged into listings. */
export function useApprovedProviders() {
  const query = useQuery({
    queryKey: liveProvidersKey,
    queryFn: fetchApprovedProviders,
    staleTime: 60_000,
  });
  return {
    providers: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

/** Demo listing by slug, otherwise a live listing by id. Null when it no longer exists. */
export async function resolveProvider(id: string): Promise<Provider | null> {
  return getProvider(id) ?? (await fetchLiveProvider(id));
}
