import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { api } from "@/api";
import { useAuth } from "@/auth";
import FormPage from "@/components/FormPage";
import { CutOut } from "@/components/Paint";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import "./feedback.css";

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
    <FormPage
      className="feedback-page"
      washes={["honey", "sage"]}
      start="How was"
      phrase="your-visit"
      phraseText="your visit?"
      objects={
        <CutOut
          name="toasted-sandwich"
          className="feedback-plate"
          sizes="(max-width: 860px) 70vw, 44vw"
          alt="Toasted sandwich and fries with a Fourth Place flag"
          loading="eager"
        />
      }
      intro={
        <>
          <p className="lede">
            Your comments stay with the café team. The public sees only the
            average rating.
          </p>
          <p className="small-print">
            {summary.count
              ? `${summary.average} out of 5 from ${summary.count} ratings.`
              : "No ratings yet."}
          </p>
        </>
      }
      panel={
        <form onSubmit={submit}>
          <div className="form-field">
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
          <div className="form-field">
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
          <div className="form-field">
            <Label>Your rating</Label>
            <ToggleGroup
              type="single"
              value={String(form.rating)}
              onValueChange={(value) =>
                value && setForm({ ...form, rating: Number(value) })
              }
              aria-label="Your rating"
              className="rating"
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
                        ? "rating-star is-filled"
                        : "rating-star"
                    }
                  />
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <div className="form-field">
            <Label htmlFor="guest-comment">Your feedback</Label>
            <Textarea
              id="guest-comment"
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              maxLength={2000}
              placeholder="What worked well? What could we change?"
            />
          </div>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="form-success">
              {success}
            </p>
          )}
          <Button disabled={pending} type="submit">
            {pending ? "Sending feedback…" : "Send feedback"}
          </Button>
        </form>
      }
    />
  );
}
