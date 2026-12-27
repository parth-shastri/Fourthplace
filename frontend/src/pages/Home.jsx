import { lazy, Suspense } from "react";
import { SiInstagram } from "@icons-pack/react-simple-icons";
import { Navigation, RotateCw } from "lucide-react";
import GalleryMasonry from "@/components/GalleryMasonry";
import {
  ActionLink,
  CutOut,
  FloatingCanvases,
  Lettering,
  Wash,
} from "@/components/Paint";
import WheelRoom from "@/components/WheelRoom";
import { imageProps } from "@/lib/media";
import { rupees, site } from "@/lib/site";
import "./home.css";

const Sketchbook = lazy(() => import("@/components/Sketchbook"));
const SpinWheel = lazy(() => import("@/components/SpinWheel"));

function Favorite({ name, price, children }) {
  return (
    <div className="favorite-card paint-glass" data-glass="forest">
      <h3>{name}</h3>
      <span className="favorite-price numeric">{rupees(price)}</span>
      <p>{children}</p>
    </div>
  );
}

function Hero() {
  return (
    <section className="room home-hero" data-tone="forest">
      <img
        {...imageProps("/assets/cafe-hero.webp")}
        className="room-photo"
        sizes="100vw"
        alt="The courtyard at Fourth Place Art Cafe"
        fetchPriority="high"
      />
      <Wash color="pine" className="home-hero-wash" />
      <div className="stage">
        <h1>
          <span className="display home-hero-first">A space</span>{" "}
          <span className="display home-hero-second">to pause.</span>{" "}
          <Lettering
            name="make-something"
            stacked="make-something-stacked"
            text="And make something."
            className="home-hero-lettering"
          />
        </h1>
        <CutOut
          name="painted-hand"
          className="home-hero-hand"
          sizes="(max-width: 860px) 90vw, 50vw"
          alt="Paint-stained fingers holding a tiny painting"
          loading="eager"
          fetchPriority="high"
        />
        <p className="lede">
          Find a table in Satara. Bring a friend, try an art kit, or stay for
          another coffee.
        </p>
        <div className="home-hero-actions">
          <ActionLink href={site.drive} tone="glass" icon={Navigation}>
            Drive to us
          </ActionLink>
        </div>
      </div>
    </section>
  );
}

function Coffee() {
  return (
    <section className="room home-coffee" data-tone="honey">
      <Wash color="gold" className="home-coffee-gold" />
      <Wash color="cream" className="home-coffee-cream" />
      <div className="stage">
        <h2>
          <span className="display">Coffee first.</span>{" "}
          <Lettering
            name="rest-can-wait"
            stacked="rest-can-wait-stacked"
            text="The rest can wait."
            className="home-coffee-lettering"
          />
        </h2>
        <CutOut
          name="coffee-table"
          className="home-coffee-table"
          sizes="(max-width: 860px) 150vw, 100vw"
          alt="Hot chocolate in a green cup on a pink saucer beside grilled sandwiches"
        />
        <div className="home-coffee-text">
          <p className="lede">
            A cold coffee, something to share, and room to try a little art.
            That is the idea behind Fourth Place.
          </p>
          <p className="lede">
            Sourabh’s vision brings art, food, and music into one space. You can
            start with a blank canvas or just find a seat.
          </p>
          <ActionLink to="/about" tone="glass-light">
            Meet the idea behind the café
          </ActionLink>
        </div>
      </div>
    </section>
  );
}

function Favorites() {
  return (
    <section className="room home-favorites" data-tone="moss">
      <Wash color="pine" className="home-favorites-pine" />
      <Wash color="leaf" className="home-favorites-leaf" />
      <div className="stage">
        <div className="home-favorites-heading">
          <h2>
            <Lettering
              name="favorites"
              stacked="favorites-stacked"
              text="A few favorites."
              className="home-favorites-lettering"
            />
          </h2>
        </div>
        <div className="home-favorites-grid">
          <div className="home-favorites-food">
            <div className="favorite">
              <CutOut
                name="coconut-cloud"
                className="favorite-cloud"
                sizes="(max-width: 860px) 20vw, 9vw"
                alt="Coconut Cloud Americano in a tall glass"
              />
              <Favorite name="Coconut Cloud Americano" price={179}>
                Coconut water with espresso and cold foam.
              </Favorite>
            </div>
            <div className="favorite">
              <CutOut
                name="fried-chicken-burger"
                className="favorite-burger"
                sizes="(max-width: 860px) 42vw, 18vw"
                alt="Fried chicken burger with a Fourth Place flag"
              />
              <Favorite name="Fried Chicken Burger" price={199}>
                Buttermilk-fried chicken, cheese, lettuce, and garlic mayo.
              </Favorite>
            </div>
          </div>
          <div className="favorite favorite-art">
            <FloatingCanvases
              names={["tree-easel", "abstract-easel", "plant-easel"]}
              className="favorite-canvases"
              sizes="(max-width: 860px) 48vw, 20vw"
            />
            <Favorite name="Canvas Painting" price={249}>
              Start with a small canvas, or go a little bigger.
            </Favorite>
          </div>
        </div>
        <ActionLink to="/menu" tone="glass" className="home-favorites-menu">
          The full menu
        </ActionLink>
      </div>
    </section>
  );
}

function Chance() {
  return (
    <WheelRoom
      start="Leave a little"
      phrase="to-chance"
      phraseText="to chance."
      wheel={
        <Suspense fallback={<div role="status">Loading the wheel…</div>}>
          <SpinWheel preview />
        </Suspense>
      }
    >
      <p className="lede">
        A coffee, a discount, or something from the specials. Register and see
        where the wheel stops.
      </p>
      <p className="small-print">
        One spin per website account. Your coupons stay in your wallet.
      </p>
      <ActionLink to="/spin" icon={RotateCw}>
        Spin for a treat
      </ActionLink>
    </WheelRoom>
  );
}

function Happening() {
  return (
    <section className="room home-happening">
      <Wash color="honey" className="home-happening-wash" />
      <div className="stage">
        <h2>
          <span className="display">See what is</span>{" "}
          <Lettering
            name="happening"
            text="happening."
            className="home-happening-lettering"
          />
        </h2>
        <div className="home-happening-text paint-glass" data-glass="light">
          <p className="lede">
            New work, café updates, and moments from Fourth Place.
          </p>
          <ActionLink href={site.instagram} tone="ink" icon={SiInstagram}>
            Fourth Place on Instagram
          </ActionLink>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Coffee />
      <Favorites />
      <GalleryMasonry />
      <Chance />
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
      <Happening />
    </>
  );
}
