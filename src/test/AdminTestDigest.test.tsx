// Admin Settings: emailing yourself a test digest.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsPage } from '../admin/pages/SettingsPage';
import { GetAdminSettings, SendTestDigest } from '../../api/adminApis';

vi.mock('../../api/adminApis', () => ({
  GetAdminSettings: vi.fn(),
  UpdateAdminSettings: vi.fn().mockResolvedValue({}),
  SendTestDigest: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(GetAdminSettings).mockResolvedValue({ notifications: { digest_frequency: 'daily' } });
});

async function openNotifications() {
  render(<SettingsPage />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: /Notifications/ }));
  return user;
}

describe('admin test digest', () => {
  it('emails the admin a test digest and says where it went', async () => {
    vi.mocked(SendTestDigest).mockResolvedValue({
      sentTo: 'admin@mail.com',
      subject: '"Asking for a raise" + 4 more conversations today',
      items: 5,
    });
    const user = await openNotifications();
    expect(screen.getByText(/top topics, posts and Nooks picked for them/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Send me a test digest/ }));
    expect(SendTestDigest).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Sent to admin@mail.com with the subject: "Asking for a raise" + 4 more conversations today',
    );
  });

  it('says whether the Copywriter agent or the template wrote the subject', async () => {
    vi.mocked(SendTestDigest).mockResolvedValue({
      sentTo: 'admin@mail.com', subject: 'Sam, would you push back here?', angle: 'question', source: 'agent', items: 4,
    });
    const user = await openNotifications();
    await user.click(screen.getByRole('button', { name: /Send me a test digest/ }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Sent to admin@mail.com with the subject: Sam, would you push back here? (Copywriter, question)',
    );
  });

  it('shows the error when sending fails', async () => {
    vi.mocked(SendTestDigest).mockRejectedValue(new Error('Email service not available'));
    const user = await openNotifications();
    await user.click(screen.getByRole('button', { name: /Send me a test digest/ }));
    expect(await screen.findByRole('status')).toHaveTextContent('Email service not available');
  });
});
