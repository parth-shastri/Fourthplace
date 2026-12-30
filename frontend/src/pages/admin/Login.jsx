import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import TeamDoor from "@/components/TeamDoor";
import { CutOut } from "@/components/Paint";
import { api } from "@/api";
import { useAuth } from "@/auth";
import { wakeServer } from "@/lib/server";
export default function AdminLogin() {
  const { loginAdmin, admin } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  // Start the server while the person types.
  useEffect(() => {
    wakeServer().catch(() => {});
  }, []);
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
    <TeamDoor
      className="studio-door"
      tone="honey"
      washes={["honey", "cream"]}
      start="Website"
      phrase="studio"
      phraseText="studio"
      objects={
        <>
          <CutOut
            name="small-canvas"
            className="studio-door-canvas"
            sizes="20vw"
          />
          <CutOut
            name="velvet-guava"
            className="studio-door-guava"
            sizes="10vw"
          />
        </>
      }
      intro={
        <>
          <p className="lede">
            Manage the menu, gallery, offers, and guest feedback.
          </p>
          {admin && (
            <Button asChild variant="link" className="h-auto px-0">
              <Link to="/admin">Continue as {admin.email}</Link>
            </Button>
          )}
        </>
      }
      panel={
        <>
          <form onSubmit={submit}>
            <div className="form-field">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                required
              />
            </div>
            <div className="form-field">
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
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <div className="team-door-links">
            <Link to="/">Café website</Link>
            <Link to="/staff">NFC loyalty counter</Link>
          </div>
        </>
      }
    />
  );
}
