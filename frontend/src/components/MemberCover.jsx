import { useMemo } from "react";
import {
  COVER_HEIGHT,
  COVER_WIDTH,
  initials,
  memberArt,
} from "@/lib/member-art";
import "./member-cover.css";

/** A painted cover with the member's initials. The name is always beside it. */
export default function MemberCover({ member }) {
  const art = useMemo(() => memberArt(member.id), [member.id]);
  return (
    <div className="member-cover" data-tone={art.tone} aria-hidden="true">
      <div className="member-cover-art">
        {art.washes.map(({ wash, left, top, width, turn }) => (
          <img
            key={wash}
            src={`/assets/washes/${wash}.webp`}
            alt=""
            decoding="async"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${width}%`,
              rotate: `${turn}deg`,
            }}
          />
        ))}
        <svg
          viewBox={`0 0 ${COVER_WIDTH} ${COVER_HEIGHT}`}
          preserveAspectRatio="xMidYMid slice"
        >
          {art.rings.map(({ path, strong }) => (
            <path key={path} d={path} data-strong={strong || undefined} />
          ))}
        </svg>
      </div>
      <span className="member-avatar" data-tone={art.avatar}>
        {initials(member.name)}
      </span>
    </div>
  );
}
