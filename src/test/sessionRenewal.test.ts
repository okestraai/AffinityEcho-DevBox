import axios from 'axios';

vi.mock('../utils/tokenUtils', () => ({
  TokenUtils: { getRefreshToken: vi.fn(), setTokens: vi.fn() },
}));

import { TokenUtils } from '../utils/tokenUtils';
import { RENEW_EVERY_MS, isSessionRefusal, markRenewed, renewSession } from '../utils/sessionRenewal';

const ok = { data: { data: { access_token: 'at', refresh_token: 'rt' } } };

describe('renewSession', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(TokenUtils.setTokens).mockReset();
    vi.mocked(TokenUtils.getRefreshToken).mockReturnValue('rt-old');
    localStorage.clear();
  });

  it('swaps in both new tokens', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue(ok);
    expect(await renewSession()).toBe('renewed');
    expect(post).toHaveBeenCalledWith(expect.stringContaining('/auth/refresh-token'), { refreshToken: 'rt-old' });
    expect(TokenUtils.setTokens).toHaveBeenCalledWith('at', 'rt');
  });

  it('renews at most once a day unless forced', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue(ok);
    markRenewed(Date.now() - RENEW_EVERY_MS / 2);
    expect(await renewSession()).toBe('skipped');
    expect(post).not.toHaveBeenCalled();
    expect(await renewSession({ force: true })).toBe('renewed');

    markRenewed(Date.now() - RENEW_EVERY_MS - 1000);
    expect(await renewSession()).toBe('renewed');
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('does nothing without a refresh token', async () => {
    vi.mocked(TokenUtils.getRefreshToken).mockReturnValue(null);
    const post = vi.spyOn(axios, 'post');
    expect(await renewSession({ force: true })).toBe('skipped');
    expect(post).not.toHaveBeenCalled();
  });

  it('shares one request between callers', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue(ok);
    await Promise.all([renewSession(), renewSession()]);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('tells a refusal apart from a dropped connection', async () => {
    vi.spyOn(axios, 'post').mockRejectedValueOnce({ response: { status: 401 } });
    expect(await renewSession()).toBe('expired');
    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('Network Error'));
    expect(await renewSession()).toBe('failed');
    vi.spyOn(axios, 'post').mockRejectedValueOnce({ response: { status: 502 } });
    expect(await renewSession()).toBe('failed');
    expect(TokenUtils.setTokens).not.toHaveBeenCalled();
  });

  it('counts only 400, 401 and 403 as refusals', () => {
    expect(isSessionRefusal({ response: { status: 401 } })).toBe(true);
    expect(isSessionRefusal({ response: { status: 403 } })).toBe(true);
    expect(isSessionRefusal({ response: { status: 500 } })).toBe(false);
    expect(isSessionRefusal(new Error('Network Error'))).toBe(false);
  });
});
