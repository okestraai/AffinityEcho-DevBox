// Geofencing: sections an admin can limit by region (continent) or country.
// The server decides; the app only hides what /auth/me says is closed.

export type Section =
  | "global_forums"
  | "nooks"
  | "events"
  | "feed_posts"
  | "mentorship"
  | "referrals";

export const SECTIONS: { id: Section; label: string }[] = [
  { id: "global_forums", label: "Global forums" },
  { id: "nooks", label: "Nooks" },
  { id: "events", label: "Events" },
  { id: "feed_posts", label: "Public feed posts" },
  { id: "mentorship", label: "Mentorship" },
  { id: "referrals", label: "Referrals" },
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

// Short form for tables: Profile / IP / Either.
export function sourceShort(source: string | null | undefined): string {
  return source === "ip" ? "IP" : source === "either" ? "Either" : "Profile";
}

export function sourceLabel(source: string | null | undefined): string {
  return GEO_SOURCES.find((s) => s.id === source)?.label ?? "Profile country";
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

export const GEO_RESTRICTED = "GEO_RESTRICTED";

// A missing map or key means open: older servers don't send sections.
export function sectionOpen(
  user: { sections?: Partial<Record<Section, boolean>> } | null | undefined,
  section: Section,
): boolean {
  return user?.sections?.[section] !== false;
}

// Dashboard tabs that belong to one section. Feeds and Forums mix sections, so they stay.
export const TAB_SECTION: Record<string, Section | undefined> = {
  nooks: "nooks",
  events: "events",
  mentorship: "mentorship",
};
