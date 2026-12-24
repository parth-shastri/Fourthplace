import { imageProps } from "@/lib/media";
import { Link } from "react-router-dom";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openMic } from "@/lib/events";
import { galleryPhotos } from "@/lib/photos";
import "./about.css";

const art = galleryPhotos.find((photo) => photo.id === "house-art-table");
const lunch = galleryPhotos.find((photo) => photo.id === "house-coffee");
const music = galleryPhotos.find((photo) => photo.id === "house-music");

function StoryMilestone({ title, children, photo, className }) {
  const ref = useRef(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "start 38%"],
  });
  const textY = useTransform(scrollYProgress, [0, 1], [24, 0]);
  const textOpacity = useTransform(scrollYProgress, [0, 1], [0.7, 1]);
  const imageClip = useTransform(scrollYProgress, [0, 1], ["inset(9% 0 0 0)", "inset(0% 0 0 0)"]);
  return (
    <li ref={ref}>
      <motion.div style={reducedMotion ? undefined : { y: textY, opacity: textOpacity }}>
        <h3>{title}</h3>
        {children}
      </motion.div>
      <motion.figure className={className} style={reducedMotion ? undefined : { clipPath: imageClip }}>
        <img
          {...imageProps(photo.image_url)}
          alt={photo.alt}
          sizes="(max-width: 799px) 85vw, 420px"
          loading="lazy"
        />
        <figcaption>{photo.caption}</figcaption>
      </motion.figure>
    </li>
  );
}

export default function About() {
  const timelineRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 75%", "end 65%"],
  });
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
          <Button asChild className="public-action mt-8">
            <Link to="/menu">Find something you like<span className="button-icon" aria-hidden="true"><ArrowRight className="action-icon size-[18px]" /></span></Link>
          </Button>
        </div>
        <figure>
          <img
            {...imageProps("/assets/editorial/courtyard-evening.webp")}
            sizes="(max-width: 799px) 100vw, 50vw"
            alt="Café tables, plants, and rope-hung bulbs in the Fourth Place courtyard"
            fetchPriority="high"
          />
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Fourth Place Art Cafe, Satara.
          </figcaption>
        </figure>
      </div>
      <section aria-labelledby="milestones" className="story-history">
        <h2 id="milestones">Café milestones</h2>
        <div className="story-timeline-shell">
          <div className="story-progress" aria-hidden="true">
            <motion.span style={{ scaleY: reducedMotion ? 1 : scrollYProgress }} />
          </div>
        <ol className="story-timeline" ref={timelineRef}>
          <StoryMilestone title="Art kits at the table" photo={art} className="story-art">
              <p>
                We brought canvas painting and clay to the café tables. Try an
                art kit, or start with a page in the sketchbook.
              </p>
          </StoryMilestone>
          <StoryMilestone title="The Chicken High Protein Panini" photo={lunch} className="story-lunch">
              <p>
                We added a high-protein sandwich to the menu. It combines
                grilled chicken breast, sausage, salami, coleslaw, mustard, and
                garlic mayo.
              </p>
              <Link to="/menu">Explore the menu</Link>
          </StoryMilestone>
          {openMic && (
            <StoryMilestone title="Open Mic at Fourth Place" photo={music} className="story-music">
                <p className="story-schedule">{openMic.schedule}</p>
                <p>
                  Saturday nights bring music, poetry, and comedy to the café.
                </p>
                <a href={openMic.source}>Open Mic updates on Instagram</a>
            </StoryMilestone>
          )}
        </ol>
        </div>
      </section>
    </div>
  );
}
