import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, BadgeCheck, CalendarCheck, Check, IndianRupee, Loader2, RefreshCw, ShieldAlert, Store, Users, X } from "lucide-react";
import { toast } from "sonner";
import { AccessGate } from "@/components/access-gate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { categories, formatINR } from "@/data/mock";
import {
  errorMessage,
  fetchAdminApplications,
  fetchAdminBookings,
  fetchAdminStats,
  fetchCategorySettings,
  reviewApplication,
  saveCategoryVisibility,
  type AdminApplication,
} from "@/lib/api";
import { formatDateLong } from "@/lib/datetime";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin panel — Q operations" },
      {
        name: "description",
        content: "Platform-wide stats, provider verification approvals, booking records and category management for the Q marketplace.",
      },
      { property: "og:title", content: "Admin panel — Q" },
      { property: "og:description", content: "Verify providers, monitor bookings and manage categories." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <AccessGate need="admin">
      <AdminPanel />
    </AccessGate>
  ),
});

type Decision = { app: AdminApplication; decision: "approve" | "reject" };

function AdminPanel() {
  const queryClient = useQueryClient();
  const stats = useQuery({ queryKey: ["admin", "stats"], queryFn: fetchAdminStats });
  const apps = useQuery({ queryKey: ["admin", "applications"], queryFn: fetchAdminApplications });
  const bookings = useQuery({ queryKey: ["admin", "bookings"], queryFn: fetchAdminBookings });
  const settings = useQuery({ queryKey: ["category-settings"], queryFn: fetchCategorySettings });

  const [pendingDecision, setPendingDecision] = React.useState<Decision | null>(null);

  const decide = useMutation({
    mutationFn: ({ app, decision }: Decision) => reviewApplication(app.id, decision),
    onSuccess: (_r, v) => {
      toast.success(v.decision === "approve" ? `${v.app.businessName} is now live on Q` : `${v.app.businessName} was rejected`);
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["providers"] });
      setPendingDecision(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err, "We couldn't update this application. Please try again."));
      setPendingDecision(null);
    },
  });

  const toggleCategory = useMutation({
    mutationFn: ({ id, visible }: { id: string; visible: boolean }) => saveCategoryVisibility(id, visible),
    onMutate: async ({ id, visible }) => {
      await queryClient.cancelQueries({ queryKey: ["category-settings"] });
      const prev = queryClient.getQueryData<Record<string, boolean>>(["category-settings"]);
      queryClient.setQueryData<Record<string, boolean>>(["category-settings"], { ...(prev ?? {}), [id]: visible });
      return { prev };
    },
    onError: (err, _v, ctx) => {
      queryClient.setQueryData(["category-settings"], ctx?.prev);
      toast.error(errorMessage(err, "We couldn't update this category."));
    },
    onSuccess: (_r, v) => toast.success(v.visible ? "Category is now visible" : "Category hidden from customers"),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["category-settings"] }),
  });

  const pending = (apps.data ?? []).filter((a) => a.status === "pending");
  const decided = (apps.data ?? []).filter((a) => a.status !== "pending");
  const countFor = (cat: string) => (apps.data ?? []).filter((a) => a.category === cat && a.status === "approved").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
            Admin panel <ShieldAlert className="size-6 text-primary" aria-hidden="true" />
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Live platform data. Nothing here is sample content.</p>
        </div>
        <Badge variant="outline" className="px-3 py-1.5">
          {apps.isLoading ? "…" : pending.length} verification{pending.length === 1 ? "" : "s"} waiting
        </Badge>
      </div>

      {stats.isError ? (
        <ErrorBox message={errorMessage(stats.error, "We couldn't load platform statistics.")} onRetry={() => void stats.refetch()} />
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          <Stat icon={Store} label="Approved providers" value={stats.data ? String(stats.data.approved_providers) : ""} loading={stats.isLoading} />
          <Stat icon={CalendarCheck} label="Bookings today" value={stats.data ? String(stats.data.bookings_today) : ""} loading={stats.isLoading} />
          <Stat icon={IndianRupee} label="Completed booking value" value={stats.data ? formatINR(Number(stats.data.gmv_completed)) : ""} loading={stats.isLoading} />
          <Stat icon={Users} label="Customers" value={stats.data ? String(stats.data.customers) : ""} loading={stats.isLoading} />
        </div>
      )}

      <Tabs defaultValue="verifications" className="mt-8">
        <TabsList className="h-auto w-full flex-wrap justify-start sm:w-auto">
          <TabsTrigger value="verifications">Verifications ({pending.length})</TabsTrigger>
          <TabsTrigger value="providers">Providers ({decided.length})</TabsTrigger>
          <TabsTrigger value="bookings">Bookings</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="verifications" className="mt-5 grid gap-4 md:grid-cols-2">
          {apps.isError && (
            <div className="md:col-span-2">
              <ErrorBox message={errorMessage(apps.error, "We couldn't load applications.")} onRetry={() => void apps.refetch()} />
            </div>
          )}
          {apps.isLoading && <Skeleton className="h-40 md:col-span-2" />}
          {apps.isSuccess && pending.length === 0 && (
            <div className="surface-card p-10 text-center text-sm text-muted-foreground md:col-span-2">All caught up. No pending verifications.</div>
          )}
          {pending.map((a) => (
            <div key={a.id} className="surface-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{a.businessName}</p>
                  <p className="text-sm text-muted-foreground">
                    {categories.find((c) => c.id === a.category)?.name ?? a.category} · {a.area ? `${a.area}, ` : ""}
                    {a.city}
                  </p>
                </div>
                <Badge variant="outline">{a.services.length} service{a.services.length === 1 ? "" : "s"}</Badge>
              </div>
              {a.about && <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{a.about}</p>}
              <p className="mt-2 text-xs text-muted-foreground">
                {a.ownerName ? `${a.ownerName} · ` : ""}
                {a.phone ?? "No phone"} · Submitted {formatDateLong(a.createdAt.slice(0, 10))}
              </p>
              <div className="mt-4 flex gap-2">
                <Button size="sm" onClick={() => setPendingDecision({ app: a, decision: "approve" })}>
                  <Check className="size-4" /> Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => setPendingDecision({ app: a, decision: "reject" })}>
                  <X className="size-4" /> Reject
                </Button>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="providers" className="mt-5">
          <div className="surface-card overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Business</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {decided.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                      {apps.isLoading ? "Loading…" : "No reviewed businesses yet."}
                    </TableCell>
                  </TableRow>
                )}
                {decided.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.businessName}</TableCell>
                    <TableCell className="text-muted-foreground">{a.city}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={a.status === "approved" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}>
                        {a.status === "approved" ? <BadgeCheck className="mr-1 size-3" /> : null}
                        {a.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {a.status === "approved" ? (
                        <Button size="sm" variant="outline" onClick={() => setPendingDecision({ app: a, decision: "reject" })}>
                          Unlist
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => setPendingDecision({ app: a, decision: "approve" })}>
                          Approve
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="bookings" className="mt-5">
          {bookings.isError ? (
            <ErrorBox message={errorMessage(bookings.error, "We couldn't load bookings.")} onRetry={() => void bookings.refetch()} />
          ) : (
            <div className="surface-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>When</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.isLoading && (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <Skeleton className="h-8 w-full" />
                      </TableCell>
                    </TableRow>
                  )}
                  {bookings.isSuccess && (bookings.data ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                        No bookings yet.
                      </TableCell>
                    </TableRow>
                  )}
                  {(bookings.data ?? []).map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-medium">#{b.reference}</TableCell>
                      <TableCell>{b.customerName}</TableCell>
                      <TableCell>{b.providerName}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDateLong(b.date)}, {b.time}
                      </TableCell>
                      <TableCell className="text-right font-semibold">{formatINR(b.price)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={b.status === "completed" ? "bg-success/10 text-success" : b.status === "cancelled" ? "bg-destructive/10 text-destructive" : undefined}
                        >
                          {b.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="mt-5">
          <div className="surface-card divide-y divide-border">
            {categories.map((c) => {
              const visible = settings.data?.[c.id] ?? true;
              return (
                <div key={c.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.name}</p>
                    <p className="truncate text-sm text-muted-foreground">{c.blurb}</p>
                  </div>
                  <span className="text-sm text-muted-foreground">{apps.isLoading ? "…" : countFor(c.id)} live listings</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground" id={`vis-${c.id}`}>
                      Visible
                    </span>
                    <Switch
                      checked={visible}
                      disabled={settings.isLoading || toggleCategory.isPending}
                      onCheckedChange={(v) => toggleCategory.mutate({ id: c.id, visible: v })}
                      aria-labelledby={`vis-${c.id}`}
                      aria-label={`${c.name} visible to customers`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!pendingDecision} onOpenChange={(v) => !v && !decide.isPending && setPendingDecision(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDecision?.decision === "approve"
                ? `Approve ${pendingDecision.app.businessName}?`
                : pendingDecision?.app.status === "approved"
                  ? `Remove ${pendingDecision.app.businessName} from Q?`
                  : `Reject ${pendingDecision?.app.businessName}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDecision?.decision === "approve"
                ? "The business becomes publicly visible and customers can start booking it."
                : "The business is hidden from customers immediately. Existing bookings are kept."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={decide.isPending}>Go back</AlertDialogCancel>
            <AlertDialogAction
              disabled={decide.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (pendingDecision && !decide.isPending) decide.mutate(pendingDecision);
              }}
            >
              {decide.isPending && <Loader2 className="animate-spin" />}
              {pendingDecision?.decision === "approve" ? "Approve" : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="surface-card mt-6 flex flex-wrap items-center gap-3 p-4 text-sm">
      <AlertCircle className="size-4 text-destructive" />
      <span className="flex-1">{message}</span>
      <Button size="sm" variant="outline" onClick={onRetry}>
        <RefreshCw className="size-3.5" /> Try again
      </Button>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  loading,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  loading?: boolean;
}) {
  return (
    <div className="surface-card flex items-center gap-4 p-4 sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {loading ? <Skeleton className="mt-1 h-6 w-16" /> : <p className="truncate text-xl font-bold">{value}</p>}
      </div>
    </div>
  );
}
