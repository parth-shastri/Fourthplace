import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/api";
import { useAuth } from "@/auth";
export default function AdminLogin() {
  const { loginAdmin, admin } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const data = await api("/auth/admin/login", {
        method: "POST",
        body: Object.fromEntries(new FormData(event.currentTarget)),
      });
      loginAdmin(data.access_token, data.admin);
      navigate("/admin");
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="flex min-h-svh items-center justify-center bg-[#eaf0e6] px-5 py-12">
      <Card className="glass w-full max-w-md border-white/80">
        <CardContent className="p-7 sm:p-9">
          <Link to="/">
            <img
              src="/assets/fourthplace-logo-day.png"
              alt="Fourth Place"
              className="mb-10 w-48"
            />
          </Link>
          <h1 className="text-3xl">Website studio</h1>
          <p className="mt-3 text-muted-foreground">
            Manage the menu, gallery, offers, and guest feedback.
          </p>
          {admin && (
            <Button asChild variant="link" className="mt-4 px-0">
              <Link to="/admin">
                Continue as {admin.email}
                <ArrowUpRight />
              </Link>
            </Button>
          )}
          <form onSubmit={submit} className="mt-7 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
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
          <div className="mt-7 flex justify-between gap-4 border-t border-border pt-5 text-sm">
            <Link to="/" className="underline">
              Café website
            </Link>
            <Link to="/staff" className="underline">
              NFC loyalty counter
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
