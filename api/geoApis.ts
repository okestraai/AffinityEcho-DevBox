// api/geoApis.ts — geofencing: where the server places the signed-in member.
import { getAuthInstance, API_URL, unwrap } from "./base";
import type { Section } from "../src/constants/geo";

export interface GeoPlace {
  country: string | null;
  region: string | null;
}

// Where a member stands in one section: `fenced` is false when no enabled rule covers it.
// `inside` lists the bubbles (region codes like "AF" or country codes like "NG") the member is in;
// empty means they're outside every fenced place and see everything except those places' content.
export interface SectionFence {
  fenced: boolean;
  inside: string[];
}

export interface MyGeo {
  profile: GeoPlace;
  ip: GeoPlace;
  ip_enabled: boolean;
  sections: Partial<Record<Section, SectionFence>>;
}

// GET /geo/me — the member's profile and IP location and, per section, whose content they see.
export const GetMyGeo = async (): Promise<MyGeo> => {
  const api = getAuthInstance();
  const res = await api.get(`${API_URL}/geo/me`);
  return unwrap(res) as MyGeo;
};
