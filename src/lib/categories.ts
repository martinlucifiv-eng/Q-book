import { useQuery } from "@tanstack/react-query";
import { categories, type Category } from "@/data/mock";
import { fetchCategorySettings } from "@/lib/api";

/** Categories the admin has not hidden. Falls back to all of them if settings can't be loaded. */
export function useVisibleCategories(): Category[] {
  const { data } = useQuery({
    queryKey: ["category-settings"],
    queryFn: fetchCategorySettings,
    staleTime: 5 * 60_000,
  });
  return categories.filter((c) => data?.[c.id] !== false);
}
