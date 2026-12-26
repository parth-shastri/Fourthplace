import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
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
import { ActionLink, Lettering } from "@/components/Paint";
import "./site-header.css";
import "./site-footer.css";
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
// The header stays clear over these dark openings until the page scrolls.
const darkOpenings = ["/", "/events", "/location", "/register", "/spin"];

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return scrolled;
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const menuTrigger = useRef(null);
  const destination = useRef(null);
  const { customer, logoutCustomer } = useAuth();
  const { pathname } = useLocation();
  const scrolled = useScrolled();
  const glass =
    !scrolled && darkOpenings.includes(pathname) ? "clear" : "forest";
  function closeNavigation(to) {
    destination.current = to.includes("#") ? to.split("#")[1] : null;
    setOpen(false);
  }
  return (
    <div className="site">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <div className="site-header-bar paint-glass" data-glass={glass}>
          <Link to="/" aria-label="Fourth Place home">
            <img
              src="/assets/fourthplace-logo-night.svg"
              alt="Fourth Place"
              className="site-header-logo"
              width="512"
              height="201"
            />
          </Link>
          <nav className="site-header-links" aria-label="Main navigation">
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
            <ActionLink
              to={customer ? "/wallet" : "/register"}
              tone="glass"
              icon={null}
              className="site-header-join"
            >
              {customer ? "Your wallet" : "Become a regular"}
            </ActionLink>
            {customer && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Sign out"
                onClick={logoutCustomer}
                className="site-header-signout"
              >
                <LogOut />
              </Button>
            )}
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="navigation-toggle"
                  ref={menuTrigger}
                  aria-label="Open navigation"
                  aria-expanded={open}
                >
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent
                className="mobile-navigation paint-glass"
                data-glass="forest"
                showCloseButton={false}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  menuTrigger.current?.focus({ preventScroll: true });
                  const hash = destination.current;
                  destination.current = null;
                  if (hash)
                    requestAnimationFrame(() => {
                      const target = document.getElementById(hash);
                      target?.scrollIntoView({ behavior: "instant" });
                      target?.focus({ preventScroll: true });
                    });
                }}
              >
                <SheetHeader className="mobile-navigation-header">
                  <SheetTitle className="sr-only">
                    Fourth Place navigation
                  </SheetTitle>
                  <Link
                    to="/"
                    onClick={() => setOpen(false)}
                    aria-label="Fourth Place home"
                  >
                    <img
                      src="/assets/fourthplace-logo-night.svg"
                      width="512"
                      height="201"
                      alt="Fourth Place"
                    />
                  </Link>
                  <SheetDescription className="sr-only">
                    Art, food, and music in Satara.
                  </SheetDescription>
                  <SheetClose asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="navigation-close"
                      aria-label="Close navigation"
                    >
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
                      <Link
                        key={to}
                        to={to}
                        onClick={() => closeNavigation(to)}
                      >
                        {label}
                      </Link>
                    ) : (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() => closeNavigation(to)}
                      >
                        {label}
                      </NavLink>
                    ),
                  )}
                </nav>
                <div className="mobile-navigation-bottom">
                  <Lettering
                    name="art-food-music"
                    text="Art, food, music"
                    className="mobile-navigation-lettering"
                  />
                  <div
                    className="mobile-navigation-account"
                    role="group"
                    aria-label={customer ? "Your account" : "Membership"}
                  >
                    <Button
                      asChild
                      variant="ghost"
                      className="navigation-account-action navigation-account-primary"
                    >
                      <Link
                        to={customer ? "/wallet" : "/register"}
                        onClick={() => setOpen(false)}
                      >
                        <WalletCards
                          className="account-icon"
                          aria-hidden="true"
                        />
                        <span>
                          {customer ? "Your wallet" : "Become a regular"}
                        </span>
                        <ArrowRight
                          className="account-arrow"
                          aria-hidden="true"
                        />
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
                    <a href={site.instagram} target="_blank" rel="noreferrer">
                      <SiInstagram size={19} /> Instagram
                    </a>
                    <a href={site.whatsapp} target="_blank" rel="noreferrer">
                      <SiWhatsapp size={19} /> WhatsApp
                    </a>
                  </div>
                  <p className="mobile-navigation-hours">
                    Shaniwar Peth, Satara
                    <br />
                    {site.hours}
                  </p>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <main id="main-content" className="page-main">
        <Outlet />
      </main>
      <footer id="footer" className="site-footer">
        <img
          className="site-footer-art"
          {...imageProps("/assets/footer-courtyard-wash.png")}
          sizes="(max-width: 860px) 210vw, 100vw"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <div className="site-footer-links">
          <nav aria-label="Footer navigation">
            <Link to="/menu">Menu</Link>
            <Link to="/about">Our story</Link>
            <Link to="/events">Events</Link>
            <Link to="/#gallery">The gallery</Link>
            <Link to="/#sketchbook">Sketchbook</Link>
            <Link to="/feedback">Guestbook</Link>
          </nav>
          <div>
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
          <address>
            <span>{site.address}</span>
            <span>{site.hours}</span>
          </address>
        </div>
        <span className="site-footer-copyright">
          © {new Date().getFullYear()} Fourth Place Art Cafe
        </span>
        <Link
          to="/"
          className="site-footer-brand paint-glass"
          data-glass="light"
          aria-label="Fourth Place home"
        >
          <img
            src="/assets/fourthplace-logo-day.svg"
            alt="Fourth Place"
            width="512"
            height="201"
          />
        </Link>
      </footer>
    </div>
  );
}
