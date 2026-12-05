// api/adminSessionApis.ts — the admin area's own lock; the member sign-in is not affected.
import { getAuthInstance, API_URL, unwrap } from "./base";

const BASE = `${API_URL}/auth/admin-session`;

export interface AdminSession {
  locked: boolean;
  timeoutMinutes: number;
}

export const GetAdminSession = async (): Promise<AdminSession> =>
  unwrap(await getAuthInstance().get(BASE));

export const LockAdminSession = async (): Promise<void> => {
  await getAuthInstance().post(`${BASE}/lock`);
};

export const SendAdminUnlockCode = async (): Promise<void> => {
  await getAuthInstance().post(`${BASE}/code`);
};

export const UnlockAdminSession = async (code: string): Promise<void> => {
  await getAuthInstance().post(`${BASE}/unlock`, { code });
};
