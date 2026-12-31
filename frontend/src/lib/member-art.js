/** Cover artwork that depends only on the member ID, so it never changes. */

export const COVER_WIDTH = 640;
export const COVER_HEIGHT = 140;

const TONES = {
  forest: { washes: ["sage", "leaf", "gold"], avatars: ["honey", "sage"] },
  moss: { washes: ["pine", "honey", "leaf"], avatars: ["honey", "cream"] },
  honey: { washes: ["gold", "cream", "leaf"], avatars: ["forest", "moss"] },
  sage: { washes: ["pine", "honey", "cream"], avatars: ["forest", "honey"] },
};
const RINGS = 26;
const STEPS = 90;

/** A repeatable source of numbers from 0 to 1 (FNV-1a, then mulberry32). */
function randomFrom(text) {
  let state = 2166136261;
  for (const character of text)
    state = Math.imul(state ^ character.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function memberArt(id) {
  const random = randomFrom(id);
  const between = (low, high) => low + random() * (high - low);
  const pick = (list) => list[Math.floor(random() * list.length)];

  const tone = pick(Object.keys(TONES));
  const { washes, avatars } = TONES[tone];
  const skipped = pick(washes);

  // Rings spread from one point, as in a stirred coffee. Two waves bend them.
  const x = between(0.2, 0.9) * COVER_WIDTH;
  const y = between(-0.1, 1.1) * COVER_HEIGHT;
  const gap = between(13, 21);
  const accent = Math.floor(between(3, 7));
  const waves = [
    { count: Math.floor(between(2, 5)), size: between(0.06, 0.16) },
    { count: Math.floor(between(5, 10)), size: between(0.015, 0.05) },
  ].map((wave) => ({
    ...wave,
    start: between(0, 2 * Math.PI),
    twist: between(-0.12, 0.12),
  }));
  const rings = Array.from({ length: RINGS }, (_, ring) => {
    const points = Array.from({ length: STEPS }, (_, step) => {
      const angle = (step / STEPS) * 2 * Math.PI;
      const bend = waves.reduce(
        (sum, { count, size, start, twist }) =>
          sum + size * Math.sin(count * angle + start + twist * ring),
        1,
      );
      const radius = (ring + 0.6) * gap * bend;
      return `${(x + radius * Math.cos(angle)).toFixed(1)} ${(y + radius * Math.sin(angle)).toFixed(1)}`;
    });
    return { path: `M${points.join("L")}Z`, strong: ring % accent === 0 };
  });

  return {
    tone,
    avatar: pick(avatars),
    rings,
    washes: washes
      .filter((wash) => wash !== skipped)
      .map((wash, index) => ({
        wash,
        left: between(-25, 15) + index * 45,
        top: between(-130, -20),
        width: between(65, 95),
        turn: between(-30, 30) + pick([0, 180]),
      })),
  };
}

/** The first letter of the first and last names, in any script. */
export function initials(name) {
  const letters = new Intl.Segmenter();
  const words = name.trim().split(/\s+/).filter(Boolean);
  return [...new Set([0, words.length - 1])]
    .filter((index) => words[index])
    .map((index) => [...letters.segment(words[index])][0].segment)
    .join("")
    .toLocaleUpperCase();
}
