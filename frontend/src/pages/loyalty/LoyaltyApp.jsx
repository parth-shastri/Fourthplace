import { imageProps } from "@/lib/media";
import CardLinkDialog from "@/components/CardLinkDialog";
import { canWriteCards } from "@/lib/card-link";
import AdminShell from "@/components/AdminShell";
import MemberCover from "@/components/MemberCover";
import PageLoading from "@/components/PageLoading";
import TeamDoor from "@/components/TeamDoor";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  ReceiptText,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  CreditCard,
  Download,
  Gift,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Table2,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  ChartCard,
  ChartEmpty,
  PointsFlow,
  RankedBars,
  SplitBar,
  StatTile,
  TrendChart,
  WeekdayColumns,
  groupSeries,
  shortDate,
} from "@/components/Analytics";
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
} from "@/components/ui/sheet";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
  loyaltyApi as api,
  setLoyaltyCsrf,
  setLoyaltyContext,
  money,
  toMinor,
  count,
  staffDate,
} from "@/lib/loyalty-api";

const PAGES = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, adminOnly: true },
  { id: "counter", label: "Counter", icon: CreditCard },
  { id: "members", label: "Members", icon: Users },
  { id: "rewards", label: "Rewards", icon: Gift },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "settings", label: "Earning rules", icon: Settings, adminOnly: true },
  { id: "staff", label: "Staff accounts", icon: ShieldCheck, adminOnly: true },
];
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
  // A grid ignores the hidden native select, so every field has the same height.
  return (
    <div className="grid content-start gap-2">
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
  if (loading) return <PageLoading label="Opening the counter…" />;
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
  const allowed = PAGES.filter(
    ({ adminOnly }) => !adminOnly || session.staff.is_admin,
  );
  const activePage = allowed.some(({ id }) => id === page) ? page : "counter";
  return (
    <AdminShell
      base="/staff"
      items={allowed}
      active={activePage}
      account={{
        name: session.staff.name,
        role: session.staff.is_admin
          ? "Loyalty administrator"
          : "Counter staff",
      }}
      canSwitch={session.staff.is_admin}
      onSignOut={logout}
    >
      {boot.demo_mode && (
        <div
          role="note"
          className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-[#d2c49e] bg-[#f6efdb] px-4 py-3 text-sm"
        >
          <Badge variant="outline">Demo workspace</Badge>
          <span>
            Sample members, balances, and earning rules. No real customer data.
          </span>
        </div>
      )}
      <div key={activePage}>
        {activePage === "overview" && <Overview />}
        {activePage === "counter" && (
          <Counter
            admin={session.staff.is_admin}
            demo={boot.demo_mode}
            version={version}
            changed={() => setVersion((v) => v + 1)}
          />
        )}
        {activePage === "members" && (
          <Members
            admin={session.staff.is_admin}
            changed={() => setVersion((v) => v + 1)}
          />
        )}
        {activePage === "rewards" && <Rewards admin={session.staff.is_admin} />}
        {activePage === "activity" && <ActivityPage />}
        {activePage === "settings" && <Program />}
        {activePage === "staff" && <StaffAccounts me={session.staff.id} />}
      </div>
    </AdminShell>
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
    <TeamDoor
      className="counter-door"
      tone="forest"
      washes={["pine", "leaf"]}
      start="Behind"
      phrase="the-counter"
      phraseText="the counter."
      objects={
        <img
          className="room-photo"
          {...imageProps("/assets/cafe-hero.webp")}
          sizes="100vw"
          alt="Fourth Place courtyard"
        />
      }
      intro={
        <p className="lede">
          Members, purchases, rewards, and the numbers that help you run the
          day.
        </p>
      }
      panel={
        <>
          <h2>Staff sign-in</h2>
          <p>Open the counter or manage the loyalty program.</p>
          {boot.has_staff ? (
            <form onSubmit={login}>
              <Field
                id="username"
                name="username"
                label="Username or email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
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
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={pending} className="w-full">
                {pending ? "Signing in…" : "Sign in"}
              </Button>
            </form>
          ) : (
            <div>
              <p>
                There are no staff accounts yet. Set these two values on the
                server, then restart it.
              </p>
              <code>
                LOYALTY_ADMIN_USERNAME
                <br />
                LOYALTY_ADMIN_PASSWORD
              </code>
              <p>Then refresh this page and sign in.</p>
            </div>
          )}
          {boot.demo_mode && (
            <div className="counter-door-demo">
              <p>Explore a separate workspace with sample data.</p>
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
          <div className="team-door-links">
            <Link to="/">Return to the café website</Link>
          </div>
        </>
      }
    />
  );
}

/* Axis labels stay short: 8,000 in full, then 12K and 1.5M. */
function axisMoney(minor) {
  const symbol = money(0).replace(/[\d.,\s]/g, "");
  const value = minor / 100;
  if (value < 10000) return `${symbol}${count(value)}`;
  const [size, unit] = value < 1e6 ? [1e3, "K"] : [1e6, "M"];
  return `${symbol}${Math.round((value / size) * 100) / 100}${unit}`;
}

function Overview() {
  const [days, setDays] = useState("30");
  const [showNumbers, setShowNumbers] = useState(false);
  const request = useLoad(() => api(`/analytics?days=${days}`), [days]);
  const data = request.data;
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
      {/* A new period keeps the current charts on screen until it loads. */}
      <LoadState request={{ ...request, busy: request.busy && !request.data }}>
        {data && (
          <Report
            data={data}
            busy={request.busy}
            showNumbers={showNumbers}
            toggleNumbers={() => setShowNumbers((value) => !value)}
          />
        )}
      </LoadState>
    </>
  );
}

function Report({ data, busy, showNumbers, toggleNumbers }) {
  const { totals, previous, series } = data;
  const groups = groupSeries(series);
  const step = groups.length < series.length ? "week" : "day";
  const compare = (key) =>
    previous[key]
      ? {
          change: Math.round(
            ((totals[key] - previous[key]) / previous[key]) * 100,
          ),
          note: `vs previous ${data.days} days`,
        }
      : { note: "Nothing to compare with yet" };
  const trend = (key) => groups.map((row) => row[key]);
  return (
    <>
      <div className="report" aria-busy={busy}>
        <div className="stat-row">
          <StatTile
            label="Recorded spend"
            value={money(totals.spend_minor)}
            {...compare("spend_minor")}
            icon={Wallet}
            color="spend"
            trend={trend("spend_minor")}
          />
          <StatTile
            label="Purchases"
            value={count(totals.purchases)}
            {...compare("purchases")}
            icon={ReceiptText}
            color="visits"
            trend={trend("purchases")}
          />
          <StatTile
            label="Rewards redeemed"
            value={count(totals.redemptions)}
            {...compare("redemptions")}
            icon={Gift}
            color="rewards"
            trend={trend("redemptions")}
          />
          <StatTile
            label="Points to be used"
            value={count(data.outstanding_points)}
            note="Current balance across all members"
            icon={Coins}
            color="points"
          />
        </div>

        <div className="report-row" data-split="wide">
          <ChartCard
            title="Recorded spend"
            description={`By ${step}, ${shortDate(data.start_date)} to ${shortDate(data.end_date)}`}
          >
            {totals.purchases ? (
              <TrendChart
                data={groups}
                dataKey="spend_minor"
                color="spend"
                label="spent"
                format={money}
                axisFormat={axisMoney}
              />
            ) : (
              <ChartEmpty
                title="No purchases in this period"
                text="Spend appears here after staff record a purchase at the counter."
              />
            )}
          </ChartCard>
          <ChartCard
            title="Busiest days"
            description="Average purchases on each day of the week"
          >
            {totals.purchases ? (
              <WeekdayColumns
                series={series}
                dataKey="purchases"
                color="visits"
              />
            ) : (
              <ChartEmpty
                title="No busy days yet"
                text="Your busiest day stands out here after the first purchases."
              />
            )}
          </ChartCard>
        </div>

        <div className="report-row" data-split="wide">
          <ChartCard
            title="Points in and out"
            description={`By ${step}. Earned above the line, used below it.`}
            legend={[
              [`${count(totals.points_earned)} earned`, "points"],
              [`${count(totals.points_redeemed)} used`, "rewards"],
            ]}
          >
            {totals.points_earned || totals.points_redeemed ? (
              <PointsFlow data={groups} />
            ) : (
              <ChartEmpty
                title="No point activity yet"
                text="Earned and used points will appear here."
              />
            )}
          </ChartCard>
          <ChartCard
            title="Members coming back"
            description={`${count(data.members)} members in total`}
          >
            <SplitBar
              parts={[
                {
                  label: "Bought more than once",
                  value: totals.repeat_members,
                  color: "var(--data-members)",
                },
                {
                  label: "Bought once",
                  value: totals.active_members - totals.repeat_members,
                  color:
                    "color-mix(in oklab, var(--data-members) 48%, #fdfcf7)",
                },
                {
                  label: "No purchase",
                  value: Math.max(0, data.members - totals.active_members),
                  color: "var(--data-rest)",
                },
              ]}
            />
            <div className="split-foot">
              <span>
                <strong>{count(totals.new_members)}</strong>
                New members
              </span>
              <span>
                <strong>{money(totals.average_purchase_minor)}</strong>
                Average purchase
              </span>
            </div>
          </ChartCard>
        </div>

        <div className="report-row" data-split="even">
          <ChartCard
            title="Top members"
            description="Highest recorded spend in this period"
          >
            {data.top_members.length ? (
              <RankedBars
                color="spend"
                rows={data.top_members.slice(0, 5).map((row) => ({
                  id: row.id,
                  name: row.name,
                  value: row.spend_minor,
                  display: money(row.spend_minor),
                  note: `${count(row.visits)} ${row.visits === 1 ? "purchase" : "purchases"}`,
                }))}
              />
            ) : (
              <ChartEmpty
                title="No member purchases yet"
                text="Members appear here after a purchase."
              />
            )}
          </ChartCard>
          <ChartCard
            title="Rewards people chose"
            description="Completed redemptions in this period"
          >
            {data.reward_redemptions.length ? (
              <RankedBars
                color="rewards"
                rows={data.reward_redemptions.map((row) => ({
                  name: row.name,
                  value: row.count,
                }))}
              />
            ) : (
              <ChartEmpty
                title="No rewards redeemed yet"
                text="Completed redemptions will appear here."
              />
            )}
          </ChartCard>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Dates use {data.timezone}. Recorded spend covers the loyalty ledger,
          not the café’s total sales.
        </p>
        <Button
          variant="outline"
          aria-expanded={showNumbers}
          onClick={toggleNumbers}
        >
          <Table2 />
          {showNumbers ? "Hide the numbers" : "Show the numbers"}
        </Button>
      </div>
      {showNumbers && (
        <div
          className="report-numbers"
          tabIndex={0}
          role="region"
          aria-label={`Numbers by ${step}`}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">{step === "week" ? "Week" : "Day"}</th>
                <th scope="col">Spend</th>
                <th scope="col">Purchases</th>
                <th scope="col">Points earned</th>
                <th scope="col">Points used</th>
                <th scope="col">Rewards</th>
                <th scope="col">New members</th>
              </tr>
            </thead>
            <tbody>
              {groups.toReversed().map((row) => (
                <tr key={row.date}>
                  <th scope="row">{row.label}</th>
                  <td>{money(row.spend_minor)}</td>
                  <td>{count(row.purchases)}</td>
                  <td>{count(row.points_earned)}</td>
                  <td>{count(row.points_redeemed)}</td>
                  <td>{count(row.redemptions)}</td>
                  <td>{count(row.new_members)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Counter({ admin, demo, version, changed }) {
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
    // A load replaces the card field, so make it ready for the next tap.
    if (!request.busy) scanner.current?.focus({ preventScroll: true });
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
    // The reader types into this field, so empty it before the next card.
    setIdentifier("");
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
                          <Search />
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
                        onClick={() => lookup("DEMO1001")}
                      >
                        Try a sample card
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
                    admin={admin}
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

const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, index, 1)),
  ),
);
function toBirthday(day, month) {
  if (!day && !month) return null;
  if (!day || !month)
    throw new Error("Choose both the day and the month of the birthday.");
  return `${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}
function birthdayLabel(birthday) {
  const [month, day] = birthday.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}
function BirthdayFields({ birthday }) {
  const [month, day] = birthday ? birthday.split("-").map(Number) : [];
  return (
    <div className="grid grid-cols-2 gap-4">
      <Field id="birth-day" label="Birthday (optional)">
        <Select name="birth_day" defaultValue={day && String(day)}>
          <SelectTrigger id="birth-day" className="w-full">
            <SelectValue placeholder="Day" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 31 }, (_, index) => (
              <SelectItem key={index} value={String(index + 1)}>
                {index + 1}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field id="birth-month" label="Month">
        <Select name="birth_month" defaultValue={month && String(month)}>
          <SelectTrigger id="birth-month" className="w-full">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((name, index) => (
              <SelectItem key={name} value={String(index + 1)}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}

function EnrollDialog({ identifier, close, saved }) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [created, setCreated] = useState(null);
  async function submit(event) {
    event.preventDefault();
    const { birth_day, birth_month, referrer_phone, ...details } =
      Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError("");
    try {
      const member = await api("/members", {
        method: "POST",
        body: {
          ...details,
          birthday: toBirthday(birth_day, birth_month),
          referrer_phone: referrer_phone.trim() || null,
        },
      });
      if (canWriteCards()) setCreated(member);
      else await saved(member);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  if (created)
    return (
      <CardLinkDialog
        registered
        name={created.name}
        close={() => saved(created)}
      />
    );
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && close()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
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
          <BirthdayFields />
          <Field
            id="member-referrer"
            name="referrer_phone"
            label="Referred by, phone number (optional)"
            type="tel"
            placeholder="+91 98765 43210"
            maxLength={24}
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

function MemberProfile({ admin, member, program, rewards, refresh }) {
  const [action, setAction] = useState(null),
    [linking, setLinking] = useState(false),
    [tab, setTab] = useState("purchase"),
    [coupon, setCoupon] = useState("");
  useEffect(() => {
    setTab("purchase");
    setCoupon("");
  }, [member.id]);
  const history = useLoad(
    () => api(`/members/${member.id}/activity?limit=10`),
    [member.id, member.balance],
  );
  const activeCard = member.cards.find((card) => card.active);
  return (
    <>
      <Card className="pt-0">
        <MemberCover member={member} />
        <CardHeader className="border-b border-border pt-5">
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0">
              <CardTitle className="text-2xl wrap-anywhere">
                {member.name}
              </CardTitle>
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
            {member.birthday && (
              <span>Birthday {birthdayLabel(member.birthday)}</span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="mb-6 w-full">
              <TabsTrigger value="purchase" className="flex-1">
                Purchase
              </TabsTrigger>
              <TabsTrigger value="rewards" className="flex-1">
                Rewards
              </TabsTrigger>
              <TabsTrigger value="history" className="flex-1">
                History
              </TabsTrigger>
            </TabsList>
            <TabsContent value="purchase">
              <PurchaseForm
                member={member}
                program={program}
                coupon={coupon}
                setCoupon={setCoupon}
                saved={refresh}
              />
            </TabsContent>
            <TabsContent value="rewards">
              <div className="space-y-3">
                {member.coupons.map((row) => (
                  <div
                    key={row.code}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border p-4"
                  >
                    <div>
                      <p className="font-medium">{row.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[
                          `Coupon ${row.code}`,
                          row.min_spend_minor &&
                            `bills from ${money(row.min_spend_minor)}`,
                          row.ends_on && `until ${dayLabel(row.ends_on)}`,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCoupon(row.code);
                        setTab("purchase");
                      }}
                    >
                      Use
                    </Button>
                  </div>
                ))}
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
                {admin && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setAction({ type: "coupon" })}
                  >
                    <Plus />
                    Give a coupon
                  </Button>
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
            <div className="flex flex-wrap gap-2">
              {activeCard && canWriteCards() && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLinking(true)}
                >
                  Add website link
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAction({ type: "birthday" })}
              >
                {member.birthday ? "Change birthday" : "Add birthday"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAction({ type: "replace" })}
              >
                Replace card
              </Button>
            </div>
          </div>
          {member.notes && (
            <p className="mt-3 text-sm text-muted-foreground">{member.notes}</p>
          )}
        </CardContent>
      </Card>
      {linking && (
        <CardLinkDialog name={member.name} close={() => setLinking(false)} />
      )}
      {action?.type === "birthday" && (
        <BirthdayDialog
          member={member}
          close={() => setAction(null)}
          saved={async () => {
            await refresh();
            setAction(null);
          }}
        />
      )}
      {action?.type === "coupon" && (
        <GiveCouponDialog
          member={member}
          close={() => setAction(null)}
          saved={async () => {
            await refresh();
            setAction(null);
          }}
        />
      )}
      {["replace", "redeem"].includes(action?.type) && (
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

function PurchaseForm({ member, program, coupon, setCoupon, saved }) {
  const [amount, setAmount] = useState(""),
    [receipt, setReceipt] = useState(""),
    [items, setItems] = useState({}),
    [quote, setQuote] = useState(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const rules = useLoad(() => api("/rules"));
  const itemRules = (rules.data || []).filter(
    (rule) => rule.active && rule.config.kind === "item",
  );
  const operation = useRef({ key: "", id: "" });
  useEffect(() => {
    setAmount("");
    setReceipt("");
    setItems({});
    setError("");
    operation.current = { key: "", id: "" };
  }, [member.id]);
  const code = coupon.trim().toUpperCase();
  // A free item coupon also works when there is nothing else on the bill.
  const minor =
    code && /^0+(\.0{1,2})?$/.test(amount.trim()) ? 0 : toMinor(amount);
  const bill = JSON.stringify({
    amount_minor: minor,
    coupon_code: code || null,
    items: Object.fromEntries(
      Object.entries(items)
        .map(([id, quantity]) => [id, Number(quantity)])
        .filter(([, quantity]) => quantity > 0),
    ),
  });
  // The server owns every rule, so the preview asks it.
  useEffect(() => {
    setQuote(null);
    if (minor === null || !program.configured) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const result = await api(`/members/${member.id}/quote`, {
          method: "POST",
          body: JSON.parse(bill),
        });
        if (current) {
          setQuote(result);
          setError("");
        }
      } catch (e) {
        if (current) setError(e.message);
      }
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [bill, member.id, member.visits, program.configured]);
  async function submit(event) {
    event.preventDefault();
    if (minor === null) {
      setError(
        "Enter an amount greater than zero with no more than two decimal places.",
      );
      return;
    }
    // A retry of the same purchase keeps its ID. A changed purchase gets a new one.
    const key = `${member.id} ${bill} ${receipt.trim().toUpperCase()}`;
    if (operation.current.key !== key)
      operation.current = { key, id: crypto.randomUUID() };
    setPending(true);
    setError("");
    try {
      const result = await api(`/members/${member.id}/purchases`, {
        method: "POST",
        body: {
          ...JSON.parse(bill),
          operation_id: operation.current.id,
          receipt,
        },
      });
      toast.success(
        `Purchase recorded. ${count(result.total_points)} ${program.point_label} earned.${
          code
            ? ` ${money(result.amount_minor, program.currency)} to pay.`
            : ""
        }`,
      );
      operation.current = { key: "", id: "" };
      setAmount("");
      setReceipt("");
      setItems({});
      setCoupon("");
      await saved();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  const disabled = !program.configured || pending;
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
          disabled={disabled}
        />
        <Field
          id="purchase-receipt"
          label="Receipt number"
          value={receipt}
          onChange={(e) => setReceipt(e.target.value)}
          maxLength={80}
          required
          disabled={disabled}
        />
        <Field
          id="purchase-coupon"
          label="Coupon code (optional)"
          value={coupon}
          onChange={(e) => setCoupon(e.target.value.toUpperCase())}
          maxLength={32}
          pattern="[A-Za-z0-9]{3,32}"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
        />
        {itemRules.map((rule) => (
          <Field
            key={rule.id}
            id={`item-${rule.id}`}
            label={`${rule.name}, quantity (+${count(rule.config.points)} each)`}
            type="number"
            min={0}
            max={50}
            step={1}
            placeholder="0"
            value={items[rule.id] ?? ""}
            onChange={(e) =>
              setItems((value) => ({ ...value, [rule.id]: e.target.value }))
            }
            disabled={disabled}
          />
        ))}
      </div>
      <div className="space-y-2 rounded-lg bg-[#edf3e9] p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm">Points for this purchase</span>
          <strong className="numeric text-xl">
            +{count(quote?.total_points ?? 0)}
          </strong>
        </div>
        {quote?.bonuses.length > 0 && (
          <>
            {quote.points > 0 && (
              <QuoteLine label="Purchase" value={`+${count(quote.points)}`} />
            )}
            {quote.bonuses.map((bonus) => (
              <QuoteLine
                key={bonus.description}
                label={bonus.description}
                value={`+${count(bonus.points)}`}
              />
            ))}
          </>
        )}
        {quote && !quote.qualifying && !quote.coupon_name && (
          <p className="text-sm text-muted-foreground">
            This purchase is outside the earning limits. It is still recorded.
          </p>
        )}
        {quote?.coupon_name && (
          <>
            <QuoteLine
              label={quote.coupon_name}
              value={
                quote.discount_minor
                  ? `-${money(quote.discount_minor, program.currency)}`
                  : "Applied"
              }
            />
            <div className="flex items-center justify-between border-t border-border pt-2">
              <span className="text-sm">Left to pay</span>
              <strong className="numeric">
                {money(quote.pay_minor, program.currency)}
              </strong>
            </div>
          </>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Use the receipt total before any coupon. Each receipt can only be
        recorded once.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={disabled}>
        {pending ? "Recording purchase…" : "Record purchase"}
        <Check />
      </Button>
    </form>
  );
}
function QuoteLine({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
      <span>{label}</span>
      <span className="numeric">{value}</span>
    </div>
  );
}

/* A dialog with one form. `submit` receives the form and saves it. */
function FormDialog({ title, description, action, submit, close, children }) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setError("");
    try {
      await submit(new FormData(form));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog open onOpenChange={(value) => !value && !pending && close()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          {children}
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
            <Button type="submit" disabled={pending || !action}>
              {pending ? "Saving…" : action || "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
function BirthdayDialog({ member, close, saved }) {
  return (
    <FormDialog
      title={member.birthday ? "Change the birthday" : "Add a birthday"}
      description={`Only the day and month are stored for ${member.name}.`}
      action="Save birthday"
      close={close}
      submit={async (form) => {
        await api(`/members/${member.id}/birthday`, {
          method: "PUT",
          body: {
            birthday: toBirthday(form.get("birth_day"), form.get("birth_month")),
          },
        });
        toast.success("Birthday saved.");
        await saved();
      }}
    >
      <BirthdayFields birthday={member.birthday} />
    </FormDialog>
  );
}
function GiveCouponDialog({ member, close, saved }) {
  const request = useLoad(() => api("/coupons"));
  const held = new Set(member.coupons.map((row) => row.code));
  const available = (request.data || []).filter(
    (row) => row.active && row.audience === "selected" && !held.has(row.code),
  );
  return (
    <FormDialog
      title="Give a coupon"
      description={`The coupon appears when ${member.name} taps their card.`}
      action={available.length ? "Give coupon" : ""}
      close={close}
      submit={async (form) => {
        await api(`/coupons/${form.get("coupon_id")}/grants`, {
          method: "POST",
          body: { member_id: member.id },
        });
        toast.success("Coupon given.");
        await saved();
      }}
    >
      <LoadState request={request}>
        {available.length ? (
          <Field id="give-coupon" label="Coupon">
            <Select name="coupon_id" defaultValue={available[0].id}>
              <SelectTrigger id="give-coupon" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {available.map((row) => (
                  <SelectItem key={row.id} value={row.id}>
                    {row.name} ({row.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : (
          <Empty
            title="No coupons to give"
            text="Add an active coupon for chosen members in the Rewards section."
          />
        )}
      </LoadState>
    </FormDialog>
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

function Members({ admin, changed }) {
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
                admin={admin}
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
      {admin && <Coupons />}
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

const ACTIVITY = {
  purchase: "Purchase",
  redemption: "Redemption",
  bonus: "Bonus",
};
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
                      <ReceiptText size={14} className="text-primary" />
                    ) : row.kind === "bonus" ? (
                      <Coins size={14} className="text-primary" />
                    ) : (
                      <Gift size={14} className="text-[#9b7129]" />
                    )}
                    {ACTIVITY[row.kind]}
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
const COUPON_KINDS = {
  amount_off: "Amount off",
  percent_off: "Percentage off",
  free_item: "Free item",
  bonus_points: "Bonus points",
};
const dayLabel = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
function couponOffer(row) {
  if (row.kind === "amount_off") return `${money(row.value)} off`;
  if (row.kind === "percent_off")
    return `${row.value}% off${row.max_discount_minor ? `, up to ${money(row.max_discount_minor)}` : ""}`;
  if (row.kind === "bonus_points") return `${count(row.value)} bonus points`;
  return "Free item";
}
function Coupons() {
  const request = useLoad(() => api("/coupons"));
  const [editing, setEditing] = useState(null);
  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2>Coupons</h2>
        <Button
          variant="outline"
          onClick={() =>
            setEditing({
              kind: "amount_off",
              audience: "everyone",
              max_uses_per_member: 1,
              active: false,
            })
          }
        >
          <Plus />
          Add coupon
        </Button>
      </div>
      <LoadState request={request}>
        {request.data && (
          <Card>
            <CardContent className="pt-2">
              {request.data.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Coupon</TableHead>
                      <TableHead>Who can use it</TableHead>
                      <TableHead className="text-right">Used</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Manage</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {request.data.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <p className="font-medium">
                            {row.name} ({row.code})
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {[
                              couponOffer(row),
                              row.min_spend_minor &&
                                `bills from ${money(row.min_spend_minor)}`,
                              row.ends_on && `until ${dayLabel(row.ends_on)}`,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        </TableCell>
                        <TableCell>
                          {row.audience === "everyone"
                            ? "Everyone"
                            : "Chosen members"}
                        </TableCell>
                        <TableCell className="numeric text-right">
                          {count(row.uses)}
                          {row.max_uses ? ` of ${count(row.max_uses)}` : ""}
                        </TableCell>
                        <TableCell>
                          <Badge variant={row.active ? "secondary" : "outline"}>
                            {row.active ? "Active" : "Paused"}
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
              ) : (
                <Empty
                  title="No coupons yet"
                  text="Add a coupon that staff can enter with a purchase."
                />
              )}
            </CardContent>
          </Card>
        )}
      </LoadState>
      {editing && (
        <CouponEditor
          coupon={editing}
          close={() => setEditing(null)}
          saved={() => {
            setEditing(null);
            request.reload();
          }}
        />
      )}
    </section>
  );
}

const decimal = (minor) => (minor ? String(minor / 100) : "");
function readMoney(text, label) {
  if (!text?.trim()) return null;
  const minor = toMinor(text);
  if (minor === null)
    throw new Error(`${label}: enter an amount like 200 or 199.50.`);
  return minor;
}
function readCount(text, label) {
  if (!text?.trim()) return null;
  if (!/^\d+$/.test(text.trim()))
    throw new Error(`${label}: enter a whole number.`);
  return Number(text);
}
function CouponEditor({ coupon, close, saved }) {
  const [kind, setKind] = useState(coupon.kind),
    [active, setActive] = useState(coupon.active);
  const valueLabel = {
    amount_off: "Amount off",
    percent_off: "Percent off",
    bonus_points: "Points to give",
  }[kind];
  async function submit(form) {
    const read = kind === "amount_off" ? readMoney : readCount;
    await api(`/coupons${coupon.id ? `/${coupon.id}` : ""}`, {
      method: coupon.id ? "PUT" : "POST",
      body: {
        name: form.get("name"),
        code: form.get("code"),
        kind,
        value: valueLabel ? (read(form.get("value"), valueLabel) ?? 0) : 0,
        max_discount_minor: readMoney(
          form.get("max_discount"),
          "Maximum discount",
        ),
        min_spend_minor: readMoney(form.get("min_spend"), "Minimum bill") ?? 0,
        audience: form.get("audience"),
        starts_on: form.get("starts_on") || null,
        ends_on: form.get("ends_on") || null,
        max_uses_per_member: readCount(
          form.get("max_uses_per_member"),
          "Uses per member",
        ),
        max_uses: readCount(form.get("max_uses"), "Uses in total"),
        active,
      },
    });
    toast.success("Coupon saved.");
    saved();
  }
  return (
    <FormDialog
      title={coupon.id ? "Edit coupon" : "Add a coupon"}
      description="Staff enter the code with the full bill. Points are earned on the amount left to pay."
      action="Save coupon"
      close={close}
      submit={submit}
    >
      <Field
        id="coupon-name"
        name="name"
        label="Coupon name"
        defaultValue={coupon.name}
        required
        maxLength={100}
      />
      <div className="grid grid-cols-2 gap-4">
        <Field
          id="coupon-code"
          name="code"
          label="Code"
          defaultValue={coupon.code}
          required
          maxLength={32}
          pattern="[A-Za-z0-9]{3,32}"
          title="Use 3 to 32 letters and numbers."
          autoComplete="off"
          spellCheck={false}
        />
        <Field id="coupon-kind" label="Type">
          <Select value={kind} onValueChange={setKind}>
            <SelectTrigger id="coupon-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(COUPON_KINDS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {valueLabel && (
          <Field
            key={kind}
            id="coupon-value"
            name="value"
            label={valueLabel}
            inputMode="decimal"
            defaultValue={
              kind !== coupon.kind
                ? ""
                : kind === "amount_off"
                  ? decimal(coupon.value)
                  : coupon.value
            }
            required
          />
        )}
        {kind === "percent_off" && (
          <Field
            id="coupon-max"
            name="max_discount"
            label="Maximum discount"
            inputMode="decimal"
            defaultValue={decimal(coupon.max_discount_minor)}
            placeholder="No maximum"
          />
        )}
        <Field
          id="coupon-min"
          name="min_spend"
          label="Minimum bill"
          inputMode="decimal"
          defaultValue={decimal(coupon.min_spend_minor)}
          placeholder="No minimum"
        />
        <Field id="coupon-audience" label="Who can use it">
          <Select name="audience" defaultValue={coupon.audience}>
            <SelectTrigger id="coupon-audience" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="everyone">Everyone</SelectItem>
              <SelectItem value="selected">Chosen members</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field
          id="coupon-member-uses"
          name="max_uses_per_member"
          label="Uses per member"
          type="number"
          min={1}
          max={1000}
          defaultValue={coupon.max_uses_per_member ?? ""}
          placeholder="No limit"
        />
        <Field
          id="coupon-uses"
          name="max_uses"
          label="Uses in total"
          type="number"
          min={1}
          max={1000000}
          defaultValue={coupon.max_uses ?? ""}
          placeholder="No limit"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field
          id="coupon-start"
          name="starts_on"
          label="First day"
          type="date"
          defaultValue={coupon.starts_on ?? ""}
        />
        <Field
          id="coupon-end"
          name="ends_on"
          label="Last day"
          type="date"
          defaultValue={coupon.ends_on ?? ""}
        />
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="coupon-active">Active</Label>
        <Switch
          id="coupon-active"
          checked={active}
          onCheckedChange={setActive}
        />
      </div>
    </FormDialog>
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
        description="A record of purchases, bonuses, and redemptions. Ledger entries cannot be edited or deleted."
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
      <ExtraRules />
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

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const times = (percent) => `${percent / 100}x points`;
const plural = (value, word) => `${count(value)} ${word}${value === 1 ? "" : "s"}`;
/* Each rule type: its help text, its fields, and how a saved rule reads. */
const RULES = {
  welcome: {
    label: "Welcome bonus",
    help: "Points when a new member joins.",
    fields: [["points", "Points on joining", "count"]],
    summary: (c) => `${plural(c.points, "point")} on joining`,
  },
  milestone: {
    label: "Visit milestone",
    help: "Points on every nth qualifying purchase.",
    fields: [
      ["every_visits", "Every how many purchases", "count", { min: 2, max: 1000 }],
      ["points", "Points to give", "count"],
    ],
    summary: (c) =>
      `${plural(c.points, "point")} every ${count(c.every_visits)} purchases`,
  },
  limit: {
    label: "Minimum spend or daily cap",
    help: "A purchase outside the limits is recorded, but it earns nothing. Set one limit or both.",
    fields: [
      ["min_spend_minor", "Minimum spend", "money", { empty: 0 }],
      [
        "max_per_day",
        "Earning purchases a day",
        "count",
        { empty: null, max: 100 },
      ],
    ],
    summary: (c) =>
      [
        c.min_spend_minor && `Purchases from ${money(c.min_spend_minor)}`,
        c.max_per_day && `${plural(c.max_per_day, "earning purchase")} a day`,
      ]
        .filter(Boolean)
        .join(", "),
  },
  hours: {
    label: "Quiet hours",
    help: "Multiply points on chosen days, between two times.",
    fields: [
      ["days", "Days", "days"],
      ["start", "From", "time"],
      ["end", "Until", "time"],
      ["multiplier_percent", "Multiply points by", "multiplier"],
    ],
    summary: (c) =>
      `${times(c.multiplier_percent)}, ${c.days.map((day) => WEEKDAYS[day]).join(", ")}, ${c.start} to ${c.end}`,
  },
  birthday: {
    label: "Birthday bonus",
    help: "Multiply points near a birthday. Three days before and after makes a week.",
    fields: [
      ["days_either_side", "Days before and after", "count", { min: 0, max: 30 }],
      ["multiplier_percent", "Multiply points by", "multiplier"],
    ],
    summary: (c) =>
      `${times(c.multiplier_percent)} within ${plural(c.days_either_side, "day")} of a birthday`,
  },
  referral: {
    label: "Referral",
    help: "Points for both members, once, after the new member’s first qualifying purchase.",
    fields: [
      ["referrer_points", "Points for the referrer", "count", { min: 0 }],
      ["member_points", "Points for the new member", "count", { min: 0 }],
    ],
    summary: (c) =>
      `${plural(c.referrer_points, "point")} for the referrer, ${count(c.member_points)} for the new member`,
  },
  tier: {
    label: "Tier",
    help: "Multiply points after enough purchases or spend in a recent period. Add one rule for each tier.",
    fields: [
      ["qualify_by", "Qualify by", "qualify"],
      ["threshold", "Amount needed", "threshold"],
      ["period_days", "Period in days", "count", { max: 730 }],
      ["multiplier_percent", "Multiply points by", "multiplier"],
    ],
    summary: (c) =>
      `${times(c.multiplier_percent)} after ${c.qualify_by === "spend" ? `${money(c.threshold)} spent` : plural(c.threshold, "purchase")} in ${plural(c.period_days, "day")}`,
  },
  item: {
    label: "Item bonus",
    help: "Staff enter the quantity with the purchase. Name the rule after the item.",
    fields: [["points", "Points for each item", "count"]],
    summary: (c) => `${plural(c.points, "point")} for each one`,
  },
};
function ExtraRules() {
  const request = useLoad(() => api("/rules"));
  const [editing, setEditing] = useState(null);
  return (
    <section className="mt-10 max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2>Extra rules</h2>
        <Button variant="outline" onClick={() => setEditing({})}>
          <Plus />
          Add rule
        </Button>
      </div>
      <LoadState request={request}>
        {request.data && (
          <Card>
            <CardHeader>
              <CardDescription>
                Limits apply first. When several multipliers match, the member
                gets the best one. Bonuses add up.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {request.data.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rule</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Manage</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {request.data.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="whitespace-normal">
                          <p className="font-medium">{row.name}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {RULES[row.config.kind].summary(row.config)}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={row.active ? "secondary" : "outline"}>
                            {row.active ? "Active" : "Paused"}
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
              ) : (
                <Empty
                  title="No extra rules yet"
                  text="Members earn with the program above."
                />
              )}
            </CardContent>
          </Card>
        )}
      </LoadState>
      {editing && (
        <RuleEditor
          rule={editing}
          close={() => setEditing(null)}
          saved={() => {
            setEditing(null);
            request.reload();
          }}
        />
      )}
    </section>
  );
}
function RuleEditor({ rule, close, saved }) {
  const config = rule.config || {};
  const [kind, setKind] = useState(config.kind || "welcome"),
    [active, setActive] = useState(rule.active || false),
    [days, setDays] = useState((config.days || []).map(String)),
    [qualifyBy, setQualifyBy] = useState(config.qualify_by || "visits");
  const type = RULES[kind];
  function read(form, [name, label, control, options = {}]) {
    if (control === "days") {
      if (!days.length) throw new Error("Choose at least one day.");
      return days.map(Number);
    }
    if (control === "qualify") return qualifyBy;
    const text = form.get(name);
    if (control === "time") return text;
    if (control === "multiplier") return Math.round(Number(text) * 100);
    const isMoney =
      control === "money" || (control === "threshold" && qualifyBy === "spend");
    return (isMoney ? readMoney : readCount)(text, label) ?? options.empty;
  }
  async function submit(form) {
    await api(`/rules${rule.id ? `/${rule.id}` : ""}`, {
      method: rule.id ? "PUT" : "POST",
      body: {
        name: form.get("name"),
        active,
        config: {
          kind,
          ...Object.fromEntries(
            type.fields.map((field) => [field[0], read(form, field)]),
          ),
        },
      },
    });
    toast.success("Rule saved.");
    saved();
  }
  function control([name, label, control, options = {}]) {
    const id = `rule-${name}`;
    const value = config[name];
    if (control === "days")
      return (
        <div key={name} className="col-span-2 space-y-2">
          <Label>{label}</Label>
          <ToggleGroup
            type="multiple"
            variant="outline"
            value={days}
            onValueChange={setDays}
            aria-label={label}
            className="w-full"
          >
            {WEEKDAYS.map((day, index) => (
              <ToggleGroupItem
                key={day}
                value={String(index)}
                className="flex-1 px-1"
              >
                {day}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      );
    if (control === "qualify")
      return (
        <Field key={name} id={id} label={label}>
          <Select value={qualifyBy} onValueChange={setQualifyBy}>
            <SelectTrigger id={id} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="visits">Purchases</SelectItem>
              <SelectItem value="spend">Amount spent</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      );
    const isMoney =
      control === "money" || (control === "threshold" && qualifyBy === "spend");
    const input = isMoney
      ? { inputMode: "decimal", defaultValue: decimal(value) }
      : control === "time"
        ? { type: "time", defaultValue: value }
        : control === "multiplier"
          ? {
              type: "number",
              min: 1.01,
              max: 10,
              step: 0.01,
              placeholder: "2",
              defaultValue: value && value / 100,
            }
          : {
              type: "number",
              min: options.min ?? 1,
              max: options.max ?? 100000,
              step: 1,
              defaultValue: value ?? "",
            };
    return (
      <Field
        key={`${name}-${control === "threshold" ? qualifyBy : ""}`}
        id={id}
        name={name}
        label={
          control === "threshold" && qualifyBy === "visits"
            ? "Purchases needed"
            : label
        }
        required={!("empty" in options)}
        placeholder={"empty" in options ? "No limit" : undefined}
        {...input}
      />
    );
  }
  return (
    <FormDialog
      title={rule.id ? "Edit rule" : "Add a rule"}
      description={type.help}
      action="Save rule"
      close={close}
      submit={submit}
    >
      {!rule.id && (
        <Field id="rule-kind" label="Type">
          <Select value={kind} onValueChange={setKind}>
            <SelectTrigger id="rule-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(RULES).map(([value, { label }]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <Field
        key={kind}
        id="rule-name"
        name="name"
        label="Rule name"
        defaultValue={rule.name ?? (kind === "item" ? "" : type.label)}
        required
        maxLength={100}
      />
      <div key={`${kind}-fields`} className="grid grid-cols-2 gap-4">
        {type.fields.map(control)}
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="rule-active">Active</Label>
        <Switch id="rule-active" checked={active} onCheckedChange={setActive} />
      </div>
    </FormDialog>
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
              : "Use a unique username or email, and a password of at least 12 characters."}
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
                label="Username or email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={80}
                pattern="[A-Za-z0-9._@+\-]+"
                title="Use letters, numbers, and . _ @ + - only, with no spaces."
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
