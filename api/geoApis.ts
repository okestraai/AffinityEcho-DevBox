// api/geoApis.ts — geofencing: where the server places the signed-in member.
import { getAuthInstance, API_URL, unwrap } from "./base";
import type { Section } from "../src/constants/geo";

export interface GeoPlace {
  country: string | null;
  region: string | null;
}

export interface MyGeo {
  profile: GeoPlace;
  ip: GeoPlace;
  ip_enabled: boolean;
  sections: Partial<Record<Section, boolean>>;
}

// GET /geo/me — the member's profile and IP location and which sections are open to them.
export const GetMyGeo = async (): Promise<MyGeo> => {
  const api = getAuthInstance();
  const res = await api.get(`${API_URL}/geo/me`);
  return unwrap(res) as MyGeo;
};
