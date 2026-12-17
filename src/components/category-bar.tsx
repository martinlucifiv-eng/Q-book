import { Link } from "@tanstack/react-router";
import {
  Scissors,
  Stethoscope,
  GraduationCap,
  Dumbbell,
  Wrench,
  Car,
  PartyPopper,
  Briefcase,
  type LucideIcon,
} from "lucide-react";
import { providers } from "@/data/mock";
import { useVisibleCategories } from "@/lib/categories";
import { useApprovedProviders } from "@/lib/live-providers";

const icons: Record<string, LucideIcon> = {
  Scissors,
  Stethoscope,
  GraduationCap,
  Dumbbell,
  Wrench,
  Car,
  PartyPopper,
  Briefcase,
};

export function CategoryBar() {
  const categories = useVisibleCategories();
  const live = useApprovedProviders().providers;
  const countFor = (id: string) =>
    providers.filter((p) => p.category === id).length + live.filter((p) => p.category === id).length;
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid grid-cols-2 gap-3 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-8">
        {categories.map((c) => {
          const Icon = icons[c.icon] ?? Scissors;
          return (
            <Link
              key={c.id}
              to="/search"
              search={{ category: c.id }}
              className="surface-card group flex flex-col items-center gap-2 p-4 text-center hover:-translate-y-0.5"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" />
              </span>
              <span className="text-sm font-semibold">{c.name}</span>
              <span className="text-[11px] text-muted-foreground">{countFor(c.id)} listed</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
