import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { api } from "@/api";
import { useAuth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
export default function Feedback() {
  const { customer } = useAuth();
  const [summary, setSummary] = useState({ average: 0, count: 0 }),
    [form, setForm] = useState({
      guest_name: "",
      phone: "",
      rating: 0,
      comment: "",
    }),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  useEffect(() => {
    api("/feedback/summary")
      .then(setSummary)
      .catch(() => {});
    if (customer)
      setForm((f) => ({
        ...f,
        guest_name: customer.name,
        phone: customer.phone,
      }));
  }, [customer]);
  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!form.rating) {
      setError("Choose a rating from one to five stars.");
      return;
    }
    setPending(true);
    try {
      await api("/feedback", { method: "POST", body: form });
      setSuccess("Thank you. Your feedback went to the café team.");
      setForm((f) => ({ ...f, comment: "", rating: 0 }));
      api("/feedback/summary")
        .then(setSummary)
        .catch(() => {});
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="page-width py-14">
      <div className="mx-auto max-w-lg">
        <h1 className="text-5xl">How was your visit?</h1>
        <p className="mt-5 leading-relaxed text-muted-foreground">
          Your comments stay with the café team. The public sees only the
          average rating.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          {summary.count
            ? `${summary.average} out of 5 from ${summary.count} ratings.`
            : "No ratings yet."}
        </p>
        <form
          onSubmit={submit}
          className="glass mt-8 space-y-5 rounded-2xl p-6"
        >
          <div className="space-y-2">
            <Label htmlFor="guest-name">Your name</Label>
            <Input
              id="guest-name"
              value={form.guest_name}
              onChange={(e) => setForm({ ...form, guest_name: e.target.value })}
              required
              maxLength={120}
              autoComplete="name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="guest-phone">Phone number (optional)</Label>
            <Input
              id="guest-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              maxLength={24}
              autoComplete="tel"
            />
          </div>
          <div className="space-y-2">
            <Label>Your rating</Label>
            <ToggleGroup
              type="single"
              value={String(form.rating)}
              onValueChange={(value) =>
                value && setForm({ ...form, rating: Number(value) })
              }
              aria-label="Your rating"
              className="justify-start"
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <ToggleGroupItem
                  key={value}
                  value={String(value)}
                  aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                >
                  <Star
                    className={
                      value <= form.rating
                        ? "fill-[#b48c48] text-[#8e6729]"
                        : "text-muted-foreground"
                    }
                  />
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <div className="space-y-2">
            <Label htmlFor="guest-comment">Your feedback</Label>
            <Textarea
              id="guest-comment"
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              maxLength={2000}
              placeholder="What worked well? What could we change?"
              className="min-h-28"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="text-sm text-primary">
              {success}
            </p>
          )}
          <Button disabled={pending} type="submit">
            {pending ? "Sending feedback…" : "Send feedback"}
          </Button>
        </form>
      </div>
    </div>
  );
}
