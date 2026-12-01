// Geofencing: admins limit whose CONTENT members see in each section, by region (continent) or
// country. Every feature stays available everywhere; the server filters the content.

export type Section =
  | "global_forums"
  | "nooks"
  | "events"
  | "feed_posts"
  | "mentorship"
  | "referrals";

export const SECTIONS: { id: Section; label: string }[] = [
  { id: "global_forums", label: "Forum topics" },
  { id: "nooks", label: "Nooks" },
  { id: "feed_posts", label: "Public posts" },
  { id: "events", label: "Events" },
  { id: "referrals", label: "Referrals" },
  { id: "mentorship", label: "Mentors" },
];

export type GeoSource = "profile" | "ip" | "either";

// A geofence is either region-level (continents) or country-level, never both.
export type GeoLevel = "region" | "country";

export interface GeofenceRule {
  id: string;
  name: string;
  enabled: boolean;
  level: GeoLevel;
  regions: string[];
  countries: string[];
  source: GeoSource;
  sections: Section[];
}

export interface GeofenceSettings {
  ip_enabled: boolean;
  rules: GeofenceRule[];
}

export const MAX_GEOFENCE_RULES = 20;

// Mirrors the server's checks so admins see problems before saving. Returns a message or null.
export function geofenceRuleProblem(rule: GeofenceRule): string | null {
  const name = rule.name.trim();
  if (!name || name.length > 60) return "Give the rule a name (up to 60 characters).";
  if (rule.level === "region" && (rule.regions.length === 0 || rule.countries.length > 0))
    return "Pick at least one region.";
  if (rule.level === "country" && (rule.countries.length === 0 || rule.regions.length > 0))
    return "Pick at least one country.";
  if (rule.sections.length === 0) return "Pick at least one section.";
  return null;
}

export const GEO_SOURCES: { id: GeoSource; label: string }[] = [
  { id: "profile", label: "Profile country" },
  { id: "ip", label: "IP location" },
  { id: "either", label: "Either" },
];

// Continents, with the codes Cloudflare uses.
export const REGIONS: { code: string; name: string }[] = [
  { code: "AF", name: "Africa" },
  { code: "AN", name: "Antarctica" },
  { code: "AS", name: "Asia" },
  { code: "EU", name: "Europe" },
  { code: "NA", name: "North America" },
  { code: "OC", name: "Oceania" },
  { code: "SA", name: "South America" },
];

export function regionName(code: string | null | undefined): string {
  if (!code) return "";
  return REGIONS.find((r) => r.code === code)?.name ?? code;
}

// A place code is a region (continent) code or an ISO country code.
export function isRegionCode(code: string): boolean {
  return REGIONS.some((r) => r.code === code);
}
