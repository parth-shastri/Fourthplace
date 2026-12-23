import { imageProps } from "@/lib/media";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
export default function About() {
  return (
    <div className="page-width py-14 md:py-22">
      <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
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
            sizes="100vw"
            alt="Tables and plants in the Fourth Place courtyard"
            className="aspect-[4/5] w-full rounded-2xl object-cover"
          />
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Fourth Place Art Cafe, Satara.
          </figcaption>
        </figure>
      </div>
      <section className="mt-20 grid gap-8 border-t border-border pt-10 md:grid-cols-3">
        <div>
          <h2 className="text-2xl">Make something</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Try a canvas, clay, or a page in the sketchbook. Ask at the counter
            about the art kits.
          </p>
        </div>
        <div>
          <h2 className="text-2xl">Share a table</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Coffee, burgers, paninis, and a conversation that does not need a
            schedule.
          </p>
        </div>
        <div>
          <h2 className="text-2xl">Take your time</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Find a seat, listen to the music, and stay for a while.
          </p>
        </div>
      </section>
    </div>
  );
}
