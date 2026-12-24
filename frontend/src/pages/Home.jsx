import { imageProps } from "@/lib/media";
import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { SiInstagram } from "@icons-pack/react-simple-icons";
import { ArrowRight, BookOpen, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import GalleryMasonry from "@/components/GalleryMasonry";
const Sketchbook = lazy(() => import("@/components/Sketchbook"));
const SpinWheel = lazy(() => import("@/components/SpinWheel"));
import { site } from "@/lib/site";
export default function Home() {
  return (
    <>
      <section className="hero-photo">
        <img
          {...imageProps("/assets/cafe-hero.webp")}
          sizes="100vw"
          alt="The courtyard at Fourth Place Art Cafe"
          fetchPriority="high"
        />
        <div className="botanical-layer" aria-hidden="true">
          <img className="botanical-hero-left" src="/assets/botanical-sprig.svg" alt="" />
          <img className="botanical-hero-right" src="/assets/botanical-branch.svg" alt="" />
        </div>
        <div className="page-width w-full py-12 md:py-16">
          <h1>
            A space to pause.{" "}
            <span className="accent-art hero-lettering">
              <span className="sr-only">And make something.</span>
              <picture>
                <source
                  media="(max-width: 639px)"
                  srcSet="/assets/lettering/make-something-mobile.svg"
                  width="594"
                  height="240"
                />
                <img
                  src="/assets/lettering/make-something.svg"
                  width="1143"
                  height="120"
                  alt=""
                />
              </picture>
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-white/90">
            Find a table in Satara. Bring a friend, try an art kit, or stay for
            another coffee.
          </p>
          <div className="hero-actions mt-8 flex flex-wrap gap-3">
            <Button asChild className="public-action hero-menu-action bg-white text-ink hover:bg-white/90">
              <Link to="/menu">
                See the menu
                <span className="button-icon" aria-hidden="true"><BookOpen className="action-icon size-[18px]" /></span>
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="public-action spin-treat-action paint-glass text-white"
            >
              <Link to="/spin">
                Spin for a treat
                <span className="button-icon" aria-hidden="true"><RotateCw className="action-icon size-[18px]" /></span>
              </Link>
            </Button>
          </div>
          <div className="hero-details mt-14 flex flex-wrap justify-between gap-4 text-sm font-medium text-white/85">
            <span>Shaniwar Peth, Satara</span>
            <span>{site.hours}</span>
          </div>
        </div>
      </section>
      <section className="page-width grid gap-9 py-16 md:grid-cols-[1fr_1fr] md:gap-20 md:py-24">
        <h2 className="section-heading">
          Coffee first.
          <br />
          The rest can wait.
        </h2>
        <div>
          <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
            A cold coffee, something to share, and room to try a little art.
            That is the idea behind Fourth Place.
          </p>
          <p className="mt-5 leading-relaxed text-muted-foreground">
            Sourabh’s vision brings art, food, and music into one space. You can
            start with a blank canvas or just find a seat.
          </p>
          <Button asChild variant="link" className="mt-5 px-0">
            <Link to="/about">Meet the idea behind the café</Link>
          </Button>
        </div>
      </section>
      <section className="favorites-room botanical-scene">
        <div className="page-width py-14">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="section-heading accent-art favorites-lettering">
              <span className="sr-only">A few favorites.</span>
              <img src="/assets/lettering/favorites.svg" alt="" width="867" height="120" loading="lazy" />
            </h2>
            <Button
              asChild
              variant="outline"
              className="public-action paint-glass text-white"
            >
              <Link to="/menu">The full menu<span className="button-icon" aria-hidden="true"><ArrowRight className="action-icon size-[18px]" /></span></Link>
            </Button>
          </div>
          <div className="favorites-display grid gap-8 md:grid-cols-3">
            {[
              [
                "Coconut Cloud Americano",
                "Coconut water with espresso and cold foam.",
                179,
                "/assets/posts/coconut-cloud.webp",
              ],
              [
                "Fried Chicken Burger",
                "Buttermilk-fried chicken, cheese, lettuce, and garlic mayo.",
                199,
                "/assets/posts/fried-chicken-burger.webp",
              ],
              [
                "Canvas Painting",
                "Start with a small canvas, or go a little bigger.",
                249,
                "/assets/photos/art-table.jpg",
              ],
            ].map(([name, text, price, image]) => (
              <div key={name} className="favorite-object">
                <Link
                  to="/menu"
                  className="favorite-photo mb-5 block overflow-hidden rounded-xl"
                >
                  <img
                    {...imageProps(image)}
                    sizes="(max-width: 767px) 100vw, 33vw"
                    alt={name}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                </Link>
                <div className="flex items-start justify-between gap-5">
                  <h3 className="text-2xl">{name}</h3>
                  <span className="numeric shrink-0">₹{price}</span>
                </div>
                <p className="mt-3 text-white/80">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <GalleryMasonry />
      <section className="page-width pb-16">
        <div className="spin-room botanical-scene grid items-center gap-10 rounded-2xl p-6 md:grid-cols-[1.2fr_1fr] md:p-12">
          <div>
            <h2 className="section-heading">
              <span className="chance-heading-start">Leave a little</span>{" "}
              <span className="accent-art chance-lettering">
                <span className="sr-only">to chance.</span>
                <img
                  src="/assets/lettering/to-chance.svg"
                  width="573"
                  height="120"
                  alt=""
                  loading="lazy"
                />
              </span>
            </h2>
            <p className="mt-5 max-w-md text-lg text-white/85">
              A coffee, a discount, or something from the specials. Register and
              see where the wheel stops.
            </p>
            <p className="mt-4 text-sm text-white/70">
              One spin per website account. Your coupons stay in your wallet.
            </p>
            <Button
              asChild
              className="public-action spin-treat-action mt-7 bg-brand-lime text-brand-forest hover:bg-white"
            >
              <Link to="/spin">
                Spin for a treat
                <span className="button-icon" aria-hidden="true"><RotateCw className="action-icon size-[18px]" /></span>
              </Link>
            </Button>
          </div>
          <div className="spin-board rounded-2xl p-6">
            <Suspense
              fallback={
                <div className="h-72" role="status">
                  Loading the wheel…
                </div>
              }
            >
              <SpinWheel preview />
            </Suspense>
          </div>
        </div>
      </section>
      <div id="sketchbook" tabIndex={-1} aria-label="Sketchbook">
        <Suspense
          fallback={
            <div className="page-width py-20" role="status">
              Loading the sketchbook…
            </div>
          }
        >
          <Sketchbook />
        </Suspense>
      </div>
      <section className="page-width">
        <div className="social-note flex flex-wrap items-center justify-between gap-6 py-9">
          <div>
            <h2 className="text-3xl">See what is happening.</h2>
            <p className="mt-3 text-muted-foreground">
              New work, café updates, and moments from Fourth Place.
            </p>
          </div>
          <Button asChild variant="outline" className="public-action">
            <a href={site.instagram} target="_blank" rel="noreferrer">
              Fourth Place on Instagram
              <span className="button-icon" aria-hidden="true"><SiInstagram size={18} /></span>
            </a>
          </Button>
        </div>
      </section>
    </>
  );
}
