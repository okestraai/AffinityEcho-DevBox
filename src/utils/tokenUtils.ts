// src/utils/tokenUtils.ts
import { CookieUtil } from './cookies';

// Matches the refresh token's lifetime on the server; each renewal starts the count again.
export const SESSION_DAYS = 30;

export const TokenUtils = {
  /**
   * Get access token from cookies
   */
  getAccessToken(): string | null {
    return CookieUtil.get('access_token');
  },

  /**
   * Get refresh token from cookies
   */
  getRefreshToken(): string | null {
    return CookieUtil.get('refresh_token');
  },

  /**
   * Set both tokens in cookies
   */
  setTokens(accessToken: string, refreshToken: string): void {
    CookieUtil.set('access_token', accessToken, SESSION_DAYS);
    CookieUtil.set('refresh_token', refreshToken, SESSION_DAYS);
  },

  /**
   * Clear all tokens from cookies and localStorage (cleanup of old installs)
   */
  clearTokens(): void {
    CookieUtil.remove('access_token');
    CookieUtil.remove('refresh_token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  },

  /**
   * Check if user has valid tokens
   */
  hasTokens(): boolean {
    return !!this.getAccessToken();
  },
};
