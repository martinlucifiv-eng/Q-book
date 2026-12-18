import * as React from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Search, LogOut, LayoutDashboard, Heart, Shield } from "lucide-react";
import { BrandLockup } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApp } from "@/lib/app-store";

const navLinks = [
  { to: "/search", label: "Explore" },
  { to: "/list-your-business", label: "For business" },
] as const;

export function SiteHeader() {
  const { user, authReady, openAuth, signOut } = useApp();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const dashboardPath = user?.role === "provider" ? "/provider-dashboard" : "/dashboard";

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="transition-opacity hover:opacity-80">
          <BrandLockup />
        </Link>

        <nav className="ml-6 hidden items-center gap-1 md:flex">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "text-foreground bg-secondary" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:inline-flex"
            onClick={() => navigate({ to: "/search" })}
            aria-label="Search services"
          >
            <Search className="size-4" />
          </Button>

          {!authReady ? (
            <span className="size-9 animate-pulse rounded-full bg-secondary" aria-hidden="true" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="h-10 gap-2 rounded-full pr-3 pl-1.5" aria-label="Account menu">
                  <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-24 truncate text-sm sm:inline">{user.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{user.isAdmin ? "Admin" : user.role} account</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate({ to: "/dashboard" })}>
                  <LayoutDashboard className="size-4" /> My bookings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate({ to: "/dashboard" })}>
                  <Heart className="size-4" /> Saved
                </DropdownMenuItem>
                {user.isProvider && (
                  <DropdownMenuItem onClick={() => navigate({ to: "/provider-dashboard" })}>
                    <LayoutDashboard className="size-4" /> Business panel
                  </DropdownMenuItem>
                )}
                {user.isAdmin && (
                  <DropdownMenuItem onClick={() => navigate({ to: "/admin" })}>
                    <Shield className="size-4" /> Admin panel
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { void signOut(); navigate({ to: "/" }); }}>
                  <LogOut className="size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" className="hidden sm:inline-flex" onClick={() => openAuth("customer")}>
                Sign in
              </Button>
              <Button onClick={() => navigate({ to: "/list-your-business" })} className="hidden sm:inline-flex">
                List your business
              </Button>
            </>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="size-10 md:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle className="text-left">
                  <BrandLockup />
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-1 px-4">
                {navLinks.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-secondary"
                  >
                    {l.label}
                  </Link>
                ))}
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-secondary"
                >
                  Dashboard
                </Link>
                <div className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2">
                  <ThemeToggle />
                  <span className="text-sm font-medium text-muted-foreground">Dark mode</span>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  {user ? (
                    <Button variant="outline" onClick={() => { void signOut(); setMobileOpen(false); navigate({ to: "/" }); }}>
                      Sign out
                    </Button>
                  ) : (
                    <>
                      <Button variant="outline" onClick={() => { openAuth("customer"); setMobileOpen(false); }}>
                        Sign in
                      </Button>
                      <Button onClick={() => { navigate({ to: "/list-your-business" }); setMobileOpen(false); }}>
                        List your business
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

const legalLinks = [
  { to: "/terms", label: "Terms of Service" },
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/cancellation-refund-policy", label: "Cancellations & refunds" },
  { to: "/provider-terms", label: "Provider Terms" },
  { to: "/community-guidelines", label: "Community guidelines" },
  { to: "/cookie-policy", label: "Cookie Policy" },
  { to: "/contact", label: "Contact & grievances" },
  { to: "/help", label: "Help / FAQ" },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-5">
        <div>
          <BrandLockup />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            India&apos;s service marketplace. Discover trusted local businesses, compare real
            reviews and book in seconds.
          </p>
        </div>
        <FooterCol
          title="Discover"
          items={["Beauty & spa", "Healthcare", "Home services", "Fitness"]}
        />
        <FooterCol title="For business" items={["List your business", "Pricing", "Partner support", "Success stories"]} />
        <FooterCol title="Company" items={["About Q", "Careers"]} />
        <div>
          <h4 className="text-sm font-semibold">Legal &amp; support</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            {legalLinks.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="inline-flex min-h-6 items-center transition-colors hover:text-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("q:open-cookie-settings"))}
                className="inline-flex min-h-6 items-center text-left transition-colors hover:text-foreground"
              >
                Cookie settings
              </button>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Q Technologies Pvt. Ltd. · Chandigarh · Bangalore
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-sm font-semibold">{title}</h4>
      <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
        {items.map((i) => (
          <li key={i} className="cursor-pointer transition-colors hover:text-foreground">
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}
