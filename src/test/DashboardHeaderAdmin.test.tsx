// Admins can get back to the admin area from the member app.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DashboardHeader } from '../components/NavComponent/DashboardHeader';
import { useAuth } from '../hooks/useAuth';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => ({
  ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
  useNavigate: () => mockNavigate,
}));
vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('../components/NavComponent/NotificationsDropdown', () => ({ NotificationsDropdown: () => null }));
vi.mock('../../api/messaging', () => ({ GetConnectableUsers: vi.fn().mockResolvedValue([]) }));

const renderAs = (role: string) => {
  vi.mocked(useAuth).mockReturnValue({ user: { id: 'u1', role } } as unknown as ReturnType<typeof useAuth>);
  render(
    <MemoryRouter>
      <DashboardHeader
        activeTab="feeds"
        unreadCount={0}
        showNotificationsDropdown={false}
        setShowNotificationsDropdown={() => {}}
        onTabChange={() => {}}
        onUnreadCountChange={() => {}}
      />
    </MemoryRouter>,
  );
};

describe('DashboardHeader admin link', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(['admin', 'super_admin'])('takes a %s to the admin area', async (role) => {
    renderAs(role);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Admin area' }));
    expect(mockNavigate).toHaveBeenCalledWith('/admin');
  });

  it('is not shown to members', () => {
    renderAs('user');
    expect(screen.queryByRole('button', { name: 'Admin area' })).not.toBeInTheDocument();
  });
});
