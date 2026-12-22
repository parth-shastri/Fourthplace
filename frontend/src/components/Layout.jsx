import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, ArrowUpRight, MapPin, Phone, LogOut } from "lucide-react";
import { SiInstagram, SiWhatsapp } from "@icons-pack/react-simple-icons";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { site } from "@/lib/site";
import { useAuth } from "../auth.jsx";
const links = [
  ["/menu", "Menu"],
  ["/about", "Our story"],
  ["/spin", "Spin"],
  ["/#sketchbook", "Sketchbook"],
  ["/feedback", "Guestbook"],
  ["/location", "Find us"],
];
export default function Layout() {
  const [open, setOpen] = useState(false);
  const { customer, logoutCustomer } = useAuth();
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="public-header">
        <div className="page-width flex min-h-22 items-center justify-between gap-5">
          <Link to="/" aria-label="Fourth Place home">
            <img
              src="/assets/fourthplace-logo-night.png"
              alt="Fourth Place"
              className="w-40 sm:w-48"
              width="512"
              height="201"
            />
          </Link>
          <nav
            className="hidden items-center gap-5 lg:flex"
            aria-label="Main navigation"
          >
            {links.map(([to, label]) =>
              to.includes("#") ? (
                <Link key={to} to={to}>
                  {label}
                </Link>
              ) : (
                <NavLink key={to} to={to}>
                  {label}
                </NavLink>
              ),
            )}
          </nav>
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              className="header-join hidden sm:inline-flex"
            >
              <Link to={customer ? "/wallet" : "/register"}>
                {customer ? "Your wallet" : "Become a regular"}
                <ArrowUpRight />
              </Link>
            </Button>
            {customer && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Sign out"
                onClick={logoutCustomer}
                className="hidden text-white hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                <LogOut />
              </Button>
            )}
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-white lg:hidden"
                  aria-label="Open navigation"
                >
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Fourth Place</SheetTitle>
                  <SheetDescription>
                    Art, food, and music in Satara.
                  </SheetDescription>
                </SheetHeader>
                <nav
                  className="flex flex-col gap-2 p-6"
                  aria-label="Mobile navigation"
                >
                  {[
                    ...links,
                    [
                      customer ? "/wallet" : "/register",
                      customer ? "Your wallet" : "Become a regular",
                    ],
                  ].map(([to, label]) => (
                    <Button
                      key={to}
                      asChild
                      variant="ghost"
                      className="justify-start"
                      onClick={() => setOpen(false)}
                    >
                      <Link to={to}>{label}</Link>
                    </Button>
                  ))}
                  {customer && (
                    <Button
                      variant="ghost"
                      className="justify-start"
                      onClick={() => {
                        logoutCustomer();
                        setOpen(false);
                      }}
                    >
                      Sign out <LogOut />
                    </Button>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <main id="main-content">
        <Outlet />
      </main>
      <footer className="public-footer mt-20">
        <div className="page-width grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <img
              src="/assets/fourthplace-logo-night.png"
              alt="Fourth Place"
              className="w-52"
              width="512"
              height="201"
            />
            <p className="mt-5 max-w-xs text-muted-foreground">
              Art, food, and music.
              <br />A table in Satara, whenever you need one.
            </p>
          </div>
          <div>
            <h2 className="text-lg">Come over</h2>
            <p className="mt-4 text-muted-foreground">{site.address}</p>
            <p className="mt-2 text-muted-foreground">{site.hours}</p>
            <Button asChild variant="link" className="mt-3 px-0">
              <a href={site.maps} target="_blank" rel="noreferrer">
                <MapPin />
                Get directions
                <ArrowUpRight />
              </a>
            </Button>
          </div>
          <div>
            <h2 className="text-lg">Keep in touch</h2>
            <div className="mt-4 flex flex-col items-start gap-3">
              <a
                className="flex min-h-9 items-center gap-3"
                href={site.instagram}
                target="_blank"
                rel="noreferrer"
              >
                <SiInstagram size={19} aria-hidden="true" />
                Instagram
                <ArrowUpRight size={14} />
              </a>
              <a
                className="flex min-h-9 items-center gap-3"
                href={site.whatsapp}
                target="_blank"
                rel="noreferrer"
              >
                <SiWhatsapp size={19} aria-hidden="true" />
                WhatsApp
                <ArrowUpRight size={14} />
              </a>
              <a
                className="flex min-h-9 items-center gap-3"
                href="tel:+918006006989"
              >
                <Phone size={18} />
                {site.phone}
              </a>
            </div>
          </div>
        </div>
        <div className="page-width flex flex-wrap items-center justify-between gap-4 border-t border-border py-6 text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} Fourth Place Art Cafe</span>
          <div className="flex gap-6">
            <Link to="/feedback">Leave feedback</Link>
            <Link to="/staff">Staff counter</Link>
            <Link to="/admin">Website admin</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
