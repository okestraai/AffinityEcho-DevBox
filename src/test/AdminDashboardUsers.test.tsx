import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../api/adminApis', () => ({
  GetAdminDashboard: vi.fn().mockResolvedValue({
    users: {
      total: 1340, active_today: 90, new_this_week: 40, suspended: 0, deactivated: 0, deleted: 0,
      real: { total: 1040, active_today: 25, new_this_week: 6 },
      ai: { total: 300, active_today: 65, new_this_week: 34 },
    },
    reports: { total: 0, submitted: 0, under_review: 0, resolved_this_week: 0, high_priority: 0 },
    content: { feed_posts_today: 0, forum_topics_today: 0, nook_messages_today: 0, hidden_content_total: 0 },
    forums: { total: 0, global: 0, company_based: 0 },
    mentorship: { active_sessions: 0, pending_requests: 0, completed_this_month: 0 },
    chart: { labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], user_signups_7d: [0, 0, 0, 0, 0, 0, 0], reports_7d: [0, 0, 0, 0, 0, 0, 0] },
  }),
  GetAdminLogs: vi.fn().mockResolvedValue({ data: [] }),
}));

import { DashboardPage } from '../admin/pages/DashboardPage';

const card = (title: string) => screen.getByText(title, { selector: 'p.uppercase' }).closest('div.bg-white') as HTMLElement;

describe('Admin dashboard user counts', () => {
  it('shows people and AI accounts as two separate numbers', async () => {
    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    await screen.findByText('AI Users');
    expect(within(card('Users')).getByText('1,040')).toBeInTheDocument();
    expect(within(card('Users')).getByText(/\+6 this week/)).toBeInTheDocument();
    expect(within(card('AI Users')).getByText('300')).toBeInTheDocument();
    expect(within(card('AI Users')).getByText(/\+34 this week/)).toBeInTheDocument();
    expect(within(card('Users Active Today')).getByText('25')).toBeInTheDocument();
    expect(within(card('Users Active Today')).getByText(/\+65 AI/)).toBeInTheDocument();
    expect(screen.queryByText('1,340')).not.toBeInTheDocument();
  });
});
