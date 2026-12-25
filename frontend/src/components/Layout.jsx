import { useRef, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, LogOut, X, ArrowRight, WalletCards } from "lucide-react";
import { SiInstagram, SiWhatsapp } from "@icons-pack/react-simple-icons";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import "./public-navigation.css";
import "./public-buttons.css";
import "./glass-wash.css";
import "./canvas-surfaces.css";
import "./gallery-refinement.css";
import "./handwritten-accents.css";
import { site } from "@/lib/site";
import { imageProps } from "@/lib/media";
import { useAuth } from "../auth.jsx";
const links = [
  ["/menu", "Menu"],
  ["/about", "Our story"],
  ["/events", "Events"],
  ["/spin", "Spin"],
  ["/#sketchbook", "Sketchbook"],
  ["/feedback", "Guestbook"],
  ["/location", "Find us"],
];
export default function Layout() {
  const [open, setOpen] = useState(false);
  const menuTrigger = useRef(null);
  const destination = useRef(null);
  const { customer, logoutCustomer } = useAuth();
  function closeNavigation(to) {
    destination.current = to.includes("#") ? to.split("#")[1] : null;
    setOpen(false);
  }
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="public-header paint-glass">
        <div className="page-width flex min-h-22 items-center justify-between gap-5">
          <Link to="/" aria-label="Fourth Place home">
            <img
              src="/assets/fourthplace-logo-night.svg"
              alt="Fourth Place"
              className="w-40 sm:w-48"
              width="512"
              height="201"
            />
          </Link>
          <nav
            className="hidden items-center gap-5 xl:flex"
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
              variant="ghost"
              className="header-join paint-glass hidden sm:inline-flex"
            >
              <Link to={customer ? "/wallet" : "/register"}>
                {customer ? "Your wallet" : "Become a regular"}
                <span className="button-icon" aria-hidden="true"><ArrowRight className="join-arrow size-4" /></span>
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
                  className="navigation-toggle paint-glass xl:hidden"
                  ref={menuTrigger}
                  aria-label="Open navigation"
                  aria-expanded={open}
                >
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent
                className="mobile-navigation paint-glass"
                showCloseButton={false}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  menuTrigger.current?.focus({ preventScroll: true });
                  const hash = destination.current;
                  destination.current = null;
                  if (hash) requestAnimationFrame(() => {
                    const target = document.getElementById(hash);
                    target?.scrollIntoView({ behavior: "instant" });
                    target?.focus({ preventScroll: true });
                  });
                }}
              >
                <SheetHeader className="mobile-navigation-header">
                  <SheetTitle className="sr-only">Fourth Place navigation</SheetTitle>
                  <Link to="/" onClick={() => setOpen(false)} aria-label="Fourth Place home">
                    <img src="/assets/fourthplace-logo-night.svg" width="512" height="201" alt="Fourth Place" />
                  </Link>
                  <SheetDescription className="sr-only">
                    Art, food, and music in Satara.
                  </SheetDescription>
                  <SheetClose asChild>
                    <Button variant="ghost" size="icon" className="navigation-close" aria-label="Close navigation">
                      <X aria-hidden="true" />
                    </Button>
                  </SheetClose>
                </SheetHeader>
                <nav
                  className="mobile-navigation-links"
                  aria-label="Mobile navigation"
                >
                  {links.map(([to, label]) =>
                    to.includes("#") ? (
                      <Link key={to} to={to} onClick={() => closeNavigation(to)}>{label}</Link>
                    ) : (
                      <NavLink key={to} to={to} onClick={() => closeNavigation(to)}>{label}</NavLink>
                    ),
                  )}
                </nav>
                <div className="mobile-navigation-bottom">
                  <p className="mobile-navigation-lettering">
                    <img src="/assets/lettering/art-food-music.svg" alt="Art, food, music" width="837" height="120" />
                  </p>
                  <div className="mobile-navigation-account" role="group" aria-label={customer ? "Your account" : "Membership"}>
                    <Button asChild variant="ghost" className="navigation-account-action navigation-account-primary paint-glass">
                      <Link to={customer ? "/wallet" : "/register"} onClick={() => setOpen(false)}>
                        <WalletCards className="account-icon" aria-hidden="true" />
                        <span>{customer ? "Your wallet" : "Become a regular"}</span>
                        <ArrowRight className="account-arrow" aria-hidden="true" />
                      </Link>
                    </Button>
                    {customer && (
                      <Button
                        variant="ghost"
                        className="navigation-account-action navigation-account-signout"
                        onClick={() => {
                          logoutCustomer();
                          setOpen(false);
                        }}
                      >
                        <LogOut className="account-icon" aria-hidden="true" />
                        <span>Sign out</span>
                      </Button>
                    )}
                  </div>
                  <div className="mobile-navigation-socials">
                    <a href={site.instagram} target="_blank" rel="noreferrer"><SiInstagram size={19} /> Instagram</a>
                    <a href={site.whatsapp} target="_blank" rel="noreferrer"><SiWhatsapp size={19} /> WhatsApp</a>
                  </div>
                  <p className="mobile-navigation-hours">Shaniwar Peth, Satara<br />{site.hours}</p>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <main id="main-content">
        <Outlet />
      </main>
      <footer id="footer" className="public-footer footer-panel mt-20">
        <img
          className="footer-art"
          {...imageProps("/assets/footer-courtyard-wash.png")}
          sizes="(max-width: 639px) 1980px, (max-width: 1710px) 1710px, 100vw"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <div className="footer-overlay" aria-hidden="true" />
        <div className="footer-content page-width">
          <div className="footer-links">
            <nav
              aria-label="Footer navigation"
              className="flex flex-col items-start gap-3"
            >
              <Link to="/menu">Menu</Link>
              <Link to="/about">Our story</Link>
              <Link to="/events">Events</Link>
              <Link to="/#gallery">The gallery</Link>
              <Link to="/#sketchbook">Sketchbook</Link>
              <Link to="/feedback">Guestbook</Link>
            </nav>
            <div className="flex flex-col items-start gap-3">
              <a href={site.instagram} target="_blank" rel="noreferrer">
                <SiInstagram size={17} aria-hidden="true" />
                Instagram
              </a>
              <a href={site.whatsapp} target="_blank" rel="noreferrer">
                <SiWhatsapp size={17} aria-hidden="true" />
                WhatsApp
              </a>
              <a href={site.maps} target="_blank" rel="noreferrer">
                Get directions
              </a>
              <a href="tel:+918006006989">{site.phone}</a>
            </div>
            <div className="footer-address">
              <p>{site.address}</p>
              <p className="mt-3">{site.hours}</p>
            </div>
          </div>
          <span className="footer-copyright">
            © {new Date().getFullYear()} Fourth Place Art Cafe
          </span>
          <Link to="/" className="footer-brand" aria-label="Fourth Place home">
            <img
              src="/assets/fourthplace-logo-night.svg"
              alt="Fourth Place"
              width="512"
              height="201"
            />
          </Link>
        </div>
      </footer>
    </>
  );
}
