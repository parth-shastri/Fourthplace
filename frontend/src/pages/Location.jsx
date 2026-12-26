import { useEffect, useState } from "react";
import { api } from "../api";
import { Navigation } from "lucide-react";
import { ActionLink, Lettering, Wash } from "@/components/Paint";
import { imageProps } from "@/lib/media";
import "./location.css";

export default function Location() {
  const [cfg, setCfg] = useState(null);

  useEffect(() => {
    api("/auth/public-config")
      .then(setCfg)
      .catch(() =>
        setCfg({
          google_maps_api_key: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
          cafe_map_query:
            import.meta.env.VITE_CAFE_MAP_QUERY ||
            "Cafe Fourth Place, Shaniwar Peth, Rajmachi, Guruwar Peth, Satara, Maharashtra 415002",
          cafe_lat: 17.6785133,
          cafe_lng: 73.9937337,
        }),
      );
  }, []);

  const query = encodeURIComponent(
    cfg?.cafe_map_query ||
      "Cafe Fourth Place, Shaniwar Peth, Rajmachi, Guruwar Peth, Satara, Maharashtra 415002",
  );
  const key = cfg?.google_maps_api_key?.trim();
  const hasUsableKey = key && key.toLowerCase() !== "your_google_maps_api_key";
  const embed = hasUsableKey
    ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=${query}`
    : `https://maps.google.com/maps?q=${query}&output=embed`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${query}`;

  return (
    <section className="room location-page" data-tone="forest">
      <img
        {...imageProps("/assets/editorial/courtyard-evening.webp")}
        className="room-photo"
        sizes="100vw"
        alt="Café tables, plants, and rope-hung bulbs in the Fourth Place courtyard"
        fetchPriority="high"
      />
      <Wash color="pine" className="location-wash" />
      <div className="stage">
        <h1>
          <span className="display">Find</span>{" "}
          <Lettering name="the-door" text="the door" />
        </h1>
        <div className="location-details">
          <p className="lede">
            Shaniwar Peth, Rajmachi, Guruwar Peth, Satara, Maharashtra 415002.
            Open from 11:00 AM to 11:00 PM.
          </p>
          <ActionLink href={directions} icon={Navigation}>
            Directions
          </ActionLink>
        </div>
        <div className="location-map paint-glass">
          <iframe title="Fourth Place map" src={embed} loading="lazy" />
        </div>
      </div>
    </section>
  );
}
