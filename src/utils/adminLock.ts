// The server answers admin calls with 403 ADMIN_LOCKED once the admin area has locked; the admin
// layout listens for this and shows the unlock screen.
export const ADMIN_LOCKED_EVENT = 'affinityecho:admin-locked';

export const isAdminLockedError = (error: unknown): boolean => {
  const res = (error as { response?: { status?: number; data?: { code?: string } } })?.response;
  return res?.status === 403 && res?.data?.code === 'ADMIN_LOCKED';
};

export const announceAdminLocked = (): void => {
  try {
    window.dispatchEvent(new Event(ADMIN_LOCKED_EVENT));
  } catch {
    // No window (tests without a DOM).
  }
};
