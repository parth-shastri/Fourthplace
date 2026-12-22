import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../../api";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { menuSections } from "@/lib/site";
import {
  ActionConfirmation,
  confirmAction,
} from "@/components/ActionConfirmation";
import { useAuth } from "../../auth.jsx";

const TABS = ["Overview", "Guests", "Guestbook", "Offers", "Menu", "Gallery"];
const PIE_COLORS = [
  "#6f9f7a",
  "#a9bf8e",
  "#b49a61",
  "#47745a",
  "#e9e1d2",
  "#234234",
];

function authOpts() {
  return { auth: true, role: "admin" };
}

async function uploadImage(file) {
  const body = new FormData();
  body.append("file", file);
  const result = await api("/admin/upload", {
    method: "POST",
    body,
    ...authOpts(),
  });
  return result.url;
}

export default function AdminStudio() {
  const { admin, logoutAdmin } = useAuth();
  const [tab, setTab] = useState("Overview");
  return (
    <div className="studio legacy-studio">
      <header className="border-b border-border bg-white/70">
        <div className="page-width flex min-h-20 flex-wrap items-center justify-between gap-4 py-4">
          <Link to="/">
            <img
              src="/assets/fourthplace-logo-day.png"
              alt="Fourth Place"
              className="w-40"
            />
          </Link>
          <div className="flex items-center gap-3">
            <Button asChild variant="outline">
              <Link to="/staff">
                NFC loyalty
                <ArrowUpRight />
              </Link>
            </Button>
            <Button variant="ghost" onClick={logoutAdmin}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <div className="page-width py-9">
        <div className="mb-7">
          <h1 className="text-4xl">Website studio</h1>
          <p className="mt-3 text-muted-foreground">
            Menu, gallery, guest feedback, and offers. Signed in as{" "}
            {admin?.email}.
          </p>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-8 flex h-auto w-full justify-start overflow-x-auto p-1">
            {TABS.map((t) => (
              <TabsTrigger key={t} value={t} className="min-h-10 px-5">
                {t}
              </TabsTrigger>
            ))}
          </TabsList>
          {tab === "Overview" && <Overview />}
          {tab === "Guests" && <Guests />}
          {tab === "Guestbook" && <Guestbook />}
          {tab === "Offers" && <Offers />}
          {tab === "Menu" && <MenuAdmin />}
          {tab === "Gallery" && <GalleryAdmin />}
        </Tabs>
      </div>
      <ActionConfirmation />
    </div>
  );
}

