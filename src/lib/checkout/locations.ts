export type Coordinates = [latitude: number, longitude: number];

type Located = { coords: Coordinates };

const rad = Math.PI / 180;

// The haversine is monotonic for distances up to half the Earth's circumference.
// Sorting needs only the relative order, not the distance in kilometres.
function haversine([lat, lon]: Coordinates, [otherLat, otherLon]: Coordinates) {
  return (
    Math.sin(((lat - otherLat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) *
      Math.cos(otherLat * rad) *
      Math.sin(((lon - otherLon) * rad) / 2) ** 2
  );
}

export function nearestFirst<T extends Located>(
  places: T[],
  origin: Coordinates,
): T[] {
  return [...places].sort(
    (a, b) => haversine(origin, a.coords) - haversine(origin, b.coords),
  );
}

// The keyless demo uses the design's static, non-georeferenced background.
// Plot only nearby markers, relative to the selected address or the visitor.
export function previewPosition([lat, lon]: Coordinates, center: Coordinates) {
  const scale = 460;
  const x = 50 + (lon - center[1]) * Math.cos(center[0] * rad) * scale;
  const y = 50 + (center[0] - lat) * scale;
  if (x < 5 || x > 95 || y < 10 || y > 95) return null;
  return { left: x + "%", top: y + "%" };
}
