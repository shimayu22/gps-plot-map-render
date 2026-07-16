import type { RouteSummary } from "@shared/types";
import { sumDistanceMeters } from "@shared/distance";

export type RouteYearGroup = {
  year: string;
  routes: RouteSummary[];
  totalDistanceMeters: number | null;
};

function yearFromRouteDate(date: string): string {
  const year = date.slice(0, 4);
  return /^\d{4}$/.test(year) ? year : "日付不明";
}

export function routeIndexById(routes: RouteSummary[]): Map<string, number> {
  return new Map(routes.map((route, index) => [route.id, index]));
}

export function groupRoutesByYear(routes: RouteSummary[]): RouteYearGroup[] {
  const groups = new Map<string, RouteSummary[]>();

  for (const route of routes) {
    const year = yearFromRouteDate(route.date);
    const bucket = groups.get(year);
    if (bucket) {
      bucket.push(route);
    } else {
      groups.set(year, [route]);
    }
  }

  return [...groups.entries()]
    .sort(([yearA], [yearB]) => {
      if (yearA === "日付不明") {
        return 1;
      }
      if (yearB === "日付不明") {
        return -1;
      }
      return yearB.localeCompare(yearA);
    })
    .map(([year, yearRoutes]) => ({
      year,
      routes: [...yearRoutes].sort((a, b) => b.date.localeCompare(a.date)),
      totalDistanceMeters: sumDistanceMeters(yearRoutes.map((route) => route.distanceMeters)),
    }));
}
