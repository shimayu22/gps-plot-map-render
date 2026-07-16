import { distanceMetersFromCoordinates } from "../../shared/distance";
import type { RouteGeoJsonFeature } from "@shared/types";

const MAX_GPX_BYTES = 10 * 1024 * 1024;
const TRKPT_PATTERN =
  /<(?:[\w-]+:)?trkpt\b[^>]*\blat="([^"]+)"[^>]*\blon="([^"]+)"[^>]*>/gi;

export function readGpxFile(file: File): Promise<string> {
  if (file.size === 0) {
    return Promise.reject(new Error("GPX ファイルが空です"));
  }
  if (file.size > MAX_GPX_BYTES) {
    return Promise.reject(new Error("GPX ファイルが大きすぎます（上限 10MB）"));
  }
  return file.text();
}

export function gpxTextToCoordinates(gpxText: string): GeoJSON.Position[] {
  if (!gpxText.trim()) {
    throw new Error("GPX ファイルが空です");
  }

  const coordinates: GeoJSON.Position[] = [];

  for (const match of gpxText.matchAll(TRKPT_PATTERN)) {
    const lat = Number(match[1]);
    const lon = Number(match[2]);

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      continue;
    }
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      continue;
    }

    coordinates.push([lon, lat]);
  }

  if (coordinates.length === 0) {
    throw new Error("GPX からトラックポイントを取得できません");
  }

  return coordinates;
}

export function buildRouteFeature(input: {
  id: string;
  title: string;
  date: string;
  url: string | null;
  coordinates: GeoJSON.Position[];
}): RouteGeoJsonFeature {
  const distanceMeters = distanceMetersFromCoordinates(input.coordinates);

  return {
    type: "Feature",
    geometry: {
      type: "LineString",
      coordinates: input.coordinates,
    },
    properties: {
      id: input.id,
      title: input.title,
      date: input.date,
      url: input.url,
      distanceMeters,
    },
  };
}

export async function gpxFileToFeature(input: {
  file: File;
  id: string;
  title: string;
  date: string;
  url: string | null;
}): Promise<RouteGeoJsonFeature> {
  const gpxText = await readGpxFile(input.file);
  const coordinates = gpxTextToCoordinates(gpxText);
  return buildRouteFeature({ ...input, coordinates });
}
