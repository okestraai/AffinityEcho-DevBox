// Keeps a member signed in while they keep coming back: the sign-in is renewed at most once a day
// on use, so it only runs out after a month with no visits.
import axios from 'axios';
import { TokenUtils } from './tokenUtils';

export const RENEW_EVERY_MS = 24 * 60 * 60 * 1000;
const RENEWED_KEY = 'affinityecho-session-renewed-at';

// 'renewed': fresh tokens saved. 'skipped': renewed recently or nothing to renew with.
// 'expired': the server refused the refresh token, so the sign-in is over.
// 'failed': no answer or a server error; the current sign-in is left alone.
export type RenewResult = 'renewed' | 'skipped' | 'expired' | 'failed';

let inFlight: Promise<RenewResult> | null = null;

const lastRenewed = (): number => {
  try {
    const at = Number(localStorage.getItem(RENEWED_KEY));
    return Number.isFinite(at) && at > 0 ? at : 0;
  } catch {
    return 0;
  }
};

export const markRenewed = (at: number = Date.now()): void => {
  try {
    localStorage.setItem(RENEWED_KEY, String(at));
  } catch {
    // No storage: the next visit renews again, which is harmless.
  }
};

// Only a refusal ends the sign-in; a dropped connection or a restarting server must not.
export const isSessionRefusal = (error: unknown): boolean => {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return status === 400 || status === 401 || status === 403;
};

export function renewSession({ force = false }: { force?: boolean } = {}): Promise<RenewResult> {
  const refreshToken = TokenUtils.getRefreshToken();
  if (!refreshToken) return Promise.resolve('skipped');
  const last = lastRenewed();
  if (!force && last && Date.now() - last < RENEW_EVERY_MS) return Promise.resolve('skipped');
  if (inFlight) return inFlight;

  inFlight = axios
    .post(`${import.meta.env.VITE_API_URL}/auth/refresh-token`, { refreshToken })
    .then((res): RenewResult => {
      const data = res.data?.data ?? res.data;
      if (!data?.access_token) return 'failed';
      TokenUtils.setTokens(data.access_token, data.refresh_token ?? refreshToken);
      markRenewed();
      return 'renewed';
    })
    .catch((error): RenewResult => (isSessionRefusal(error) ? 'expired' : 'failed'))
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
