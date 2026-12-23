import { ArrowRight } from "lucide-react";
import { SiInstagram } from "@icons-pack/react-simple-icons";
import { Button } from "@/components/ui/button";
import { eventProfile, pastEvents } from "@/lib/events";
import { imageProps } from "@/lib/media";
import { galleryPhotos } from "@/lib/photos";
import { site } from "@/lib/site";
import "./events.css";

const music = galleryPhotos.find((photo) => photo.id === "house-music");
const eventDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default function Events() {
  return (
    <div className="page-width events-page">
      <div className="events-cover">
        <div className="events-intro">
          <h1>Events</h1>
          <img
            src="/assets/lettering/art-food-music.svg"
            width="837"
            height="120"
            alt="Art, food, music"
          />
          <p>
            Open mics, art workshops, and time together. Find the next dates
            and event details on Instagram.
          </p>
          <Button asChild className="events-instagram">
            <a href={site.instagram}>
              <SiInstagram size={17} aria-hidden="true" />
              Visit Fourth Place on Instagram
            </a>
          </Button>
        </div>
        <figure>
          <img
            {...imageProps(music.image_url)}
            sizes="(max-width: 750px) 90vw, 440px"
            alt={music.alt}
            fetchPriority="high"
          />
          <figcaption>Paintings and a guitar at the café</figcaption>
        </figure>
      </div>
      <section aria-labelledby="archive-heading" className="events-archive">
        <h2 id="archive-heading">Past events</h2>
        {pastEvents.map((event) => (
          <article key={event.source}>
            <div className="events-poster">
              <img
                {...imageProps(event.poster)}
                width="1080"
                height="1350"
                sizes="(max-width: 750px) 80vw, 340px"
                alt={`Poster for the past ${event.title} event`}
                loading="lazy"
              />
            </div>
            <div className="events-details">
              <h3>{event.title}</h3>
              <time dateTime={event.startsAt}>
                {eventDate.format(new Date(event.startsAt))}
              </time>
              <p>{event.entry}</p>
              <a href={event.source}>
                See the original post{" "}
                <ArrowRight aria-hidden="true" size={18} />
              </a>
            </div>
          </article>
        ))}
        <div className="events-activities">
          <h3>Other past events</h3>
          <div>
            <ul>
              {eventProfile.pastActivities.map((activity) => (
                <li key={activity}>{activity}</li>
              ))}
            </ul>
            <a href={eventProfile.source}>
              Browse the café posts{" "}
              <ArrowRight aria-hidden="true" size={18} />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
