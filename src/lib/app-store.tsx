import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Session } from "@supabase/supabase-js";
import type { Provider } from "@/data/mock";
import { providers } from "@/data/mock";
import { supabase } from "@/integrations/supabase/client";
import { addFavorite, errorMessage, fetchFavorites, removeFavorite } from "@/lib/api";
import { formatDateLong } from "@/lib/datetime";
import { safeRedirectPath } from "@/lib/validation";

export type Role = "customer" | "provider";

export interface UserLocation {
  city: string;
  label?: string | undefined;
  source: "detected" | "chosen";
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  emailConfirmed: boolean;
  role: Role;
  isAdmin: boolean;
  isProvider: boolean;
}

export interface AuthRequest {
  /** Which tab to open first. Defaults to sign-in. */
  mode?: "signin" | "signup";
  /** Pre-selects the account type on the sign-up tab. */
  role?: Role;
  /** One line shown at the top of the dialog: "Sign in to book Lumière Salon". */
  reason?: string;
  /** Runs once, right after a successful sign-in/sign-up in this tab. */
  onSuccess?: () => void;
  /** Path to navigate to after success (kept across email verification). */
  redirectTo?: string;
}

interface AuthState {
  open: boolean;
  mode: "signin" | "signup";
  role: Role;
  reason?: string | undefined;
}

interface PersistedState {
  location: UserLocation | null;
  locationPromptDismissed: boolean;
}

interface AppContextValue extends PersistedState {
  hydrated: boolean;
  user: User | null;
  authReady: boolean;
  favorites: string[];
  becomeProvider: () => Promise<void>;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  setLocation: (loc: UserLocation) => void;
  locationOpen: boolean;
  setLocationOpen: (open: boolean, dismissed?: boolean) => void;
  openLocation: () => void;
  openAuth: (opts?: Role | AuthRequest) => void;
  /** Runs `action` now if signed in, otherwise opens sign-in and runs it after success. */
  requireAuth: (action: () => void, opts?: Omit<AuthRequest, "onSuccess">) => void;
  /** Called by the auth dialog after a successful sign-in/sign-up. Returns a saved redirect, if any. */
  completeAuth: () => string | undefined;
  openBooking: (provider: Provider, serviceId?: string) => void;
  authState: AuthState;
  setAuthOpen: (open: boolean) => void;
  bookingState: { open: boolean; provider: Provider | null; serviceId?: string | undefined };
  setBookingOpen: (open: boolean) => void;
}

const STORAGE_KEY = "q-marketplace-state-v2";
const LEGACY_STORAGE_KEY = "q-marketplace-state-v1";
const REDIRECT_KEY = "q-post-auth-redirect";

const defaultState: PersistedState = { location: null, locationPromptDismissed: false };

const AppContext = React.createContext<AppContextValue | null>(null);

async function loadRoles(userId: string): Promise<{ roles: string[]; failed: boolean }> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error) return { roles: [], failed: true };
  return { roles: (data ?? []).map((r) => r.role), failed: false };
}

