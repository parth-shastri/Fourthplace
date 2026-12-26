import { Lettering, Wash } from "@/components/Paint";
import "./wheel-room.css";

/** The dark room with the prize wheel. `as` sets the heading level. */
export default function WheelRoom({
  as: Heading = "h2",
  start,
  phrase,
  phraseText,
  wheel,
  after,
  children,
}) {
  return (
    <section className="room wheel-room" data-tone="forest">
      <Wash color="sage" className="wheel-room-sage" />
      <Wash color="leaf" className="wheel-room-leaf" />
      <div className="stage">
        <Heading>
          <span className="display">{start}</span>{" "}
          <Lettering
            name={phrase}
            text={phraseText}
            className="wheel-room-lettering"
          />
        </Heading>
        <div className="wheel-room-wheel">{wheel}</div>
        <div className="wheel-room-text paint-glass">{children}</div>
        {after}
      </div>
    </section>
  );
}
