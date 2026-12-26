import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/api";
import { useAuth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import FormPage from "@/components/FormPage";
import { CutOut } from "@/components/Paint";
import "./register.css";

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
  const joining = mode === "register";
  return (
    <FormPage
      className="register-page"
      tone="moss"
      washes={["pine", "leaf"]}
      start={joining ? "Become" : "Welcome"}
      phrase={joining ? "a-regular" : "back"}
      phraseText={joining ? "a regular." : "back."}
      objects={
        <>
          <CutOut
            name="velvet-guava"
            className="register-guava"
            sizes="(max-width: 860px) 20vw, 11vw"
            loading="eager"
          />
          <CutOut
            name="classic-burger"
            className="register-burger"
            sizes="(max-width: 860px) 42vw, 24vw"
            loading="eager"
          />
        </>
      }
      intro={
        <>
          <p className="lede">
            Keep your website coupons and stamp card in one place. For an NFC
            membership card, ask at the counter.
          </p>
          {customer && (
            <p className="small-print">Signed in as {customer.name}.</p>
          )}
        </>
      }
      panel={
        <>
          <form onSubmit={submit}>
            {(mode === "register"
              ? [
                  ["name", "Full name", "text", "name"],
                  ["phone", "Phone number", "tel", "tel"],
                  ["email", "Email", "email", "email"],
                  ["date_of_birth", "Date of birth", "date", "bday"],
                ]
              : [["phone", "Phone number", "tel", "tel"]]
            ).map(([key, label, type, autoComplete]) => (
              <div key={key} className="form-field">
                <Label htmlFor={`registration-${key}`}>{label}</Label>
                <Input
                  id={`registration-${key}`}
                  type={type}
                  autoComplete={autoComplete}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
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
              <label className="flex items-start gap-3">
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
              <p role="alert" className="form-error">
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
        </>
      }
    />
  );
}
