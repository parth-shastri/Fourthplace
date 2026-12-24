import { ArrowRight } from "lucide-react";
import { SiInstagram } from "@icons-pack/react-simple-icons";
import { Button } from "@/components/ui/button";
import { eventProfile } from "@/lib/events";
import { imageProps } from "@/lib/media";
import { galleryPhotos } from "@/lib/photos";
import { site } from "@/lib/site";
import "./events.css";

const music = galleryPhotos.find((photo) => photo.id === "house-music");
const art = galleryPhotos.find((photo) => photo.id === "house-art-table");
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
          <p>{eventProfile.description}</p>
          <Button asChild className="public-action events-instagram">
            <a href={site.instagram}>
              Visit Fourth Place on Instagram
              <span className="button-icon" aria-hidden="true"><SiInstagram size={17} /></span>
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
      <section aria-labelledby="weekend-heading" className="events-program">
        <h2 id="weekend-heading">{eventProfile.title}</h2>
        <article>
          <div className="events-feature-photo">
            <img
              {...imageProps(art.image_url)}
              sizes="(max-width: 750px) 80vw, 340px"
              alt={art.alt}
              loading="lazy"
            />
          </div>
          <div className="events-details">
            <p className="events-schedule">{eventProfile.schedule}</p>
            <p>
              An art workshop, live music, or something new to try. See this
              weekend’s plans on Instagram.
            </p>
            <a href={eventProfile.source}>
              Weekend updates on Instagram{" "}
              <ArrowRight aria-hidden="true" size={18} />
            </a>
          </div>
        </article>
        <div className="events-activities">
          <h3>More at Fourth Place</h3>
          <div>
            <ul>
              {eventProfile.activities.map((activity) => (
                <li key={activity}>{activity}</li>
              ))}
            </ul>
            <p className="mt-4">And much more.</p>
            <a href={eventProfile.source}>
              <SiInstagram aria-hidden="true" size={18} />
              Follow us on Instagram for updates
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