function Overview() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/admin/analytics", authOpts())
      .then(setData)
      .catch((e) => setErr(e.message));
  }, []);

  const pie = useMemo(
    () =>
      Object.entries(data?.prize_breakdown || {}).map(([name, value]) => ({
        name,
        value,
      })),
    [data],
  );

  if (err) return <p className="text-terracotta">{err}</p>;
  if (!data) return <p className="opacity-70">Gathering the house numbers…</p>;

  return (
    <div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Regulars" value={data.total_customers} />
        <Stat label="Average rating" value={data.average_rating} />
        <Stat label="Guestbook notes" value={data.feedback_count} />
        <Stat
          label="Spin wins"
          value={`${data.spin_wins} / ${data.spin_total}`}
        />
      </div>
      <div className="grid lg:grid-cols-2 gap-8 mt-10">
        <div className="h-72 paper-card rounded-2xl p-4 text-ink">
          <p className="text-xs uppercase tracking-widest mb-3">
            Feedback volume
          </p>
          <ResponsiveContainer width="100%" height="90%">
            <LineChart data={data.feedback_trend}>
              <CartesianGrid stroke="#d5ddd2" />
              <XAxis dataKey="date" tick={{ fill: "#52665c", fontSize: 10 }} />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#52665c", fontSize: 10 }}
              />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#246950"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="h-72 paper-card rounded-2xl p-4 text-ink">
          <p className="text-xs uppercase tracking-widest mb-3">
            Wheel landings
          </p>
          {pie.length === 0 ? (
            <p className="opacity-60 text-sm mt-8">No spins yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="90%">
              <PieChart>
                <Pie
                  data={pie}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={80}
                >
                  {pie.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="paper-card rounded-2xl p-5">
      <p className="text-[10px] uppercase tracking-[0.3em] opacity-70">
        {label}
      </p>
      <p className="font-display italic text-4xl mt-2">{value}</p>
    </div>
  );
}

function Guests() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState("");
  const [stampMsg, setStampMsg] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      api(
        `/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`,
        authOpts(),
      )
        .then(setRows)
        .catch((e) => setErr(e.message));
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  async function awardStamp(customerId) {
    setStampMsg("");
    try {
      const result = await api(`/admin/customers/${customerId}/loyalty-stamp`, {
        method: "POST",
        ...authOpts(),
      });
      setStampMsg(result.message);
    } catch (e) {
      setStampMsg(e.message);
    }
  }

  async function resetLoyalty(customerId) {
    if (
      !(await confirmAction(
        "Reset this full loyalty card and allow one new spin?",
      ))
    )
      return;
    setStampMsg("");
    try {
      const result = await api(`/admin/customers/${customerId}/loyalty-reset`, {
        method: "POST",
        ...authOpts(),
      });
      setStampMsg(result.message);
    } catch (e) {
      setStampMsg(e.message);
    }
  }

  async function deleteGuest(customerId, customerName) {
    if (
      !(await confirmAction(
        `Are you sure you want to delete guest "${customerName}"? This will permanently remove their records.`,
      ))
    )
      return;
    setStampMsg("");
    try {
      const result = await api(`/admin/customers/${customerId}`, {
        method: "DELETE",
        ...authOpts(),
      });
      setStampMsg(result.message || "Guest deleted.");
      setRows((current) => current.filter((guest) => guest.id !== customerId));
    } catch (e) {
      setStampMsg(e.message);
    }
  }

  return (
    <div>
      <Input
        placeholder="Search name or phone"
        className="w-full max-w-md bg-transparent border-b border-cream/20 py-3 outline-none"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {err && <p className="text-terracotta mt-3">{err}</p>}
      <div className="overflow-x-auto mt-6">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase tracking-widest opacity-60">
            <tr>
              <th className="py-2">Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Birthday</th>
              <th>Loyalty</th>
              <th>Reset</th>
              <th>Delete</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t border-cream/10">
                <td className="py-3">{c.name}</td>
                <td>{c.phone}</td>
                <td className="text-xs opacity-80">{c.email || " - "}</td>
                <td>{c.date_of_birth}</td>
                <td>
                  <Button
                    type="button"
                    className="text-xs uppercase tracking-widest text-amber"
                    onClick={() => awardStamp(c.id)}
                  >
                    Stamp
                  </Button>
                </td>
                <td>
                  <Button
                    type="button"
                    disabled={c.loyalty_stamps < c.loyalty_goal}
                    title={
                      c.loyalty_stamps < c.loyalty_goal
                        ? `Needs ${c.loyalty_goal - c.loyalty_stamps} more stamp${c.loyalty_goal - c.loyalty_stamps === 1 ? "" : "s"}`
                        : "Reset full card"
                    }
                    className="text-xs uppercase tracking-widest text-terracotta disabled:opacity-30 disabled:cursor-not-allowed"
                    onClick={() => resetLoyalty(c.id)}
                  >
                    Reset
                  </Button>
                </td>
                <td>
                  <Button
                    type="button"
                    className="text-xs uppercase tracking-widest text-red-400 hover:text-red-300"
                    onClick={() => deleteGuest(c.id, c.name)}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {stampMsg && <p className="text-sm text-gold mt-3">{stampMsg}</p>}
    </div>
  );
}

function Guestbook() {
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState("");
  const [selected, setSelected] = useState([]);

  function load() {
    setErr("");
    api("/admin/feedback", authOpts())
      .then((data) => {
        setRows(data);
        setErr("");
      })
      .catch((e) => setErr(e.message));
  }

  useEffect(() => {
    load();
  }, []);

  function toggleSelect(id) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function selectAll() {
    if (selected.length === rows.length) {
      setSelected([]);
      return;
    }
    setSelected(rows.map((row) => row.id));
  }

  async function deleteSelected() {
    if (selected.length === 0) return;
    const confirmed = await confirmAction(
      `Delete ${selected.length} guestbook note(s)?`,
    );
    if (!confirmed) return;

    setErr("");

    try {
      await Promise.all(
        selected.map((id) =>
          api(`/admin/feedback/${id}`, { method: "DELETE", ...authOpts() }),
        ),
      );
      setSelected([]);
      load();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="space-y-4">
      {err && <p className="text-terracotta">{err}</p>}

      {rows.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-b border-cream/20 pb-3">
          <label className="flex items-center gap-2 text-sm">
            <Input
              type="checkbox"
              checked={selected.length === rows.length && rows.length > 0}
              onChange={selectAll}
            />
            Select all
          </label>

          <Button
            type="button"
            className="text-xs uppercase tracking-widest text-red-400 disabled:opacity-40"
            disabled={selected.length === 0}
            onClick={deleteSelected}
          >
            Delete selected
          </Button>
        </div>
      )}

      {rows.map((f) => (
        <article key={f.id} className="paper-card rounded-2xl p-5 text-ink">
          <div className="flex items-start gap-3 text-sm">
            <Input
              type="checkbox"
              checked={selected.includes(f.id)}
              onChange={() => toggleSelect(f.id)}
              aria-label={`Select note by ${f.guest_name}`}
            />
            <div>
              <p className="font-display text-xl">{f.guest_name}</p>
              <p className="text-gold mt-1">{"★".repeat(f.rating)}</p>
            </div>
          </div>
          <p className="mt-2 opacity-85">{f.comment || " - "}</p>
          <p className="text-xs opacity-50 mt-3">
            {new Date(f.created_at).toLocaleString()}
          </p>
        </article>
      ))}
      {rows.length === 0 && <p className="opacity-70">No notes yet.</p>}
    </div>
  );
}

function Offers() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    discount: "",
    scheduled_at: "",
    send_now: false,
  });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  function load() {
    api("/offers", authOpts())
      .then(setRows)
      .catch((e) => setErr(e.message));
  }

  useEffect(load, []);

  async function create(e) {
    e.preventDefault();
    setMsg("");
    const body = {
      ...form,
      scheduled_at: form.scheduled_at
        ? new Date(form.scheduled_at).toISOString()
        : null,
    };
    try {
      await api("/offers", { method: "POST", body, ...authOpts() });
      setForm({
        title: "",
        description: "",
        discount: "",
        scheduled_at: "",
        send_now: false,
      });
      setMsg("Offer saved.");
      load();
    } catch (ex) {
      setMsg(ex.message);
    }
  }

  async function launch(id) {
    setMsg("");
    try {
      await api(`/offers/${id}/launch`, {
        method: "POST",
        auth: true,
        role: "admin",
      });
      setMsg("Email batch finished. Check the recipient inboxes.");
      load();
    } catch (ex) {
      setMsg(ex.message);
    }
  }

  async function deleteOffer(id) {
    const confirmed = await confirmAction("Delete this offer permanently?");
    if (!confirmed) return;
    setMsg("");
    try {
      await api(`/offers/${id}`, { method: "DELETE", ...authOpts() });
      setMsg("Offer deleted.");
      load();
    } catch (ex) {
      setMsg(ex.message);
    }
  }

  return (
    <div className="grid lg:grid-cols-2 gap-10">
      {err && <p className="text-terracotta lg:col-span-2">{err}</p>}
      <form onSubmit={create} className="space-y-4">
        <h2 className="font-display italic text-3xl">Compose an offer</h2>
        <Input
          required
          placeholder="Title"
          className="w-full bg-transparent border-b border-cream/20 py-2 outline-none"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <Input
          required
          placeholder="Discount line"
          className="w-full bg-transparent border-b border-cream/20 py-2 outline-none"
          value={form.discount}
          onChange={(e) => setForm({ ...form, discount: e.target.value })}
        />
        <Textarea
          placeholder="Description for the email"
          className="w-full bg-transparent border border-cream/20 rounded-xl p-3 min-h-[100px] outline-none"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <label className="block text-sm opacity-80">
          Schedule (optional)
          <Input
            type="datetime-local"
            className="w-full bg-transparent border-b border-cream/20 py-2 outline-none"
            value={form.scheduled_at}
            onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Input
            type="checkbox"
            checked={form.send_now}
            onChange={(e) => setForm({ ...form, send_now: e.target.checked })}
          />
          Send now via email
        </label>
        <Button
          type="submit"
          className="ink-btn px-6 py-3 rounded-full bg-terracotta text-cream text-xs uppercase tracking-widest"
        >
          Save offer
        </Button>
        {msg && <p className="text-sm text-gold">{msg}</p>}
      </form>
      <div className="space-y-3">
        {rows.map((o) => (
          <article key={o.id} className="paper-card rounded-2xl p-4">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-display text-xl">{o.title}</p>
                <p className="text-sm opacity-70">{o.discount}</p>
                <p className="text-xs mt-2 uppercase tracking-widest">
                  {o.status} , emails sent {o.emails_sent ?? o.sms_sent ?? 0} ,
                  failed {o.emails_failed ?? o.sms_failed ?? 0}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {o.status !== "sent" && (
                  <Button
                    type="button"
                    className="text-xs uppercase tracking-widest"
                    onClick={() => launch(o.id)}
                  >
                    Launch
                  </Button>
                )}
                <Button
                  type="button"
                  className="text-xs uppercase tracking-widest text-red-400"
                  onClick={() => deleteOffer(o.id)}
                >
                  Delete
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

const emptyMenu = {
  name: "",
  description: "",
  category: "beverages",
  section: "hot-coffee",
  dietary: "",
  is_bestseller: false,
  is_spicy: false,
  price_on_request: false,
  variants: [],
  price: "",
  image_url: "",
  is_available: true,
  sort_order: 0,
  image_file: null,
};

function MenuAdmin() {
  const [rows, setRows] = useState([]),
    [query, setQuery] = useState(""),
    [form, setForm] = useState(null),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  async function load() {
    try {
      setRows(await api("/menu/all", authOpts()));
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const visible = rows.filter((row) =>
    `${row.name} ${row.section}`.toLowerCase().includes(query.toLowerCase()),
  );
  async function save(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const image_url = form.image_file
        ? await uploadImage(form.image_file)
        : form.image_url;
      const body = {
        ...form,
        image_url,
        price: form.price_on_request ? 0 : Number(form.price),
        sort_order: Number(form.sort_order) || 0,
        variants: (form.variants || []).map((v) => ({
          name: v.name,
          price: Number(v.price),
        })),
      };
      delete body.id;
      delete body.image_file;
      await api(`/menu${form.id ? `/${form.id}` : ""}`, {
        method: form.id ? "PUT" : "POST",
        body,
        ...authOpts(),
      });
      toast.success("Menu item saved.");
      setForm(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  async function remove(row) {
    if (!(await confirmAction(`Delete ${row.name} from the menu?`))) return;
    try {
      await api(`/menu/${row.id}`, { method: "DELETE", ...authOpts() });
      await load();
      toast.success("Menu item deleted.");
    } catch (e) {
      toast.error(e.message);
    }
  }
  const change = (name, value) =>
    setForm((current) => ({ ...current, [name]: value }));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl">The menu</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {rows.filter((row) => row.is_available).length} available items.
            Prices are in rupees.
          </p>
        </div>
        <Button onClick={() => setForm({ ...emptyMenu })}>Add menu item</Button>
      </div>
      <Input
        className="mb-5 max-w-md"
        placeholder="Search menu items"
        aria-label="Search menu items"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {error && !form && (
        <p role="alert" className="mb-4 text-destructive">
          {error}
        </p>
      )}
      <div className="overflow-hidden rounded-xl border border-border bg-white/80">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Manage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <p className="font-medium">{row.name}</p>
                  <p className="mt-1 max-w-md text-xs text-muted-foreground">
                    {row.description}
                  </p>
                </TableCell>
                <TableCell>
                  {menuSections.find(([id]) => id === row.section)?.[1] ||
                    row.category}
                </TableCell>
                <TableCell className="numeric whitespace-nowrap">
                  {row.price_on_request
                    ? "Ask at the counter"
                    : `₹${row.price}`}
                </TableCell>
                <TableCell>
                  <Badge variant={row.is_available ? "secondary" : "outline"}>
                    {row.is_available ? "Available" : "Hidden"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setError("");
                        setForm({ ...row, image_file: null });
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => remove(row)}
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!visible.length && (
          <p className="p-10 text-center text-muted-foreground">
            No menu items match this search.
          </p>
        )}
      </div>
      <Dialog
        open={Boolean(form)}
        onOpenChange={(open) => !open && !pending && setForm(null)}
      >
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {form?.id ? "Edit menu item" : "Add menu item"}
            </DialogTitle>
            <DialogDescription>
              Use a clear description and the current menu price. An image is
              optional.
            </DialogDescription>
          </DialogHeader>
          {form && (
            <form onSubmit={save} className="space-y-4">
              <div>
                <Label htmlFor="menu-name">Name</Label>
                <Input
                  id="menu-name"
                  className="mt-2"
                  value={form.name}
                  onChange={(e) => change("name", e.target.value)}
                  required
                  maxLength={160}
                />
              </div>
              <div>
                <Label htmlFor="menu-description">Description</Label>
                <Textarea
                  id="menu-description"
                  className="mt-2"
                  value={form.description}
                  onChange={(e) => change("description", e.target.value)}
                  maxLength={2000}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="menu-section">Section</Label>
                  <NativeSelect
                    id="menu-section"
                    className="mt-2"
                    value={form.section}
                    onChange={(e) => {
                      const section = e.target.value;
                      setForm((f) => ({
                        ...f,
                        section,
                        category:
                          section === "art"
                            ? "art"
                            : section === "add-ons"
                              ? "add-ons"
                              : ["hot-coffee", "cold-coffee"].includes(section)
                                ? "coffee"
                                : section === "coolers"
                                  ? "beverages"
                                  : "food",
                      }));
                    }}
                  >
                    {menuSections.map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div>
                  <Label htmlFor="menu-diet">Dietary label</Label>
                  <NativeSelect
                    id="menu-diet"
                    className="mt-2"
                    value={form.dietary}
                    onChange={(e) => change("dietary", e.target.value)}
                  >
                    <option value="">Not specified</option>
                    <option value="vegetarian">Vegetarian</option>
                    <option value="egg">Contains egg</option>
                    <option value="non-vegetarian">Non-vegetarian</option>
                  </NativeSelect>
                </div>
                <div>
                  <Label htmlFor="menu-price">Price (INR)</Label>
                  <Input
                    id="menu-price"
                    type="number"
                    min="0"
                    step="0.01"
                    className="mt-2"
                    value={form.price}
                    disabled={form.price_on_request}
                    required={!form.price_on_request}
                    onChange={(e) => change("price", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="menu-order">Display order</Label>
                  <Input
                    id="menu-order"
                    type="number"
                    step="1"
                    className="mt-2"
                    value={form.sort_order}
                    onChange={(e) => change("sort_order", e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["is_available", "Available"],
                  ["price_on_request", "Ask at the counter"],
                  ["is_bestseller", "Bestseller"],
                  ["is_spicy", "Spicy"],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2">
                    <Checkbox
                      checked={form[key]}
                      onCheckedChange={(value) => change(key, Boolean(value))}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="rounded-lg border border-border p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <Label>Sizes or flavors</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      change("variants", [
                        ...(form.variants || []),
                        { name: "", price: form.price || 0 },
                      ])
                    }
                  >
                    Add option
                  </Button>
                </div>
                {form.variants?.length ? (
                  form.variants.map((variant, index) => (
                    <div key={index} className="mt-2 flex gap-2">
                      <Input
                        aria-label={`Option ${index + 1} name`}
                        placeholder="Small, medium, or flavor"
                        value={variant.name}
                        required
                        maxLength={80}
                        onChange={(e) =>
                          change(
                            "variants",
                            form.variants.map((v, i) =>
                              i === index ? { ...v, name: e.target.value } : v,
                            ),
                          )
                        }
                      />
                      <Input
                        aria-label={`Option ${index + 1} price`}
                        className="w-28"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={variant.price}
                        onChange={(e) =>
                          change(
                            "variants",
                            form.variants.map((v, i) =>
                              i === index ? { ...v, price: e.target.value } : v,
                            ),
                          )
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() =>
                          change(
                            "variants",
                            form.variants.filter((_, i) => i !== index),
                          )
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No size or flavor options.
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="menu-image">Image (optional)</Label>
                <Input
                  id="menu-image"
                  type="file"
                  className="mt-2"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) =>
                    change("image_file", e.target.files?.[0] || null)
                  }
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
                  onClick={() => setForm(null)}
                  disabled={pending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "Saving…" : "Save menu item"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function GalleryAdmin() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({
    title: "",
    image_url: "",
    caption: "",
    sort_order: 0,
    image_file: null,
  });
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  function load() {
    api("/admin/gallery", authOpts())
      .then(setRows)
      .catch((e) => setErr(e.message));
  }
  useEffect(load, []);

  async function add(e) {
    e.preventDefault();
    setMsg("");
    try {
      if (!form.image_file) throw new Error("Choose an image first");
      const imageUrl = await uploadImage(form.image_file);
      await api("/admin/gallery", {
        method: "POST",
        body: {
          ...form,
          image_url: imageUrl,
          sort_order: Number(form.sort_order) || 0,
        },
        ...authOpts(),
      });
      setForm({
        title: "",
        image_url: "",
        caption: "",
        sort_order: 0,
        image_file: null,
      });
      setMsg("Image added.");
      load();
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function remove(id) {
    await api(`/admin/gallery/${id}`, { method: "DELETE", ...authOpts() });
    load();
  }

  return (
    <div>
      {err && <p className="text-terracotta mb-4">{err}</p>}
      {msg && <p className="text-gold mb-4">{msg}</p>}
      <form onSubmit={add} className="grid sm:grid-cols-2 gap-3 max-w-2xl">
        <label className="text-sm opacity-80 sm:col-span-2">
          Gallery image
          <Input
            required
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="w-full mt-2 text-sm"
            onChange={(e) =>
              setForm({ ...form, image_file: e.target.files?.[0] || null })
            }
          />
        </label>
        <Input
          placeholder="Title"
          className="bg-transparent border-b border-cream/20 py-2 outline-none"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <Input
          placeholder="Caption"
          className="bg-transparent border-b border-cream/20 py-2 outline-none"
          value={form.caption}
          onChange={(e) => setForm({ ...form, caption: e.target.value })}
        />
        <Button
          type="submit"
          className="ink-btn px-6 py-2 rounded-full bg-terracotta text-cream text-xs uppercase tracking-widest"
        >
          Add to gallery
        </Button>
      </form>
      <div className="grid sm:grid-cols-3 gap-4 mt-8">
        {rows.map((img) => (
          <figure key={img.id} className="relative">
            <img
              src={img.image_url}
              alt={img.title}
              className="w-full h-40 object-cover rounded-xl"
            />
            <figcaption className="text-xs mt-1">{img.title}</figcaption>
            <Button
              type="button"
              className="text-xs uppercase tracking-widest mt-1"
              onClick={() => remove(img.id)}
            >
              Delete
            </Button>
          </figure>
        ))}
      </div>
    </div>
  );
}
