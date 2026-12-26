import { useRef } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { SiInstagram } from "@icons-pack/react-simple-icons";
import { ArrowRight } from "lucide-react";
import {
  ActionLink,
  CutOut,
  FloatingCanvases,
  Lettering,
  Wash,
} from "@/components/Paint";
import { openMic } from "@/lib/events";
import { imageProps } from "@/lib/media";
import "./about.css";

const canvases = ["tree-easel", "easel-pair", "abstract-easel"];

function StoryMilestone({ title, children, object }) {
  const ref = useRef(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "start 38%"],
  });
  const textY = useTransform(scrollYProgress, [0, 1], [36, 0]);
  return (
    <li ref={ref} className="milestone">
      {object}
      <motion.div
        className="milestone-text"
        style={reducedMotion ? undefined : { y: textY }}
      >
        <h3>{title}</h3>
        {children}
      </motion.div>
    </li>
  );
}

function Origin() {
  return (
    <section className="room story-opening">
      <Wash color="honey" className="story-opening-wash" />
      <div className="stage">
        <h1 className="story-heading">
          <span className="display">Sourabh’s idea</span>{" "}
          <Lettering name="fourth-place" text="for Fourth Place." />
        </h1>
        <figure className="story-opening-photo">
          <img
            {...imageProps("/assets/editorial/courtyard-evening.webp")}
            className="room-photo"
            sizes="(max-width: 860px) 100vw, 54vw"
            alt="Café tables, plants, and rope-hung bulbs in the Fourth Place courtyard"
            fetchPriority="high"
          />
          {/* The same heading in cream, cropped to the photograph. */}
          <div className="story-heading" aria-hidden="true">
            <span className="display">Sourabh’s idea</span>
            <Lettering name="fourth-place" />
          </div>
          <figcaption className="paint-glass" data-glass="forest">
            Fourth Place Art Cafe, Satara.
          </figcaption>
        </figure>
        <div className="story-opening-text">
          <p className="lede story-opening-lead">
            A café where art, food, and music belong at the same table.
          </p>
          <p>
            Sourabh’s vision for Fourth Place is simple: give people room to
            make something, meet someone, or spend time on their own.
          </p>
          <p>
            You do not need to be an artist to start a sketch. You do not need a
            special occasion to share a meal. Come with a friend, bring an idea,
            or see where the afternoon goes.
          </p>
          <ActionLink to="/menu" tone="ink">
            Find something you like
          </ActionLink>
        </div>
      </div>
    </section>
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
    <>
      <Origin />
      <section
        aria-labelledby="milestones"
        className="room story-history"
        data-tone="moss"
      >
        <Wash color="pine" className="story-history-pine" />
        <Wash color="leaf" className="story-history-leaf" />
        <div className="stage">
          <h2 id="milestones">
            <span className="display">Café</span>{" "}
            <Lettering name="milestones" text="milestones" />
          </h2>
          <div className="story-timeline">
            <div className="story-progress" aria-hidden="true">
              <motion.span
                style={{ scaleY: reducedMotion ? 1 : scrollYProgress }}
              />
            </div>
            <ol ref={timelineRef}>
              <StoryMilestone
                title="Art kits at the table"
                object={
                  <FloatingCanvases
                    names={canvases}
                    className="milestone-canvases"
                    sizes="(max-width: 860px) 36vw, 16vw"
                  />
                }
              >
                <p>
                  We brought canvas painting and clay to the café tables. Try an
                  art kit, or start with a page in the sketchbook.
                </p>
              </StoryMilestone>
              <StoryMilestone
                title="The Chicken High Protein Panini"
                object={
                  <CutOut
                    name="toasted-sandwich"
                    alt="A toasted sandwich on a plate with fries"
                    className="milestone-sandwich"
                    sizes="(max-width: 860px) 66vw, 27vw"
                  />
                }
              >
                <p>
                  We added a high-protein sandwich to the menu. It combines
                  grilled chicken breast, sausage, salami, coleslaw, mustard,
                  and garlic mayo.
                </p>
                <Link to="/menu" className="text-link">
                  Explore the menu
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </StoryMilestone>
              {openMic && (
                <StoryMilestone
                  title="Open Mic at Fourth Place"
                  object={
                    <img
                      {...imageProps("/assets/posts/open-mic-weekly.webp")}
                      className="milestone-poster"
                      alt="Open Mic poster. You take the mic. Your gang brings the noise."
                      width="1122"
                      height="1402"
                      loading="lazy"
                      decoding="async"
                    />
                  }
                >
                  <p className="milestone-schedule">{openMic.schedule}</p>
                  <p>Open Mic brings music, poetry, and comedy to the café.</p>
                  <a
                    href={openMic.source}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link"
                  >
                    <SiInstagram size={19} aria-hidden="true" />
                    Open Mic updates on Instagram
                  </a>
                </StoryMilestone>
              )}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