function buildUser(session: Session, roles: string[]): User {
  const u = session.user;
  const meta = (u.user_metadata ?? {}) as { name?: string; phone?: string };
  const isProvider = roles.includes("provider");
  return {
    id: u.id,
    email: u.email ?? "",
    name: meta.name?.trim() || (u.email ?? "You").split("@")[0] || "You",
    phone: meta.phone ?? "",
    emailConfirmed: Boolean(u.email_confirmed_at),
    role: isProvider ? "provider" : "customer",
    isAdmin: roles.includes("admin"),
    isProvider,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = React.useState<PersistedState>(defaultState);
  const [hydrated, setHydrated] = React.useState(false);
  const [authState, setAuthState] = React.useState<AuthState>({ open: false, mode: "signin", role: "customer" });
  const [bookingState, setBookingState] = React.useState<{
    open: boolean;
    provider: Provider | null;
    serviceId?: string | undefined;
  }>({ open: false, provider: null });
  const [locationOpen, setLocationOpenState] = React.useState(false);
  const [user, setUser] = React.useState<User | null>(null);
  const [authReady, setAuthReady] = React.useState(false);

  // Mutable bits that must not trigger renders.
  const pendingActionRef = React.useRef<(() => void) | null>(null);
  const userIdRef = React.useRef<string | null>(null);
  const syncCounter = React.useRef(0);
  const signingOutRef = React.useRef(false);
  const queuedBookingRef = React.useRef<{ provider: Provider; serviceId?: string | undefined } | null>(null);

  /** Single place that turns a Supabase session into app state. Stale responses are dropped. */
  const syncSession = React.useCallback(
    async (session: Session | null) => {
      const ticket = ++syncCounter.current;
      if (!session) {
        const hadUser = userIdRef.current !== null;
        userIdRef.current = null;
        setUser(null);
        setAuthReady(true);
        if (hadUser) {
          queryClient.removeQueries({ queryKey: ["me"] });
          if (!signingOutRef.current) toast.message("Your session ended. Please sign in again.");
        }
        signingOutRef.current = false;
        return;
      }
      const { roles, failed } = await loadRoles(session.user.id);
      if (ticket !== syncCounter.current) return; // a newer sync superseded this one
      setUser((prev) => {
        // If the roles query failed transiently, keep what we knew instead of demoting the user.
        const known =
          failed && prev && prev.id === session.user.id
            ? [...(prev.isAdmin ? ["admin"] : []), ...(prev.isProvider ? ["provider"] : []), "customer"]
            : roles;
        return buildUser(session, known);
      });
      userIdRef.current = session.user.id;
      setAuthReady(true);
    },
    [queryClient],
  );

  React.useEffect(() => {
    let active = true;
    // getSession reads the persisted session locally (refreshing it if needed): no network
    // round-trip on page refresh, so signed-in users never flash as signed-out.
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) void syncSession(data.session);
      })
      .catch(() => {
        if (active) setAuthReady(true);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" || event === "PASSWORD_RECOVERY") return;
      // Never await Supabase calls inside this callback (it can deadlock the auth lock).
      setTimeout(() => {
        if (active) void syncSession(session);
      }, 0);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [syncSession]);

  /* ───── persisted UI state (location only; bookings/favourites live in the database) ───── */
  React.useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY); // old demo bookings/favourites
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        setState({
          location: parsed.location ?? null,
          locationPromptDismissed: parsed.locationPromptDismissed ?? false,
        });
      }
    } catch {
      /* private mode / corrupt JSON: start fresh */
    }
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked */
    }
  }, [state, hydrated]);

  /* ───── favourites ───── */
  const favoritesQuery = useQuery({
    queryKey: ["me", "favorites", user?.id ?? "anon"],
    queryFn: () => fetchFavorites(user!.id),
    enabled: Boolean(user),
    staleTime: 60_000,
  });
  const favorites = React.useMemo(() => favoritesQuery.data ?? [], [favoritesQuery.data]);

  /* ───── auth dialog / pending action ───── */
  const openAuth = React.useCallback((opts?: Role | AuthRequest) => {
    const req: AuthRequest = typeof opts === "string" ? { role: opts } : (opts ?? {});
    pendingActionRef.current = req.onSuccess ?? null;
    if (req.redirectTo) {
      const safe = safeRedirectPath(req.redirectTo);
      try {
        if (safe) window.sessionStorage.setItem(REDIRECT_KEY, safe);
      } catch {
        /* ignore */
      }
    }
    setAuthState({
      open: true,
      mode: req.mode ?? (req.role === "provider" ? "signup" : "signin"),
      role: req.role ?? "customer",
      reason: req.reason,
    });
  }, []);

  const setAuthOpen = React.useCallback((open: boolean) => {
    setAuthState((s) => ({ ...s, open }));
    if (!open) pendingActionRef.current = null;
  }, []);

  const completeAuth = React.useCallback((): string | undefined => {
    setAuthState((s) => ({ ...s, open: false }));
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    let redirect: string | undefined;
    try {
      redirect = safeRedirectPath(window.sessionStorage.getItem(REDIRECT_KEY));
      window.sessionStorage.removeItem(REDIRECT_KEY);
    } catch {
      /* ignore */
    }
    if (action) {
      // Wait a tick so the auth dialog finishes closing before the next dialog opens.
      setTimeout(action, 150);
    }
    return redirect;
  }, []);

  const requireAuth = React.useCallback(
    (action: () => void, opts?: Omit<AuthRequest, "onSuccess">) => {
      if (userIdRef.current) {
        action();
        return;
      }
      openAuth({ ...opts, onSuccess: action });
    },
    [openAuth],
  );

  const refreshUser = React.useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await syncSession(data.session);
  }, [syncSession]);

  const signOut = React.useCallback(async () => {
    signingOutRef.current = true;
    try {
      // "global" invalidates the refresh token everywhere, so "Sign out" really signs out.
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) await supabase.auth.signOut({ scope: "local" });
    } catch {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    }
    userIdRef.current = null;
    setUser(null);
    queryClient.clear();
    pendingActionRef.current = null;
  }, [queryClient]);

  const becomeProvider = React.useCallback(async () => {
    const { error } = await supabase.rpc("become_provider");
    if (error) throw error;
    await refreshUser();
  }, [refreshUser]);

  const toggleFavorite = React.useCallback(
    (id: string) => {
      const run = () => {
        const uid = userIdRef.current;
        if (!uid) return;
        const key = ["me", "favorites", uid];
        const current = queryClient.getQueryData<string[]>(key) ?? [];
        const isFav = current.includes(id);
        queryClient.setQueryData<string[]>(key, isFav ? current.filter((f) => f !== id) : [...current, id]);
        const op = isFav ? removeFavorite(uid, id) : addFavorite(uid, id);
        op.catch((err) => {
          queryClient.setQueryData<string[]>(key, current); // roll back the optimistic update
          toast.error(errorMessage(err, "We couldn't update your saved providers."));
        });
      };
      requireAuth(run, { reason: "Sign in to save providers you like" });
    },
    [queryClient, requireAuth],
  );

  const isFavorite = React.useCallback((id: string) => favorites.includes(id), [favorites]);

  /* ───── booking dialog ───── */
  const openBooking = React.useCallback(
    (provider: Provider, serviceId?: string) => {
      if (!authReady) {
        // Auth is still resolving after a refresh; decide once it is.
        queuedBookingRef.current = { provider, serviceId };
        return;
      }
      requireAuth(() => setBookingState({ open: true, provider, serviceId }), {
        reason: `Sign in to book ${provider.name}`,
      });
    },
    [authReady, requireAuth],
  );

  React.useEffect(() => {
    if (!authReady || !queuedBookingRef.current) return;
    const q = queuedBookingRef.current;
    queuedBookingRef.current = null;
    requireAuth(() => setBookingState({ open: true, provider: q.provider, serviceId: q.serviceId }), {
      reason: `Sign in to book ${q.provider.name}`,
    });
  }, [authReady, requireAuth]);

  const setBookingOpen = React.useCallback((open: boolean) => setBookingState((s) => ({ ...s, open })), []);

  const setLocation = React.useCallback((loc: UserLocation) => setState((s) => ({ ...s, location: loc })), []);
  const setLocationOpen = React.useCallback((open: boolean, dismissed?: boolean) => {
    setLocationOpenState(open);
    if (dismissed) setState((s) => ({ ...s, locationPromptDismissed: true }));
  }, []);
  const openLocation = React.useCallback(() => setLocationOpenState(true), []);

  const value = React.useMemo<AppContextValue>(
    () => ({
      ...state,
      hydrated,
      user,
      authReady,
      favorites,
      authState,
      bookingState,
      locationOpen,
      setAuthOpen,
      setBookingOpen,
      becomeProvider,
      refreshUser,
      signOut,
      toggleFavorite,
      isFavorite,
      setLocation,
      setLocationOpen,
      openLocation,
      openAuth,
      requireAuth,
      completeAuth,
      openBooking,
    }),
    [
      state, hydrated, user, authReady, favorites, authState, bookingState, locationOpen,
      setAuthOpen, setBookingOpen, becomeProvider, refreshUser, signOut, toggleFavorite, isFavorite,
      setLocation, setLocationOpen, openLocation, openAuth, requireAuth, completeAuth, openBooking,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = React.useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

/** Saved demo providers (live ones are resolved by the dashboard). */
export function useFavoriteProviders() {
  const { favorites } = useApp();
  return providers.filter((p) => favorites.includes(p.id));
}

export function formatBookingDate(date: string) {
  return formatDateLong(date);
}
