import { Link } from "react-router-dom";
import FormPage from "@/components/FormPage";
import "./team-door.css";

/** The sign-in page for the team, outside the public header and footer. */
export default function TeamDoor({ tone, className = "", ...page }) {
  const logo =
    tone === "honey" ? "fourthplace-logo-day" : "fourthplace-logo-night";
  return (
    <main className="site team-door">
      <Link to="/" className="team-door-logo">
        <img src={`/assets/${logo}.svg`} alt="Fourth Place" />
      </Link>
      <FormPage
        {...page}
        tone={tone}
        className={`team-door-room ${className}`}
      />
    </main>
  );
}
