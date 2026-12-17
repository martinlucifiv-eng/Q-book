# Q — Service Booking Marketplace

A premium, Zomato-style marketplace for booking local services, built as a fully interactive front-end experience with rich mock data for Indian cities (₹, Chandigarh / Delhi / Bangalore).

## Design direction

- Clean startup aesthetic: generous whitespace, soft shadows, rounded cards, smooth hover/press transitions.
- Warm accent (deep coral/red) against near-white surfaces, with a compact geometric "Q" mark.
- Distinct display font for headings + a neutral, highly legible body font.
- Fully responsive: desktop top nav, mobile slide-in menu and bottom-sheet style dialogs.

## Pages

1. **Landing** — Hero "Find. Compare. Book." with service + location search and popular tags; category bar (Beauty, Healthcare, Education, Fitness, Home Services, Automotive, Events, Professional); "Popular near you" provider grid with rating, distance, starting price, availability tag, favourite toggle; "List your business" recruitment section.
2. **Search & Discovery** — query + location, category pills, filters for rating / price / distance / availability, sorting (Recommended, Top Rated, Nearest, Lowest Price), result cards, and a static illustrated map panel on desktop with pins that highlight on card hover.
3. **Provider Profile** — cover image + gallery, provider info with verified badge, rating breakdown by criterion, review list, services list with per-service "Book" buttons.
4. **Customer Dashboard** — upcoming and past bookings, reschedule and cancel flows, multi-criterion "Leave a Review" modal, saved favourites.
5. **Provider Dashboard** — stats (bookings, revenue, rating), appointment schedule manager, service catalogue editing, availability settings, reviews, and analytics charts.
6. **Provider Onboarding** — multi-step "List Your Business" wizard (business info → category & services → location & hours → review & submit).
7. **Admin Panel** — platform stats, provider verification approvals, booking records, category management.

## Interactive booking flow

A multi-step dialog (drawer on mobile): choose service → choose date → choose available time slot → review & confirm → animated confirmation with "View my bookings".

## Auth

Sign in / sign up modal with a Customer / Provider toggle. Session is simulated in app state so dashboards and role-specific nav work end to end.

## Technical notes

- TanStack Start file routes: `/`, `/search`, `/provider/$id`, `/dashboard`, `/provider-dashboard`, `/list-your-business`, `/admin`; each with its own head() metadata.
- Design tokens (colors, shadows, gradients, radii) defined in `src/styles.css`; shadcn components restyled through variants — no hardcoded color classes.
- Mock data modules under `src/data/` (providers, services, bookings, reviews, categories, cities) shared across pages.
- Client state (auth role, favourites, bookings) in a React context with localStorage persistence, read after hydration to avoid SSR mismatches.
- Recharts for provider analytics; Motion for step transitions and the confirmation moment.
- No backend in this pass — all data is realistic mock data. Real accounts, payments, and persistence across devices would need Lovable Cloud added later.

## Build order

1. Design tokens, fonts, brand mark, app shell + responsive nav, mock data layer.
2. Landing page.
3. Search & discovery, provider profile.
4. Booking flow dialog + auth modal.
5. Customer dashboard, provider dashboard, onboarding wizard, admin panel.
