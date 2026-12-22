import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin } from "lucide-react";
import { SiInstagram } from "@icons-pack/react-simple-icons";
import { Button } from "@/components/ui/button";
import GalleryMasonry from "@/components/GalleryMasonry";
const Sketchbook = lazy(() => import("@/components/Sketchbook"));
import { site } from "@/lib/site";
export default function Home() {
  return (
    <>
      <section className="hero-photo">
        <img
          src="/assets/cafe-hero.webp"
          alt="The courtyard at Fourth Place Art Cafe"
          fetchPriority="high"
        />
        <div className="page-width w-full py-12 md:py-16">
          <h1>
            A café for art,
            <br />
            food, and music.
          </h1>
          <p className="mt-6 max-w-md text-lg text-white/90">
            Find a table in Satara. Bring a friend, try an art kit, or stay for
            another coffee.
          </p>
          <div className="hero-actions mt-8 flex gap-3">
            <Button asChild className="bg-white text-ink hover:bg-white/90">
              <Link to="/menu">
                See the menu
                <ArrowUpRight />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-white/50 bg-white/10 text-white backdrop-blur-xl hover:bg-white/20 hover:text-white"
            >
              <Link to="/location">
                <MapPin />
                Find us
              </Link>
            </Button>
          </div>
          <div className="mt-14 flex flex-wrap justify-between gap-4 border-t border-white/30 pt-5 text-sm text-white/85">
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
            <Link to="/about">
              Meet the idea behind the café
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <section className="border-y border-border bg-[#eaf0e6]">
        <div className="page-width py-14">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="section-heading">A few favorites.</h2>
            <Button asChild variant="outline">
              <Link to="/menu">
                The full menu
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              [
                "Coconut Cloud Americano",
                "Coconut water, espresso, and cold foam.",
                179,
              ],
              [
                "Double Chicken OG Smash",
                "Two chicken patties, double cheese, and caramelized onions.",
                279,
              ],
              [
                "Hot Chocolate Fudge Sundae",
                "A warm brownie, vanilla ice cream, and hot fudge.",
                179,
              ],
            ].map(([name, text, price]) => (
              <div key={name} className="border-t border-[#a9bda7] pt-5">
                <div className="flex items-start justify-between gap-5">
                  <h3 className="text-2xl">{name}</h3>
                  <span className="numeric shrink-0">₹{price}</span>
                </div>
                <p className="mt-3 text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <GalleryMasonry />
      <div id="sketchbook">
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
        <div className="glass flex flex-wrap items-center justify-between gap-6 rounded-2xl px-6 py-9 md:px-10">
          <div>
            <h2 className="text-3xl">See what is happening.</h2>
            <p className="mt-3 text-muted-foreground">
              New work, café updates, and moments from Fourth Place.
            </p>
          </div>
          <Button asChild variant="outline">
            <a href={site.instagram} target="_blank" rel="noreferrer">
              <SiInstagram size={18} />
              Fourth Place on Instagram
              <ArrowUpRight />
            </a>
          </Button>
        </div>
      </section>
    </>
  );
}
