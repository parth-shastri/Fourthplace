import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import {
  loyaltyApi as api,
  setLoyaltyCsrf,
  setLoyaltyContext,
  money,
  toMinor,
  count,
  staffDate,
} from "@/lib/loyalty-api";

const navItems = [
  ["overview", "Overview", LayoutDashboard, true],
  ["counter", "Counter", CreditCard],
  ["members", "Members", Users],
  ["rewards", "Rewards", Gift],
  ["activity", "Activity", Activity],
  ["settings", "Earning rules", Settings, true],
  ["staff", "Staff accounts", ShieldCheck, true],
];
const chartConfig = {
  spend_minor: { label: "Recorded spend", color: "#246950" },
  redemptions: { label: "Redemptions", color: "#b48c48" },
  points_earned: { label: "Points earned", color: "#246950" },
  points_redeemed: { label: "Points redeemed", color: "#b48c48" },
};
function useLoad(loader, deps = []) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(true),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true;
    setBusy(true);
    setError("");
    Promise.resolve()
      .then(loader)
      .then((result) => {
        if (current) setData(result);
      })
      .catch((e) => {
        if (current) setError(e.message);
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [...deps, revision]);
  return { data, error, busy, reload: () => setRevision((value) => value + 1) };
}
function LoadState({ request, children }) {
  if (request.busy)
    return (
      <div role="status" className="space-y-4">
        <span className="sr-only">Loading the workspace</span>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  if (request.error)
    return (
      <Card role="alert">
        <CardContent className="pt-6">
          <h2>The data could not load.</h2>
          <p className="mt-3 text-muted-foreground">{request.error}</p>
          <Button variant="outline" className="mt-5" onClick={request.reload}>
            <RefreshCw />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  return children;
}
function PageTitle({ title, description, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div>
        <h1>{title}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}
function Empty({ title, text }) {
  return (
    <div className="py-12 text-center">
      <p className="text-lg font-medium">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {text}
      </p>
    </div>
  );
}
function Field({ id, label, children, ...props }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children || <Input id={id} {...props} />}
    </div>
  );
}
function Pagination({ page, hasMore, setPage }) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
      <span>Page {page + 1}</span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!page}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!hasMore}
          onClick={() => setPage(page + 1)}
        >
          Next
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
function csvDownload(rows, name) {
  const keys = [
    "member_name",
    "kind",
    "amount_minor",
    "points",
    "balance_after",
    "receipt",
    "staff_name",
    "created_at",
  ];
  const escape = (value) => {
    let text = String(value ?? "");
    if (typeof value === "string" && /^[\s]*[=+\-@]/.test(text))
      text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const csv = [keys, ...rows.map((row) => keys.map((key) => row[key]))]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function LoyaltyApp() {
  const [session, setSession] = useState(null),
    [boot, setBoot] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [mobile, setMobile] = useState(false),
    [version, setVersion] = useState(0);
  const location = useLocation(),
    navigate = useNavigate();
  const page =
    location.pathname.split("/")[2] ||
    (session?.staff.is_admin ? "overview" : "counter");
  useEffect(() => {
    if (session && location.pathname.replace(/\/$/, "") === "/staff")
      navigate(session.staff.is_admin ? "/staff/overview" : "/staff/counter", {
        replace: true,
      });
  }, [session, location.pathname, navigate]);
  const acceptSession = (result) => {
    setLoyaltyCsrf(result.csrf_token);
    setSession(result);
  };
  useEffect(() => {
    let active = true;
    Promise.all([
      api("/bootstrap"),
      api("/auth/session").catch((e) => {
        if (e.status === 401) return null;
        throw e;
      }),
    ])
      .then(([bootstrap, result]) => {
        if (!active) return;
        setBoot(bootstrap);
        setLoyaltyContext(bootstrap);
        if (result) acceptSession(result);
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    const expired = () => {
      setSession(null);
      setLoyaltyCsrf("");
      toast.error("Your session ended. Sign in again.");
    };
    window.addEventListener("loyalty-session-expired", expired);
    return () => {
      active = false;
      window.removeEventListener("loyalty-session-expired", expired);
    };
  }, []);
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      setSession(null);
      setLoyaltyCsrf("");
    } catch (e) {
      toast.error(e.message);
    }
  }
  if (loading)
    return (
      <div className="page-width py-24" role="status">
        Loading the staff workspace…
      </div>
    );
  if (error)
    return (
      <div className="page-width py-24">
        <h1 className="text-4xl">The staff workspace is unavailable.</h1>
        <p role="alert" className="mt-5">
          {error}
        </p>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    );
  if (!session) return <StaffLogin boot={boot} onLogin={acceptSession} />;
  const allowed = navItems.filter(
    ([, , , adminOnly]) => !adminOnly || session.staff.is_admin,
  );
  const activePage = allowed.some(([id]) => id === page) ? page : "counter";
  const navigation = (
    <nav
      className="studio-nav flex flex-col gap-1"
      aria-label="Loyalty navigation"
    >
      {allowed.map(([id, title, Icon]) => (
        <NavLink key={id} to={`/staff/${id}`} onClick={() => setMobile(false)}>
          <Icon />
          {title}
        </NavLink>
      ))}
    </nav>
  );
  return (
    <div className="studio">
      <a href="#staff-content" className="skip-link">
        Skip to content
      </a>
      <aside className="studio-sidebar p-5">
        <Link to="/" aria-label="Fourth Place website">
          <img
            src="/assets/fourthplace-logo-day.png"
            alt="Fourth Place"
            className="mb-8 mt-3 w-44"
          />
        </Link>
        {navigation}
        <div className="mt-auto border-t border-border pt-5">
          <p className="text-sm font-medium">{session.staff.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {session.staff.is_admin ? "Administrator" : "Counter staff"}
          </p>
          <Button
            variant="ghost"
            className="mt-3 w-full justify-start"
            onClick={logout}
          >
            <LogOut />
            Sign out
          </Button>
        </div>
      </aside>
      <div className="studio-main">
        <header className="studio-topbar">
          <div className="flex items-center gap-3">
            <Sheet open={mobile} onOpenChange={setMobile}>
              <SheetTrigger asChild>
                <Button
                  className="studio-mobile-nav"
                  size="icon"
                  variant="ghost"
                  aria-label="Open staff navigation"
                >
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent side="left">
                <SheetHeader>
                  <SheetTitle>Fourth Place staff</SheetTitle>
                  <SheetDescription>
                    Counter and loyalty administration.
                  </SheetDescription>
                </SheetHeader>
                <div className="p-5">
                  {navigation}
                  <Button className="mt-6" variant="outline" onClick={logout}>
                    <LogOut />
                    Sign out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <span className="text-sm">
              Fourth Place{" "}
              <span className="ml-2 text-muted-foreground">/ Loyalty</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Button asChild variant="ghost" size="sm">
              <Link to="/">
                Website
                <ArrowUpRight />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link to="/admin">Website admin</Link>
            </Button>
          </div>
        </header>
        <main id="staff-content" className="studio-content">
          {boot.demo_mode && (
            <div
              role="note"
              className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-[#d2c49e] bg-[#f6efdb] px-4 py-3 text-sm"
            >
              <Badge variant="outline">Demo workspace</Badge>
              <span>
                Sample members, balances, and earning rules. No real customer
                data.
              </span>
            </div>
          )}
          <div key={activePage}>
            {activePage === "overview" && <Overview />}
            {activePage === "counter" && (
              <Counter
                demo={boot.demo_mode}
                version={version}
                changed={() => setVersion((v) => v + 1)}
              />
            )}
            {activePage === "members" && (
              <Members changed={() => setVersion((v) => v + 1)} />
            )}
            {activePage === "rewards" && (
              <Rewards admin={session.staff.is_admin} />
            )}
            {activePage === "activity" && <ActivityPage />}
            {activePage === "settings" && <Program />}
            {activePage === "staff" && <StaffAccounts me={session.staff.id} />}
          </div>
        </main>
      </div>
    </div>
  );
}

function StaffLogin({ boot, onLogin }) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function login(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      onLogin(
        await api("/auth/login", {
          method: "POST",
          body: Object.fromEntries(data),
        }),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  async function demo() {
    setPending(true);
    setError("");
    try {
      onLogin(await api("/auth/demo", { method: "POST" }));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden bg-ink lg:block">
        <img
          className="absolute inset-0 h-full w-full object-cover opacity-75"
          src="/assets/cafe-hero.webp"
          alt="Fourth Place courtyard"
        />
        <div className="absolute inset-x-10 bottom-10 rounded-xl bg-[#153d30dc] p-8 text-white backdrop-blur-xl">
          <h1 className="text-5xl">Behind the counter.</h1>
          <p className="mt-5 max-w-sm text-white/85">
            Members, purchases, rewards, and the numbers that help you run the
            day.
          </p>
        </div>
      </section>
      <main className="flex items-center justify-center px-6 py-14">
        <div className="w-full max-w-sm">
          <Link to="/">
            <img
              src="/assets/fourthplace-logo-day.png"
              alt="Fourth Place"
              className="mb-12 w-52"
            />
          </Link>
          <h2 className="text-4xl">Staff sign-in</h2>
          <p className="mt-4 text-muted-foreground">
            Open the counter or manage the loyalty program.
          </p>
          {boot.has_staff ? (
            <form onSubmit={login} className="mt-8 space-y-5">
              <Field
                id="username"
                name="username"
                label="Username"
                autoComplete="username"
                required
                maxLength={80}
              />
              <Field
                id="password"
                name="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={256}
              />
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={pending} className="w-full">
                {pending ? "Signing in…" : "Sign in"}
                <ArrowUpRight />
              </Button>
            </form>
          ) : (
            <div className="mt-8 rounded-xl border p-5">
              <p>Create the first administrator account on the server.</p>
              <code className="mt-3 block text-sm">
                cd backend
                <br />
                python -m loyalty.cli create-staff
              </code>
              <p className="mt-3 text-sm text-muted-foreground">
                Then refresh this page.
              </p>
            </div>
          )}
          {boot.demo_mode && (
            <div className="mt-8 border-t border-border pt-6">
              <p className="mb-4 text-sm text-muted-foreground">
                Explore a separate workspace with sample data.
              </p>
              <Button
                variant="outline"
                disabled={pending}
                className="w-full"
                onClick={demo}
              >
                Explore the demo
              </Button>
            </div>
          )}
          <Link
            to="/"
            className="mt-8 inline-block text-sm text-muted-foreground underline"
          >
            Return to the café website
          </Link>
        </div>
      </main>
    </div>
  );
}

function Overview() {
  const [days, setDays] = useState("30");
  const request = useLoad(() => api(`/analytics?days=${days}`), [days]);
  const data = request.data;
  const day = (value) =>
    new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  const delta = (key) => {
    const previous = data.previous[key];
    if (!previous) return "No activity in the previous period";
    const percent = Math.round(
      ((data.totals[key] - previous) / previous) * 100,
    );
    return `${percent > 0 ? "+" : ""}${percent}% against the previous ${days} days`;
  };
  return (
    <>
      <PageTitle
        title="Loyalty overview"
        description="A clear view of recorded purchases, member activity, and rewards."
      >
        <Tabs value={days} onValueChange={setDays}>
          <TabsList aria-label="Report period">
            {["7", "30", "90"].map((value) => (
              <TabsTrigger key={value} value={value}>
                {value} days
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </PageTitle>
      <LoadState request={request}>
        {data && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                [
                  "Recorded spend",
                  money(data.totals.spend_minor),
                  delta("spend_minor"),
                ],
                [
                  "Qualifying purchases",
                  count(data.totals.purchases),
                  delta("purchases"),
                ],
                [
                  "Rewards redeemed",
                  count(data.totals.redemptions),
                  delta("redemptions"),
                ],
                [
                  "Outstanding points",
                  count(data.outstanding_points),
                  "Current balance across all members",
                ],
              ].map(([label, value, note]) => (
                <Card key={label}>
                  <CardContent className="pt-6">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="numeric mt-3 text-3xl font-medium tracking-tight">
                      {value}
                    </p>
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                      {note}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="mt-6 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
              <Card className="chart-panel">
                <CardHeader>
                  <CardTitle>Recorded spend</CardTitle>
                  <CardDescription>
                    Qualifying purchases entered by staff.{" "}
                    {day(data.start_date)} to {day(data.end_date)}.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {data.totals.purchases ? (
                    <ChartContainer
                      config={chartConfig}
                      className="h-72 w-full"
                    >
                      <AreaChart
                        accessibilityLayer
                        data={data.series}
                        margin={{ left: 0, right: 10, top: 10, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="spend-fill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#246950"
                              stopOpacity={0.25}
                            />
                            <stop
                              offset="100%"
                              stopColor="#246950"
                              stopOpacity={0.015}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke="#dde5d8" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={day}
                          minTickGap={35}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={(value) => money(value)}
                          width={65}
                          axisLine={false}
                          tickLine={false}
                        />
                        <ChartTooltip
                          content={
                            <ChartTooltipContent
                              labelFormatter={day}
                              formatter={(value) => (
                                <span className="numeric font-medium">
                                  {money(value)}
                                </span>
                              )}
                            />
                          }
                        />
                        <Area
                          type="monotone"
                          dataKey="spend_minor"
                          stroke="#246950"
                          strokeWidth={2.5}
                          fill="url(#spend-fill)"
                        />
                      </AreaChart>
                    </ChartContainer>
                  ) : (
                    <Empty
                      title="No purchases in this period"
                      text="The graph will show real purchases after staff record them at the counter."
                    />
                  )}
                </CardContent>
              </Card>
              <Card className="chart-panel">
                <CardHeader>
                  <CardTitle>Points in and out</CardTitle>
                  <CardDescription>
                    Earned through purchases and used for rewards.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {data.totals.purchases || data.totals.redemptions ? (
                    <ChartContainer
                      config={chartConfig}
                      className="h-72 w-full"
                    >
                      <BarChart accessibilityLayer data={data.series}>
                        <CartesianGrid vertical={false} stroke="#dde5d8" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={day}
                          minTickGap={40}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          width={38}
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                        />
                        <ChartTooltip
                          content={<ChartTooltipContent labelFormatter={day} />}
                        />
                        <ChartLegend content={<ChartLegendContent />} />
                        <Bar
                          dataKey="points_earned"
                          fill="#246950"
                          radius={[3, 3, 0, 0]}
                        />
                        <Bar
                          dataKey="points_redeemed"
                          fill="#b48c48"
                          radius={[3, 3, 0, 0]}
                        />
                      </BarChart>
                    </ChartContainer>
                  ) : (
                    <Empty
                      title="No point activity yet"
                      text="Earned and redeemed points will appear here."
                    />
                  )}
                </CardContent>
              </Card>
            </div>
            <div className="my-6 flex flex-wrap gap-x-8 gap-y-3 rounded-xl border border-border px-5 py-4 text-sm">
              <span>
                <strong className="numeric">{count(data.members)}</strong>{" "}
                members in total
              </span>
              <span>
                <strong className="numeric">
                  {count(data.totals.active_members)}
                </strong>{" "}
                purchased in this period
              </span>
              <span>
                <strong className="numeric">
                  {count(data.totals.repeat_members)}
                </strong>{" "}
                purchased more than once
              </span>
              <span>
                <strong className="numeric">
                  {count(data.totals.new_members)}
                </strong>{" "}
                new members
              </span>
              <span>
                Average purchase{" "}
                <strong className="numeric">
                  {money(data.totals.average_purchase_minor)}
                </strong>
              </span>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Member purchases</CardTitle>
                  <CardDescription>
                    Recorded spend and purchases during this period.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {data.top_members.length ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Member</TableHead>
                          <TableHead className="text-right">
                            Purchases
                          </TableHead>
                          <TableHead className="text-right">Spend</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.top_members.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="font-medium">
                              {row.name}
                            </TableCell>
                            <TableCell className="numeric text-right">
                              {row.visits}
                            </TableCell>
                            <TableCell className="numeric text-right">
                              {money(row.spend_minor)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <Empty
                      title="No member purchases yet"
                      text="Member activity will appear after a purchase."
                    />
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Rewards people chose</CardTitle>
                  <CardDescription>
                    Completed redemptions during this period.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {data.reward_redemptions.length ? (
                    <ChartContainer
                      config={{
                        count: { label: "Redemptions", color: "#b48c48" },
                      }}
                      className="h-64 w-full"
                    >
                      <BarChart
                        accessibilityLayer
                        layout="vertical"
                        data={data.reward_redemptions}
                        margin={{ left: 0, right: 24 }}
                      >
                        <CartesianGrid horizontal={false} stroke="#dde5d8" />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={130}
                          axisLine={false}
                          tickLine={false}
                        />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar
                          dataKey="count"
                          fill="#b48c48"
                          radius={[0, 4, 4, 0]}
                          maxBarSize={24}
                        />
                      </BarChart>
                    </ChartContainer>
                  ) : (
                    <Empty
                      title="No rewards redeemed yet"
                      text="Completed redemptions will appear here."
                    />
                  )}
                </CardContent>
              </Card>
            </div>
            <p className="mt-6 text-xs text-muted-foreground">
              Dates use {data.timezone}. Recorded spend covers the loyalty
              ledger, not the café’s total sales.
            </p>
          </>
        )}
      </LoadState>
    </>
  );
}

function Counter({ demo, version, changed }) {
  const request = useLoad(
    () => Promise.all([api("/program"), api("/rewards"), api("/dashboard")]),
    [version],
  );
  const [member, setMember] = useState(null),
    [identifier, setIdentifier] = useState(""),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [enroll, setEnroll] = useState(null),
    [query, setQuery] = useState(""),
    [results, setResults] = useState(null);
  const scanner = useRef(null);
  useEffect(() => {
    if (!member) scanner.current?.focus({ preventScroll: true });
  }, [request.busy]);
  useEffect(() => {
    if (member && window.matchMedia("(max-width: 900px)").matches)
      document.getElementById("active-member-profile")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
  }, [member?.id]);
  async function lookup(value) {
    if (!value.trim()) return;
    setPending(true);
    setMember(null);
    setError("");
    try {
      setMember(await api(`/members/card/${encodeURIComponent(value.trim())}`));
    } catch (e) {
      if (e.status === 404) {
        setEnroll(value.trim());
        setMember(null);
      } else {
        setError(e.message);
        setMember(null);
      }
    } finally {
      setPending(false);
    }
  }
  async function find(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      setResults(await api(`/members?q=${encodeURIComponent(query)}&limit=20`));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  async function selectMember(id) {
    try {
      setMember(await api(`/members/${id}`));
      setResults(null);
    } catch (e) {
      toast.error(e.message);
    }
  }
  async function refresh() {
    if (member) setMember(await api(`/members/${member.id}`));
    changed();
  }
  return (
    <>
      <PageTitle
        title="At the counter"
        description="Tap a card, find a member, and record a qualifying purchase."
      >
        <Button onClick={() => setEnroll("")}>
          <Plus />
          New member
        </Button>
      </PageTitle>
      <LoadState request={request}>
        {request.data && (
          <>
            <div className="mb-6 flex flex-wrap gap-5 rounded-xl border border-border px-5 py-4 text-sm text-muted-foreground">
              <span>
                <strong className="numeric text-foreground">
                  {request.data[2].visits_today}
                </strong>{" "}
                purchases today
              </span>
              <span>
                <strong className="numeric text-foreground">
                  {request.data[2].points_today}
                </strong>{" "}
                points earned today
              </span>
              <span>
                <strong className="numeric text-foreground">
                  {request.data[2].rewards_today}
                </strong>{" "}
                rewards redeemed today
              </span>
            </div>
            {!request.data[0].configured && (
              <div className="mb-6 rounded-lg border border-[#d2c49e] bg-[#f6efdb] p-4 text-sm">
                An administrator must set the earning rule before staff record
                purchases.
              </div>
            )}
            <div className="grid items-start gap-6 lg:grid-cols-[.85fr_1.5fr]">
              <div className="space-y-5">
                <Card>
                  <CardHeader>
                    <CreditCard className="mb-3 size-7 text-primary" />
                    <CardTitle>Tap a loyalty card</CardTitle>
                    <CardDescription>
                      Click the card field first. The reader enters the card ID
                      and sends Enter.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        lookup(identifier);
                      }}
                      className="space-y-3"
                    >
                      <Label htmlFor="card-identifier">Card ID</Label>
                      <div className="flex gap-2">
                        <Input
                          ref={scanner}
                          id="card-identifier"
                          value={identifier}
                          onChange={(event) =>
                            setIdentifier(event.target.value)
                          }
                          autoComplete="off"
                          spellCheck={false}
                          maxLength={64}
                          pattern="[A-Za-z0-9]+"
                          placeholder="Click here, then tap a card"
                          required
                        />
                        <Button
                          type="submit"
                          disabled={pending}
                          size="icon"
                          aria-label="Find card"
                        >
                          <ArrowUpRight />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        A card tap opens a profile. It does not add points.
                      </p>
                    </form>
                    {demo && (
                      <Button
                        variant="link"
                        className="mt-3 px-0"
                        disabled={pending}
                        onClick={() => {
                          setIdentifier("DEMO1001");
                          lookup("DEMO1001");
                        }}
                      >
                        Try a sample card
                        <ArrowUpRight />
                      </Button>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Find a member</CardTitle>
                    <CardDescription>
                      No card? Search by name or phone number.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={find} className="flex gap-2">
                      <Input
                        aria-label="Member name or phone"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Name or phone number"
                        required
                        maxLength={100}
                      />
                      <Button
                        type="submit"
                        disabled={pending}
                        size="icon"
                        variant="outline"
                        aria-label="Search members"
                      >
                        <Search />
                      </Button>
                    </form>
                    {results && (
                      <div className="mt-4">
                        {results.length ? (
                          results.map((row) => (
                            <Button
                              key={row.id}
                              variant="ghost"
                              className="h-auto w-full justify-between py-3"
                              onClick={() => selectMember(row.id)}
                            >
                              <span className="text-left">
                                {row.name}
                                <small className="mt-1 block text-muted-foreground">
                                  {row.phone}
                                </small>
                              </span>
                              <ChevronRight size={16} />
                            </Button>
                          ))
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            No members match this search.
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
                  >
                    {error}
                  </p>
                )}
              </div>
              {member ? (
                <div id="active-member-profile" className="min-w-0 scroll-mt-6">
                  <MemberProfile
                    member={member}
                    program={request.data[0]}
                    rewards={request.data[1]}
                    refresh={refresh}
                  />
                </div>
              ) : (
                <Card className="min-h-96">
                  <CardContent className="flex min-h-96 flex-col items-center justify-center px-8 text-center">
                    <Wallet className="size-10 text-[#8da28d]" />
                    <h2 className="mt-6 text-3xl">
                      Ready for the next member.
                    </h2>
                    <p className="mt-4 max-w-sm leading-relaxed text-muted-foreground">
                      Their balance, purchases, and available rewards will
                      appear here after a card tap or search.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
            <div className="mt-8">
              <h2 className="mb-4">Recent activity</h2>
              <ActivityTable rows={request.data[2].recent} />
            </div>
          </>
        )}
      </LoadState>
      {enroll !== null && (
        <EnrollDialog
          identifier={enroll}
          close={() => setEnroll(null)}
          saved={async (row) => {
            setEnroll(null);
            await selectMember(row.id);
            changed();
          }}
        />
      )}
    </>
  );
}

function EnrollDialog({ identifier, close, saved }) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await saved(
        await api("/members", {
          method: "POST",
          body: Object.fromEntries(new FormData(event.currentTarget)),
        }),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Register a member</DialogTitle>
          <DialogDescription>
            Link a card to their profile. Keep leading zeros in the card ID.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field
            id="member-name"
            name="name"
            label="Full name"
            required
            maxLength={100}
            autoComplete="name"
          />
          <Field
            id="member-phone"
            name="phone"
            label="Phone number with country code"
            type="tel"
            placeholder="+91 98765 43210"
            required
            maxLength={24}
            autoComplete="tel"
          />
          <Field
            id="member-card"
            name="card_identifier"
            label="Card ID"
            defaultValue={identifier}
            required
            maxLength={64}
            pattern="[A-Za-z0-9]+"
            autoComplete="off"
          />
          <Field id="member-notes" label="Notes (optional)">
            <Textarea id="member-notes" name="notes" maxLength={1000} />
          </Field>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={close}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Registering…" : "Register member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MemberProfile({ member, program, rewards, refresh }) {
  const [action, setAction] = useState(null);
  const history = useLoad(
    () => api(`/members/${member.id}/activity?limit=10`),
    [member.id, member.balance],
  );
  const activeCard = member.cards.find((card) => card.active);
  return (
    <>
      <Card>
        <CardHeader className="border-b border-border">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <CardTitle className="text-2xl">{member.name}</CardTitle>
              <CardDescription className="mt-2">{member.phone}</CardDescription>
            </div>
            <div className="text-right">
              <p className="numeric text-4xl font-medium">
                {count(member.balance)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {program.point_label}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span>
              {member.visits} {member.visits === 1 ? "purchase" : "purchases"}
            </span>
            <span>
              {money(member.total_spent_minor, program.currency)} recorded spend
            </span>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <Tabs defaultValue="purchase">
            <TabsList className="mb-6 w-full">
              <TabsTrigger value="purchase" className="flex-1">
                Record purchase
              </TabsTrigger>
              <TabsTrigger value="rewards" className="flex-1">
                Redeem reward
              </TabsTrigger>
              <TabsTrigger value="history" className="flex-1">
                History
              </TabsTrigger>
            </TabsList>
            <TabsContent value="purchase">
              <PurchaseForm member={member} program={program} saved={refresh} />
            </TabsContent>
            <TabsContent value="rewards">
              <div className="space-y-3">
                {rewards.filter((row) => row.active).length ? (
                  rewards
                    .filter((row) => row.active)
                    .map((reward) => (
                      <div
                        key={reward.id}
                        className="flex items-center justify-between gap-4 rounded-lg border border-border p-4"
                      >
                        <div>
                          <p className="font-medium">{reward.name}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {reward.cost} {program.point_label}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={member.balance < reward.cost}
                          onClick={() => setAction({ type: "redeem", reward })}
                        >
                          {member.balance < reward.cost
                            ? "Not enough points"
                            : "Redeem"}
                        </Button>
                      </div>
                    ))
                ) : (
                  <Empty
                    title="No rewards are available"
                    text="An administrator can add rewards in the Rewards section."
                  />
                )}
              </div>
            </TabsContent>
            <TabsContent value="history">
              <LoadState request={history}>
                {history.data && <ActivityTable rows={history.data} compact />}
              </LoadState>
            </TabsContent>
          </Tabs>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm">
            <p className="text-muted-foreground">
              Card{" "}
              <span className="numeric text-foreground">
                {activeCard?.identifier || "No active card"}
              </span>
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAction({ type: "replace" })}
            >
              Replace card
            </Button>
          </div>
          {member.notes && (
            <p className="mt-3 text-sm text-muted-foreground">{member.notes}</p>
          )}
        </CardContent>
      </Card>
      {action && (
        <MemberAction
          member={member}
          action={action}
          close={() => setAction(null)}
          saved={async () => {
            await refresh();
            setAction(null);
          }}
        />
      )}
    </>
  );
}

function PurchaseForm({ member, program, saved }) {
  const [amount, setAmount] = useState(""),
    [receipt, setReceipt] = useState(""),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const operation = useRef(crypto.randomUUID());
  useEffect(() => {
    setAmount("");
    setReceipt("");
    setError("");
    operation.current = crypto.randomUUID();
  }, [member.id]);
  const minor = toMinor(amount);
  const points =
    minor && program.configured
      ? program.earn_mode === "visit"
        ? program.points_per_step
        : Math.floor(minor / program.spend_step_minor) * program.points_per_step
      : 0;
  async function submit(event) {
    event.preventDefault();
    if (!minor) {
      setError(
        "Enter an amount greater than zero with no more than two decimal places.",
      );
      return;
    }
    setPending(true);
    setError("");
    try {
      const result = await api(`/members/${member.id}/purchases`, {
        method: "POST",
        body: { operation_id: operation.current, amount_minor: minor, receipt },
      });
      toast.success(
        `Purchase recorded. ${result.points} ${program.point_label} earned.`,
      );
      operation.current = crypto.randomUUID();
      setAmount("");
      setReceipt("");
      await saved();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="purchase-amount"
          label={`Purchase amount (${program.currency})`}
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          required
          disabled={!program.configured || pending}
        />
        <Field
          id="purchase-receipt"
          label="Receipt number"
          value={receipt}
          onChange={(e) => setReceipt(e.target.value)}
          maxLength={80}
          required
          disabled={!program.configured || pending}
        />
      </div>
      <div className="flex items-center justify-between rounded-lg bg-[#edf3e9] p-4">
        <span className="text-sm">Points for this purchase</span>
        <strong className="numeric text-xl">+{points}</strong>
      </div>
      <p className="text-xs text-muted-foreground">
        Use the receipt total for a qualifying purchase. Each receipt can only
        be recorded once.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        className="w-full"
        disabled={pending || !program.configured}
      >
        {pending ? "Recording purchase…" : "Record purchase"}
        <Check />
      </Button>
    </form>
  );
}

function MemberAction({ member, action, close, saved }) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const operation = useRef(crypto.randomUUID());
  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      if (action.type === "replace") {
        const identifier = new FormData(event.currentTarget).get("identifier");
        await api(`/members/${member.id}/card`, {
          method: "POST",
          body: { identifier },
        });
        toast.success(
          "The replacement card is active. Previous cards no longer work.",
        );
      } else {
        await api(`/members/${member.id}/redemptions`, {
          method: "POST",
          body: {
            operation_id: operation.current,
            reward_id: action.reward.id,
          },
        });
        toast.success("Reward redeemed.");
      }
      await saved();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog open onOpenChange={(value) => !value && !pending && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {action.type === "replace"
              ? "Replace the member’s card"
              : "Confirm this reward"}
          </DialogTitle>
          <DialogDescription>
            {action.type === "replace"
              ? "The new card keeps the balance and history. Previous cards stop working."
              : `${member.name} will use ${action.reward.cost} points for ${action.reward.name}.`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          {action.type === "replace" ? (
            <Field
              id="replacement-card"
              name="identifier"
              label="New card ID"
              pattern="[A-Za-z0-9]+"
              maxLength={64}
              required
              autoComplete="off"
            />
          ) : (
            <div className="flex justify-between rounded-lg bg-muted p-4">
              <span>Balance after redemption</span>
              <strong className="numeric">
                {member.balance - action.reward.cost}
              </strong>
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={close}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending
                ? "Saving…"
                : action.type === "replace"
                  ? "Replace card"
                  : "Confirm redemption"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Members({ changed }) {
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(0),
    [enroll, setEnroll] = useState(false),
    [selected, setSelected] = useState(null);
  const request = useLoad(
    () =>
      api(
        `/members?q=${encodeURIComponent(query)}&limit=26&offset=${page * 25}`,
      ),
    [query, page],
  );
  const config = useLoad(() => Promise.all([api("/program"), api("/rewards")]));
  async function profile(id) {
    try {
      setSelected(await api(`/members/${id}`));
    } catch (e) {
      toast.error(e.message);
    }
  }
  return (
    <>
      <PageTitle
        title="Members"
        description="Find a member and see their balance, active card, and purchase history."
      >
        <Button onClick={() => setEnroll(true)}>
          <Plus />
          New member
        </Button>
      </PageTitle>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search);
          setPage(0);
        }}
        className="mb-6 flex max-w-lg gap-2"
      >
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search members"
          placeholder="Search by name or phone"
          maxLength={100}
        />
        <Button type="submit" variant="outline">
          <Search />
          Search
        </Button>
      </form>
      <LoadState request={request}>
        {request.data && (
          <Card>
            <CardContent className="pt-2">
              {request.data.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead className="text-right">Points</TableHead>
                      <TableHead className="text-right">Profile</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {request.data.slice(0, 25).map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium">
                          {row.name}
                        </TableCell>
                        <TableCell>{row.phone}</TableCell>
                        <TableCell className="numeric text-right">
                          {count(row.balance)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => profile(row.id)}
                            aria-label={`Open ${row.name}`}
                          >
                            Open
                            <ArrowUpRight />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <Empty
                  title="No members found"
                  text="Try another search or register a new member."
                />
              )}
              <Pagination
                page={page}
                setPage={setPage}
                hasMore={request.data.length > 25}
              />
            </CardContent>
          </Card>
        )}
      </LoadState>
      {enroll && (
        <EnrollDialog
          identifier=""
          close={() => setEnroll(false)}
          saved={() => {
            setEnroll(false);
            request.reload();
            changed();
          }}
        />
      )}
      <Sheet
        open={Boolean(selected)}
        onOpenChange={(value) => !value && setSelected(null)}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Member profile</SheetTitle>
            <SheetDescription>
              Balance, rewards, card details, and purchase history.
            </SheetDescription>
          </SheetHeader>
          <div className="p-4">
            {selected && config.data && (
              <MemberProfile
                member={selected}
                program={config.data[0]}
                rewards={config.data[1]}
                refresh={async () => {
                  await profile(selected.id);
                  request.reload();
                  changed();
                }}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function Rewards({ admin }) {
  const request = useLoad(() => api("/rewards"));
  const [editing, setEditing] = useState(null);
  return (
    <>
      <PageTitle
        title="Rewards"
        description="Set clear point costs and pause rewards when they are unavailable."
      >
        {admin && (
          <Button
            onClick={() =>
              setEditing({ name: "", description: "", cost: "", active: true })
            }
          >
            <Plus />
            Add reward
          </Button>
        )}
      </PageTitle>
      <LoadState request={request}>
        {request.data && (
          <Card>
            <CardContent className="pt-2">
              {request.data.filter((row) => admin || row.active).length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reward</TableHead>
                      <TableHead className="text-right">Point cost</TableHead>
                      <TableHead>Status</TableHead>
                      {admin && (
                        <TableHead className="text-right">Manage</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {request.data
                      .filter((row) => admin || row.active)
                      .map((row) => (
                        <TableRow key={row.id}>
                          <TableCell>
                            <p className="font-medium">{row.name}</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {row.description}
                            </p>
                          </TableCell>
                          <TableCell className="numeric text-right">
                            {count(row.cost)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={row.active ? "secondary" : "outline"}
                            >
                              {row.active ? "Active" : "Paused"}
                            </Badge>
                          </TableCell>
                          {admin && (
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditing(row)}
                              >
                                Edit
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              ) : (
                <Empty
                  title="No rewards yet"
                  text="An administrator can add the first reward and set its point cost."
                />
              )}
            </CardContent>
          </Card>
        )}
      </LoadState>
      {editing && (
        <RewardEditor
          reward={editing}
          close={() => setEditing(null)}
          saved={() => {
            setEditing(null);
            request.reload();
          }}
        />
      )}
    </>
  );
}
function RewardEditor({ reward, close, saved }) {
  const [active, setActive] = useState(reward.active),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    body.cost = Number(body.cost);
    body.active = active;
    setPending(true);
    setError("");
    try {
      await api(`/rewards${reward.id ? `/${reward.id}` : ""}`, {
        method: reward.id ? "PUT" : "POST",
        body,
      });
      toast.success("Reward saved.");
      saved();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog open onOpenChange={(value) => !value && !pending && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {reward.id ? "Edit reward" : "Add a reward"}
          </DialogTitle>
          <DialogDescription>
            Changes apply to future redemptions. Past activity stays in the
            ledger.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field
            id="reward-name"
            name="name"
            label="Reward name"
            defaultValue={reward.name}
            required
            maxLength={100}
          />
          <Field id="reward-description" label="Description">
            <Textarea
              id="reward-description"
              name="description"
              defaultValue={reward.description}
              maxLength={240}
            />
          </Field>
          <Field
            id="reward-cost"
            name="cost"
            label="Point cost"
            defaultValue={reward.cost}
            type="number"
            required
            min={1}
            max={100000000}
            step={1}
          />
          <div className="flex items-center justify-between">
            <Label htmlFor="reward-active">Available for redemption</Label>
            <Switch
              id="reward-active"
              checked={active}
              onCheckedChange={setActive}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={close}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save reward"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ActivityTable({ rows, compact = false }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white/70">
      {rows.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              {!compact && <TableHead>Member</TableHead>}
              <TableHead>Activity</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Points</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {!compact && (
                  <TableCell className="font-medium">
                    {row.member_name}
                  </TableCell>
                )}
                <TableCell>
                  <p className="flex items-center gap-2">
                    {row.kind === "purchase" ? (
                      <ArrowUpRight size={14} className="text-primary" />
                    ) : (
                      <ArrowDownLeft size={14} className="text-[#9b7129]" />
                    )}
                    {row.kind === "purchase" ? "Purchase" : "Redemption"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {row.receipt || row.description}
                  </p>
                </TableCell>
                <TableCell className="numeric text-right">
                  {row.amount_minor
                    ? money(row.amount_minor)
                    : "Not applicable"}
                </TableCell>
                <TableCell className="numeric text-right font-medium">
                  {row.points > 0 ? "+" : ""}
                  {row.points}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {staffDate(row.created_at)}
                  {!compact && (
                    <span className="mt-1 block">{row.staff_name}</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <Empty
          title="No activity yet"
          text="Purchases and reward redemptions will appear here."
        />
      )}
    </div>
  );
}
function ActivityPage() {
  const [page, setPage] = useState(0);
  const request = useLoad(
    () => api(`/activity?limit=26&offset=${page * 25}`),
    [page],
  );
  return (
    <>
      <PageTitle
        title="Activity"
        description="A record of purchases and redemptions. Ledger entries cannot be edited or deleted."
      >
        <Button
          variant="outline"
          disabled={request.busy || !request.data?.length}
          onClick={() =>
            csvDownload(
              request.data.slice(0, 25),
              `loyalty-activity-page-${page + 1}.csv`,
            )
          }
        >
          <Download />
          Export this page
        </Button>
      </PageTitle>
      <LoadState request={request}>
        {request.data && (
          <>
            <ActivityTable rows={request.data.slice(0, 25)} />
            <Pagination
              page={page}
              setPage={setPage}
              hasMore={request.data.length > 25}
            />
          </>
        )}
      </LoadState>
    </>
  );
}

function Program() {
  const request = useLoad(() => api("/program"));
  return (
    <>
      <PageTitle
        title="Earning rules"
        description="Choose how members earn points for a qualifying purchase."
      />
      <LoadState request={request}>
        {request.data && (
          <ProgramForm
            key={JSON.stringify(request.data)}
            program={request.data}
            saved={request.reload}
          />
        )}
      </LoadState>
    </>
  );
}
function ProgramForm({ program, saved }) {
  const [mode, setMode] = useState(
      program.configured ? program.earn_mode : "spend",
    ),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const step =
      mode === "spend" ? toMinor(fields.spend_step) : program.spend_step_minor;
    if (!step) {
      setError("Enter a spend step greater than zero.");
      return;
    }
    setPending(true);
    setError("");
    try {
      await api("/program", {
        method: "PUT",
        body: {
          name: fields.name,
          point_label: fields.point_label,
          currency: program.currency,
          earn_mode: mode,
          spend_step_minor: step,
          points_per_step: Number(fields.points_per_step),
        },
      });
      toast.success("Earning rules saved.");
      saved();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>
          {program.configured
            ? "Current program"
            : "Set the first earning rule"}
        </CardTitle>
        <CardDescription>
          Changes apply to future purchases. Existing balances and past
          transactions stay as recorded.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="program-name"
              name="name"
              label="Program name"
              defaultValue={program.name}
              required
              maxLength={100}
            />
            <Field
              id="point-label"
              name="point_label"
              label="Balance label"
              defaultValue={program.point_label}
              required
              maxLength={24}
            />
            <Field id="earn-mode" label="Earn points by">
              <Select value={mode} onValueChange={setMode}>
                <SelectTrigger id="earn-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="spend">Amount spent</SelectItem>
                  <SelectItem value="visit">
                    Each qualifying purchase
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field
              id="program-currency"
              label="Currency"
              value={program.currency}
              disabled
            />
            {mode === "spend" && (
              <Field
                id="spend-step"
                name="spend_step"
                label={`For each amount spent (${program.currency})`}
                inputMode="decimal"
                defaultValue={
                  program.configured
                    ? (program.spend_step_minor / 100).toFixed(2)
                    : ""
                }
                placeholder="Enter the amount"
                required
              />
            )}
            <Field
              id="points-step"
              name="points_per_step"
              label="Points earned"
              type="number"
              min={1}
              max={100000}
              step={1}
              defaultValue={program.configured ? program.points_per_step : ""}
              required
            />
          </div>
          <p className="rounded-lg bg-muted p-4 text-sm leading-relaxed text-muted-foreground">
            {mode === "spend"
              ? "Each receipt earns points in whole spend steps. Unused amounts do not carry over to the next receipt."
              : "Each recorded qualifying purchase earns this number of points. A card tap alone does not count as a purchase."}{" "}
            Currency stays fixed to protect the purchase history.
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save earning rules"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function StaffAccounts({ me }) {
  const request = useLoad(() => api("/staff"));
  const [editing, setEditing] = useState(null);
  return (
    <>
      <PageTitle
        title="Staff accounts"
        description="Give counter staff the access they need. Administrators also manage rewards, rules, reports, and accounts."
      >
        <Button
          onClick={() =>
            setEditing({
              name: "",
              username: "",
              active: true,
              is_admin: false,
            })
          }
        >
          <Plus />
          Add staff account
        </Button>
      </PageTitle>
      <LoadState request={request}>
        {request.data && (
          <Card>
            <CardContent className="pt-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Manage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {request.data.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <p className="font-medium">
                          {row.name}
                          {row.id === me ? " (you)" : ""}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {row.username}
                        </p>
                      </TableCell>
                      <TableCell>
                        {row.is_admin ? "Administrator" : "Counter staff"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={row.active ? "secondary" : "outline"}>
                          {row.active ? "Active" : "Disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing(row)}
                        >
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </LoadState>
      {editing && (
        <StaffEditor
          staff={editing}
          me={me}
          close={() => setEditing(null)}
          saved={() => {
            setEditing(null);
            request.reload();
          }}
        />
      )}
    </>
  );
}
function StaffEditor({ staff, me, close, saved }) {
  const [admin, setAdmin] = useState(staff.is_admin),
    [active, setActive] = useState(staff.active),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const self = staff.id === me;
  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    body.is_admin = admin;
    if (staff.id) body.active = active;
    setPending(true);
    setError("");
    try {
      await api(`/staff${staff.id ? `/${staff.id}` : ""}`, {
        method: staff.id ? "PUT" : "POST",
        body,
      });
      toast.success("Staff account saved.");
      saved();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog open onOpenChange={(value) => !value && !pending && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {staff.id ? "Edit staff account" : "Add a staff account"}
          </DialogTitle>
          <DialogDescription>
            {staff.id
              ? "Changes to access permissions end this person’s active sessions."
              : "Use a unique username and a password of at least 12 characters."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <Field
            id="staff-name"
            name="name"
            label="Full name"
            defaultValue={staff.name}
            maxLength={100}
            required
          />
          {!staff.id && (
            <>
              <Field
                id="staff-username"
                name="username"
                label="Username"
                autoComplete="off"
                maxLength={80}
                pattern="[A-Za-z0-9._\-]+"
                required
              />
              <Field
                id="staff-password"
                name="password"
                label="Password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={256}
                required
              />
            </>
          )}
          <div className="flex items-center justify-between">
            <Label htmlFor="staff-admin">Administrator access</Label>
            <Switch
              id="staff-admin"
              checked={admin}
              onCheckedChange={setAdmin}
              disabled={self}
            />
          </div>
          {staff.id && (
            <div className="flex items-center justify-between">
              <Label htmlFor="staff-active">Account active</Label>
              <Switch
                id="staff-active"
                checked={active}
                onCheckedChange={setActive}
                disabled={self}
              />
            </div>
          )}
          {self && (
            <p className="text-xs text-muted-foreground">
              Your own administrator account must stay active.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={close}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
