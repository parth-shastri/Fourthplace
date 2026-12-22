import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/api";
import { useAuth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
export default function Register() {
  const { loginCustomer, customer } = useAuth(),
    navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") === "spin" ? "/spin" : "/wallet";
  const [mode, setMode] = useState("register"),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [form, setForm] = useState({
      name: "",
      phone: "",
      email: "",
      date_of_birth: "",
      newsletter_opt_in: false,
    });
  async function submit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const data = await api(
        mode === "login" ? "/auth/customer/login" : "/customers/register",
        {
          method: "POST",
          body: mode === "login" ? { phone: form.phone } : form,
        },
      );
      loginCustomer(data.access_token, data.customer);
      navigate(next);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="page-width py-14">
      <div className="mx-auto max-w-md">
        <h1 className="text-5xl">
          {mode === "register" ? "Become a regular." : "Welcome back."}
        </h1>
        <p className="mt-5 leading-relaxed text-muted-foreground">
          Keep your website coupons and stamp card in one place. For an NFC
          membership card, ask at the counter.
        </p>
        {customer && (
          <p className="mt-4 text-sm">Signed in as {customer.name}.</p>
        )}
        <Card className="glass mt-8">
          <CardContent className="pt-6">
            <form onSubmit={submit} className="space-y-5">
              {(mode === "register"
                ? [
                    ["name", "Full name", "text", "name"],
                    ["phone", "Phone number", "tel", "tel"],
                    ["email", "Email", "email", "email"],
                    ["date_of_birth", "Date of birth", "date", "bday"],
                  ]
                : [["phone", "Phone number", "tel", "tel"]]
              ).map(([key, label, type, autoComplete]) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={`registration-${key}`}>{label}</Label>
                  <Input
                    id={`registration-${key}`}
                    type={type}
                    autoComplete={autoComplete}
                    value={form[key]}
                    onChange={(e) =>
                      setForm({ ...form, [key]: e.target.value })
                    }
                    required
                    max={
                      key === "date_of_birth"
                        ? new Date().toISOString().slice(0, 10)
                        : undefined
                    }
                  />
                </div>
              ))}
              {mode === "register" && (
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox
                    className="mt-1"
                    checked={form.newsletter_opt_in}
                    onCheckedChange={(value) =>
                      setForm({ ...form, newsletter_opt_in: Boolean(value) })
                    }
                  />
                  Email me café news and offers.
                </label>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={pending}>
                {pending
                  ? "Please wait…"
                  : mode === "register"
                    ? "Register"
                    : "Sign in"}
              </Button>
            </form>
            <Button
              variant="link"
              className="mt-5 h-auto whitespace-normal px-0 text-left"
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setError("");
              }}
            >
              {mode === "register"
                ? "Already a member? Sign in"
                : "New here? Register"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
