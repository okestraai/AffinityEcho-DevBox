// The admin sidebar: Settings is reachable from the menu for every admin.
// And the admin area's own lock: it locks after inactivity and opens again with an emailed code.
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AdminLayout } from '../admin/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { usePermission } from '../admin/hooks/usePermission';
import { useAdminIdleLogout } from '../admin/hooks/useAdminIdleLogout';
import {
  GetAdminSession,
  LockAdminSession,
  SendAdminUnlockCode,
  UnlockAdminSession,
} from '../../api/adminSessionApis';
import { ADMIN_LOCKED_EVENT } from '../utils/adminLock';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => ({
  ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
  useNavigate: () => mockNavigate,
}));
vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../admin/hooks/usePermission', () => ({ usePermission: vi.fn() }));
vi.mock('../admin/hooks/useAdminIdleLogout', () => ({ useAdminIdleLogout: vi.fn() }));
vi.mock('../../api/notificationApis', () => ({ GetUnreadCount: vi.fn().mockResolvedValue({ count: 0 }) }));
vi.mock('../components/NavComponent/NotificationsDropdown', () => ({ NotificationsDropdown: () => null }));
vi.mock('../Helper/ShowToast', () => ({ showToast: vi.fn() }));
vi.mock('../../api/adminSessionApis', () => ({
  GetAdminSession: vi.fn(),
  LockAdminSession: vi.fn().mockResolvedValue(undefined),
  SendAdminUnlockCode: vi.fn().mockResolvedValue(undefined),
  UnlockAdminSession: vi.fn().mockResolvedValue(undefined),
}));

const logout = vi.fn();

function renderAs(isSuperAdmin: boolean) {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: 'a1', username: 'Admin', email: 'admin@example.com', role: isSuperAdmin ? 'super_admin' : 'admin' },
    logout,
    logoutAfterIdle: vi.fn(),
  } as unknown as ReturnType<typeof useAuth>);
  vi.mocked(usePermission).mockReturnValue({
    hasPermission: () => false,
    isSuperAdmin,
  } as unknown as ReturnType<typeof usePermission>);
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <AdminLayout />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(GetAdminSession).mockResolvedValue({ locked: false, timeoutMinutes: 60 });
});

describe('admin sidebar', () => {
  it('shows Settings to an admin who is not a super admin', async () => {
    renderAs(false);
    await screen.findAllByRole('link');
    const link = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/admin/settings');
    expect(link).toBeTruthy();
    expect(link).toHaveTextContent('Settings');
  });

  it('shows Settings and Permissions to a super admin', async () => {
    renderAs(true);
    await screen.findAllByRole('link');
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/admin/settings');
    expect(hrefs).toContain('/admin/permissions');
  });
});

describe('admin area lock', () => {
  it('locks the admin area on idle and goes to the member app without signing out', async () => {
    renderAs(false);
    await screen.findAllByRole('link');
    const onIdle = vi.mocked(useAdminIdleLogout).mock.calls.at(-1)![0];
    await act(async () => {
      await onIdle();
    });
    expect(LockAdminSession).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
    expect(logout).not.toHaveBeenCalled();
  });

  it('shows the unlock screen when the area is locked, and opens it with the emailed code', async () => {
    vi.mocked(GetAdminSession).mockResolvedValue({ locked: true, timeoutMinutes: 60 });
    renderAs(false);
    const user = userEvent.setup();
    expect(await screen.findByText('Admin area locked')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Settings/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Email me a code' }));
    expect(SendAdminUnlockCode).toHaveBeenCalled();
    expect(screen.getByText(/a\*+@example.com/)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/6-digit code/), '123456');
    await user.click(screen.getByRole('button', { name: 'Open admin area' }));
    expect(UnlockAdminSession).toHaveBeenCalledWith('123456');
    await waitFor(() => expect(screen.queryByText('Admin area locked')).not.toBeInTheDocument());
  });

  it('shows the server error for a wrong code', async () => {
    vi.mocked(GetAdminSession).mockResolvedValue({ locked: true, timeoutMinutes: 60 });
    vi.mocked(UnlockAdminSession).mockRejectedValueOnce({
      response: { data: { message: 'That code is wrong or has expired.' } },
    });
    renderAs(false);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Email me a code' }));
    await user.type(screen.getByLabelText(/6-digit code/), '000000');
    await user.click(screen.getByRole('button', { name: 'Open admin area' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That code is wrong or has expired.');
  });

  it('switches to the unlock screen when the server says the area locked', async () => {
    renderAs(false);
    await screen.findAllByRole('link');
    act(() => {
      window.dispatchEvent(new Event(ADMIN_LOCKED_EVENT));
    });
    expect(screen.getByText('Admin area locked')).toBeInTheDocument();
  });

  it('can go back to the member app from the lock screen', async () => {
    vi.mocked(GetAdminSession).mockResolvedValue({ locked: true, timeoutMinutes: 60 });
    renderAs(false);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Back to AffinityEcho/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
  });
});
