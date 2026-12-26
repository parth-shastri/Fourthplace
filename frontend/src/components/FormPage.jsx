import { Lettering, Wash } from "@/components/Paint";
import "./form-page.css";

/**
 * A page with one job: a large heading and photographs on the left, and a
 * glass panel with the form or message on the right.
 */
export default function FormPage({
  tone,
  washes,
  start,
  phrase,
  phraseText,
  objects,
  intro,
  panel,
  className = "",
}) {
  return (
    <section className={`room form-page ${className}`} data-tone={tone}>
      <Wash color={washes[0]} className="form-page-wash-left" />
      <Wash color={washes[1]} className="form-page-wash-right" />
      <div className="stage">
        <div className="form-page-story">
          <h1>
            <span className="display">{start}</span>{" "}
            <Lettering name={phrase} text={phraseText} />
          </h1>
          <div className="form-page-intro">{intro}</div>
        </div>
        {objects}
        {panel && (
          <div className="form-page-panel paint-glass" data-glass="light">
            {panel}
          </div>
        )}
      </div>
    </section>
  );
}
