import { SiInstagram } from "@icons-pack/react-simple-icons";
import {
  ActionLink,
  CutOut,
  FloatingCanvases,
  Lettering,
  Wash,
} from "@/components/Paint";
import { eventProfile } from "@/lib/events";
import { imageProps } from "@/lib/media";
import { galleryPhotos } from "@/lib/photos";
import { site } from "@/lib/site";
import "./events.css";

const music = galleryPhotos.find((photo) => photo.id === "house-music");

export default function Events() {
  return (
    <>
      <section className="room events-opening" data-tone="forest">
        <Wash color="sage" className="events-opening-wash" />
        <div className="stage">
          <h1 className="display">Events</h1>
          <Lettering
            name="art-food-music"
            text="Art, food, music"
            className="events-opening-lettering"
          />
          <figure>
            <img
              {...imageProps(music.image_url)}
              sizes="(max-width: 860px) 90vw, 46vw"
              alt={music.alt}
              fetchPriority="high"
            />
            <figcaption className="paint-glass" data-glass="forest">
              Paintings and a guitar at the café
            </figcaption>
          </figure>
          <div className="events-opening-text">
            <p className="lede">{eventProfile.description}</p>
            <ActionLink href={site.instagram} icon={SiInstagram}>
              Visit Fourth Place on Instagram
            </ActionLink>
          </div>
        </div>
      </section>
      <section
        aria-labelledby="weekend-heading"
        className="room events-weekend"
        data-tone="honey"
      >
        <Wash color="gold" className="events-weekend-gold" />
        <Wash color="cream" className="events-weekend-cream" />
        <div className="stage">
          <h2 id="weekend-heading">
            <span className="display">Weekends</span>{" "}
            <Lettering name="at-fourth-place" text="at Fourth Place" />
          </h2>
          <FloatingCanvases
            names={["tree-easel", "easel-pair", "abstract-easel"]}
            className="events-weekend-canvases"
            sizes="(max-width: 860px) 48vw, 20vw"
          />
          <CutOut
            name="open-mic-hand"
            className="events-weekend-mic"
            sizes="(max-width: 860px) 56vw, 30vw"
            alt="A hand holding a microphone"
          />
          <article
            className="events-weekend-text paint-glass"
            data-glass="light"
          >
            <h3>{eventProfile.schedule}</h3>
            <p className="lede">
              An art workshop, live music, or something new to try. See this
              weekend’s plans on Instagram.
            </p>
            <ActionLink
              href={eventProfile.source}
              tone="ink"
              icon={SiInstagram}
            >
              Weekend updates on Instagram
            </ActionLink>
          </article>
        </div>
      </section>
      <section className="room events-more" aria-labelledby="more-heading">
        <Wash color="honey" className="events-more-wash" />
        <div className="stage">
          <h2 id="more-heading">More at Fourth Place</h2>
          <ul>
            {eventProfile.activities.map((activity) => (
              <li key={activity}>{activity}</li>
            ))}
          </ul>
          <Lettering
            name="much-more"
            text="And much more."
            className="events-more-lettering"
          />
          <ActionLink href={eventProfile.source} tone="ink" icon={SiInstagram}>
            Follow us on Instagram for updates
          </ActionLink>
        </div>
      </section>
    </>
  );
}
