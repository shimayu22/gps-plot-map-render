const ROUTE_COLORS = [
  "#2563eb",
  "#dc2626",
  "#16a34a",
  "#9333ea",
  "#ea580c",
  "#0891b2",
  "#be123c",
  "#4d7c0f",
];

export function colorForRoute(index: number): string {
  return ROUTE_COLORS[index % ROUTE_COLORS.length]!;
}

export function lineBounds(
  coordinates: GeoJSON.Position[],
): [[number, number], [number, number]] | null {
  if (coordinates.length === 0) {
    return null;
  }

  let minLat = Infinity;
  let minLng = Infinity;
  let maxLat = -Infinity;
  let maxLng = -Infinity;

  for (const [lng, lat] of coordinates) {
    minLat = Math.min(minLat, lat);
    minLng = Math.min(minLng, lng);
    maxLat = Math.max(maxLat, lat);
    maxLng = Math.max(maxLng, lng);
  }

  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ];
}

export function mergeBounds(
  boundsList: Array<[[number, number], [number, number]]>,
): [[number, number], [number, number]] | null {
  if (boundsList.length === 0) {
    return null;
  }

  let minLat = Infinity;
  let minLng = Infinity;
  let maxLat = -Infinity;
  let maxLng = -Infinity;

  for (const [[south, west], [north, east]] of boundsList) {
    minLat = Math.min(minLat, south);
    minLng = Math.min(minLng, west);
    maxLat = Math.max(maxLat, north);
    maxLng = Math.max(maxLng, east);
  }

  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ];
}
