# Q: Your Service Concierge

Build Q, a modern, premium service-booking marketplace ("Zomato for services").

Core Features & Pages:
1. Branding & Design:
   - Clean, startup aesthetic (Airbnb / Linear / Zomato inspired), modern typography, subtle shadows, smooth transitions, responsive desktop & mobile nav with a clean "Q" brand identity.
2. Landing Page:
   - Hero: "Find. Compare. Book." with search bar (service + location) and popular search tags.
   - Category bar: Beauty, Healthcare, Education, Fitness, Home Services, Automotive, Events, Professional Services.
   - "Popular near you" provider grid with ratings, distance, starting price, availability tags, favorite toggles.
   - "List your business" provider recruitment CTA section.
3. Search & Discovery Page:
   - Search query + location filters, category pills, rating, price, distance, availability filters, sorting (Recommended, Top Rated, Nearest, Lowest Price).
   - Provider cards + interactive desktop map panel preview.
4. Provider Profile Page:
   - Cover & gallery, provider info, verified badge, reviews breakdown.
   - Interactive services list with direct "Book" buttons.
5. Interactive Booking Flow:
   - Multi-step booking modal/drawer: Select service -> Select date -> Select available time slot -> Review & confirm -> Delightful confirmation screen with action to view bookings.
6. Dashboards & Roles:
   - Customer Dashboard: Upcoming and past bookings, reschedule/cancel flows, "Leave a Review" modal with multi-criterion rating, saved favorites.
   - Provider Dashboard: Stats overview (bookings, revenue, rating), appointment schedule manager, service catalogue management, availability settings, reviews, and analytics charts.
   - Provider Onboarding: Multi-step "List Your Business" registration wizard.
   - Admin Panel: Overview of platform stats, provider verification approvals, booking records, and category management.
7. Auth & Realistic Data:
   - Sign in / Sign up modal with "Continue as Customer" vs "Continue as Provider" toggles.
   - Rich, realistic mock data for Indian cities/context (₹ currency, Chandigarh/Delhi/Bangalore sample locations, diverse service categories and providers).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://book-q-services.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/184019c6-88b7-4452-9f08-552140b9f7fa).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
