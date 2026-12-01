// The admin sidebar: Settings is reachable from the menu for every admin.
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminLayout } from '../admin/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { usePermission } from '../admin/hooks/usePermission';

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../admin/hooks/usePermission', () => ({ usePermission: vi.fn() }));
vi.mock('../admin/hooks/useAdminIdleLogout', () => ({ useAdminIdleLogout: vi.fn() }));
vi.mock('../../api/notificationApis', () => ({ GetUnreadCount: vi.fn().mockResolvedValue({ count: 0 }) }));
vi.mock('../components/NavComponent/NotificationsDropdown', () => ({ NotificationsDropdown: () => null }));

function renderAs(isSuperAdmin: boolean) {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: 'a1', username: 'Admin', role: isSuperAdmin ? 'super_admin' : 'admin' },
    logout: vi.fn(),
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

describe('admin sidebar', () => {
  it('shows Settings to an admin who is not a super admin', () => {
    renderAs(false);
    const link = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/admin/settings');
    expect(link).toBeTruthy();
    expect(link).toHaveTextContent('Settings');
  });

  it('shows Settings and Permissions to a super admin', () => {
    renderAs(true);
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/admin/settings');
    expect(hrefs).toContain('/admin/permissions');
  });
});
