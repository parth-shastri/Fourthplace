export function normalizeRotation(degrees) {
  return ((degrees % 360) + 360) % 360;
}

export function landingRotation(current, index, count, turns = 6) {
  if (!Number.isInteger(index) || index < 0 || index >= count) {
    throw new RangeError("The prize index is outside the wheel.");
  }
  const target = normalizeRotation(-((index + 0.5) * 360) / count);
  return current + turns * 360 + normalizeRotation(target - normalizeRotation(current));
}

export function polarPoint(radius, degrees, center = 220) {
  const radians = (degrees * Math.PI) / 180;
  return { x: center + radius * Math.cos(radians), y: center + radius * Math.sin(radians) };
}

export function sectorPath(index, count, radius = 187) {
  const start = polarPoint(radius, -90 + (index * 360) / count);
  const end = polarPoint(radius, -90 + ((index + 1) * 360) / count);
  return `M220 220 L${start.x} ${start.y} A${radius} ${radius} 0 ${360 / count > 180 ? 1 : 0} 1 ${end.x} ${end.y} Z`;
}
