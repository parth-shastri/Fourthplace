import { imageProps } from "@/lib/media";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { pastEvents } from "@/lib/events";
import { galleryPhotos } from "@/lib/photos";
import "./about.css";

const art = galleryPhotos.find((photo) => photo.id === "house-art-table");
const lunch = galleryPhotos.find((photo) => photo.id === "house-coffee");
const music = galleryPhotos.find((photo) => photo.id === "house-music");
const openMic = pastEvents.find(
  (event) =>
    event.source === "https://www.instagram.com/fourthplace__/p/DhDKeBIoVzY/",
);

export default function About() {
  return (
    <div className="page-width story-page">
      <div className="story-origin">
        <div>
          <h1 className="text-5xl md:text-6xl">
            Sourabh’s idea
            <br />
            <span className="accent-art story-lettering">
              <span className="sr-only">for Fourth Place.</span>
              <img
                src="/assets/lettering/fourth-place.svg"
                width="952"
                height="120"
                alt=""
              />
            </span>
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
            A café where art, food, and music belong at the same table.
          </p>
          <p className="mt-10 max-w-lg leading-relaxed">
            Sourabh’s vision for Fourth Place is simple: give people room to
            make something, meet someone, or spend time on their own.
          </p>
          <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">
            You do not need to be an artist to start a sketch. You do not need a
            special occasion to share a meal. Come with a friend, bring an idea,
            or see where the afternoon goes.
          </p>
          <Button asChild className="mt-8">
            <Link to="/menu">Find something you like</Link>
          </Button>
        </div>
        <figure>
          <img
            {...imageProps("/assets/cafe-hero.webp")}
            sizes="(max-width: 799px) 100vw, 50vw"
            alt="Tables and plants in the Fourth Place courtyard"
            fetchPriority="high"
          />
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Fourth Place Art Cafe, Satara.
          </figcaption>
        </figure>
      </div>
      <section aria-labelledby="milestones" className="story-history">
        <h2 id="milestones">Café milestones</h2>
        <ol className="story-timeline">
          <li>
            <div>
              <h3>Art kits at the table</h3>
              <p>
                We brought canvas painting and clay to the café tables. Ask at
                the counter for an art kit, or start with a page in the
                sketchbook.
              </p>
            </div>
            <figure className="story-art">
              <img
                {...imageProps(art.image_url)}
                alt={art.alt}
                sizes="(max-width: 799px) 85vw, 420px"
                loading="lazy"
              />
              <figcaption>{art.caption}</figcaption>
            </figure>
          </li>
          <li>
            <div>
              <h3>The Chicken High Protein Panini</h3>
              <p>
                We added a high-protein sandwich to the menu. It combines
                grilled chicken breast, sausage, salami, coleslaw, mustard, and
                garlic mayo.
              </p>
              <Link to="/menu">Explore the menu</Link>
            </div>
            <figure className="story-lunch">
              <img
                {...imageProps(lunch.image_url)}
                alt={lunch.alt}
                sizes="(max-width: 799px) 85vw, 420px"
                loading="lazy"
              />
              <figcaption>{lunch.caption}</figcaption>
            </figure>
          </li>
          {openMic && (
            <li>
              <div>
                <h3>Open Mic at Fourth Place</h3>
                <time dateTime={openMic.startsAt}>
                  December 19, 2026 at 7 PM
                </time>
                <p>
                  We invited performers to take the mic at the café.{" "}
                  {openMic.entry}
                </p>
                <a href={openMic.source}>See the original announcement</a>
              </div>
              <figure className="story-music">
                <img
                  {...imageProps(music.image_url)}
                  sizes="(max-width: 799px) 85vw, 420px"
                  alt={music.alt}
                  loading="lazy"
                />
                <figcaption>{music.caption}</figcaption>
              </figure>
            </li>
          )}
        </ol>
      </section>
    </div>
  );
}
