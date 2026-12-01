import { showToast } from "../Helper/ShowToast";
import { GEO_RESTRICTED } from "../constants/geo";

// Fired when the server refuses a section for the member's region, so the signed-in user
// (and with it the navigation) is reloaded. AuthContext listens; no import cycle.
export const GEO_RESTRICTED_EVENT = "affinity:geo-restricted";

const TOAST_GAP_MS = 10_000;
let lastToastAt = 0;

export function isGeoRestricted(error: unknown): boolean {
  const res = (error as { response?: { status?: number; data?: { code?: unknown } } })?.response;
  return res?.status === 403 && res?.data?.code === GEO_RESTRICTED;
}

// One toast per burst of refused calls, then ask the app to refresh what the member can see.
export function handleGeoRestricted(error: unknown): boolean {
  if (!isGeoRestricted(error)) return false;
  const now = Date.now();
  if (now - lastToastAt > TOAST_GAP_MS) {
    lastToastAt = now;
    showToast("This isn't available in your region yet.", "info");
    try {
      window.dispatchEvent(new Event(GEO_RESTRICTED_EVENT));
    } catch {
      // No window (tests or server): nothing to refresh.
    }
  }
  return true;
}

// Tests only.
export function resetGeoRestrictedToast() {
  lastToastAt = 0;
}
