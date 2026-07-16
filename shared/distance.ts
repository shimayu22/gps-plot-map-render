const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const startLat = toRadians(lat1);
  const endLat = toRadians(lat2);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(startLat) * Math.cos(endLat) * Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

export function distanceMetersFromCoordinates(coordinates: GeoJSON.Position[]): number {
  if (coordinates.length < 2) {
    return 0;
  }

  let total = 0;

  for (let index = 1; index < coordinates.length; index += 1) {
    const [lon1, lat1] = coordinates[index - 1];
    const [lon2, lat2] = coordinates[index];

    if (
      !Number.isFinite(lat1) ||
      !Number.isFinite(lon1) ||
      !Number.isFinite(lat2) ||
      !Number.isFinite(lon2)
    ) {
      continue;
    }

    total += haversineDistanceMeters(lat1, lon1, lat2, lon2);
  }

  return Math.round(total);
}

export function formatRouteDistanceLabel(distanceMeters: number | null | undefined): string | null {
  if (distanceMeters == null || distanceMeters < 0) {
    return null;
  }

  const km = distanceMeters / 1000;
  const roundedKm = Math.round(km * 10) / 10;
  return `約${roundedKm}km`;
}

export function sumDistanceMeters(
  distances: Array<number | null | undefined>,
): number | null {
  let total = 0;
  let hasAny = false;

  for (const distance of distances) {
    if (distance == null || distance < 0) {
      continue;
    }
    total += distance;
    hasAny = true;
  }

  return hasAny ? total : null;
}
