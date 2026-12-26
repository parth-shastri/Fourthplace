import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import cutouts from "@/lib/cutouts.json";
import lettering from "@/lib/lettering.json";
import { cn } from "cn";

/** A soft patch of paint behind a section. Place it with a class name. */
export function Wash({ color, className }) {
  return (
    <img
      className={cn("wash", className)}
      src={`/assets/washes/${color}.webp`}
      width="1200"
      height="880"
      alt=""
      decoding="async"
    />
  );
}

function Phrase({ name, when }) {
  const [width, height] = lettering[name];
  return (
    <span
      className="phrase"
      data-when={when}
      aria-hidden="true"
      style={{
        "--phrase": `url("/assets/lettering/${name}.svg")`,
        aspectRatio: `${width} / ${height}`,
      }}
    />
  );
}

/**
 * A handwritten phrase. The artwork takes the current text color.
 * `stacked` names a taller version for narrow screens.
 */
export function Lettering({ name, stacked, text, className }) {
  return (
    <span className={cn("lettering", className)}>
      {text && <span className="sr-only">{text}</span>}
      <Phrase name={name} when={stacked && "wide"} />
      {stacked && <Phrase name={stacked} when="narrow" />}
    </span>
  );
}

/** A photographed object without its background. */
export function CutOut({ name, className, alt = "", ...props }) {
  const { width, height, variants } = cutouts[name];
  return (
    <img
      className={cn("cutout", className)}
      src={variants.at(-1).src}
      srcSet={variants.map((item) => `${item.src} ${item.width}w`).join(", ")}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      {...props}
    />
  );
}

/** Small canvases that drift in place. Position each one with `data-canvas`. */
export function FloatingCanvases({ names, sizes, className }) {
  return (
    <div
      className={cn("canvases", className)}
      role="img"
      aria-label="Small canvases that guests painted at the café"
    >
      {names.map((name) => (
        <CutOut key={name} name={name} data-canvas={name} sizes={sizes} />
      ))}
    </div>
  );
}

/** A link styled as a button. Use `to` for a page and `href` for another site. */
export function ActionLink({
  to,
  href,
  tone = "honey",
  icon: Icon = ArrowRight,
  className,
  children,
  ...props
}) {
  const content = (
    <>
      <span>{children}</span>
      {Icon && <Icon aria-hidden="true" className="action-icon" />}
    </>
  );
  return (
    <Button
      asChild
      data-tone={tone}
      className={cn(
        "action",
        tone.startsWith("glass") && "paint-glass",
        className,
      )}
    >
      {to ? (
        <Link to={to} {...props}>
          {content}
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noreferrer" {...props}>
          {content}
        </a>
      )}
    </Button>
  );
}
