import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ExternalLink, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import "./admin-shell.css";

const WORKSPACES = [
  ["/admin", "Website"],
  ["/staff", "Loyalty"],
];

/**
 * The frame around the website studio and the loyalty workspace. Each item is
 * `{ id, label, icon }` and opens `${base}/${id}`. `canSwitch` shows the links
 * between the two workspaces.
 */
export default function AdminShell({
  base,
  items,
  active,
  account,
  canSwitch = true,
  onSignOut,
  children,
}) {
  const [open, setOpen] = useState(false);
  const workspace = WORKSPACES.find(([path]) => path === base)[1];
  const panel = (
    <>
      {canSwitch && (
        <nav className="admin-switch" aria-label="Workspaces">
          {WORKSPACES.map(([path, label]) => (
            <Link
              key={path}
              to={path}
              aria-current={path === base ? "true" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      <nav className="admin-nav" aria-label={`${workspace} pages`}>
        {items.map(({ id, label, icon: Icon }) => (
          <NavLink
            key={id}
            to={`${base}/${id}`}
            aria-current={id === active ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            <Icon aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="admin-account">
        <p className="admin-account-name">{account.name}</p>
        <p className="admin-account-role">{account.role}</p>
        <div className="admin-account-links">
          <Link to="/">
            <ExternalLink aria-hidden="true" />
            View website
          </Link>
          <button type="button" onClick={onSignOut}>
            <LogOut aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </>
  );
  const logo = (
    <Link to={base} className="admin-logo" aria-label={`${workspace} home`}>
      <img src="/assets/fourthplace-logo-night.svg" alt="" />
    </Link>
  );
  return (
    <div className="studio">
      <a href="#admin-content" className="skip-link">
        Skip to content
      </a>
      <aside className="admin-panel admin-sidebar">
        {logo}
        {panel}
      </aside>
      <header className="admin-topbar">
        {logo}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Open navigation"
              className="admin-menu-button"
            >
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="admin-panel admin-sheet">
            <SheetHeader className="p-0">
              <SheetTitle className="admin-sheet-title">{workspace}</SheetTitle>
              <SheetDescription className="sr-only">
                Pages, workspaces, and your account.
              </SheetDescription>
            </SheetHeader>
            {panel}
          </SheetContent>
        </Sheet>
      </header>
      <main id="admin-content" tabIndex={-1} className="studio-content">
        {children}
      </main>
    </div>
  );
}
