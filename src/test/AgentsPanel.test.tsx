// Admin Settings: the Activity agents section.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsPage } from '../admin/pages/SettingsPage';
import {
  GetAdminSettings,
  UpdateAdminSettings,
  RunAgents,
  GetAgentRuns,
  GetAgentActions,
  GetNewsThemes,
  RefreshNewsThemes,
  GetCriticAudit,
  StartCriticAudit,
} from '../../api/adminApis';

vi.mock('../../api/adminApis', () => ({
  GetAdminSettings: vi.fn(),
  UpdateAdminSettings: vi.fn().mockResolvedValue({}),
  RunAgents: vi.fn().mockResolvedValue({ runId: 'run-new' }),
  GetAgentRuns: vi.fn().mockResolvedValue([]),
  GetAgentActions: vi.fn().mockResolvedValue([]),
  GetNewsThemes: vi.fn(),
  RefreshNewsThemes: vi.fn(),
  GetCriticAudit: vi.fn(),
  StartCriticAudit: vi.fn(),
}));

const doneRun = {
  id: 'run-1',
  started_at: '2026-11-30T08:00:00Z',
  finished_at: '2026-11-30T08:05:00Z',
  dry_run: true,
  trigger: 'manual' as const,
  status: 'done' as const,
  counts: {
    forum: { planned: 2, done: 2, failed: 0, skipped: 0 },
    nook: { planned: 1, done: 0, failed: 1, skipped: 0 },
  },
  errors: ['LLM timed out once'],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(GetAdminSettings).mockResolvedValue({
    agents: {
      enabled: false,
      agents: { forum: true, nook: true, feed: true, conversation: true, engagement: true },
      quotas: { topics: 30, nooks: 10, posts: 40, comments: 150, engagements: 500 },
      max_per_persona: 12,
      llm: 'vllm',
      tester_user_ids: ['t1', 't2', 't3'],
    },
  });
  vi.mocked(UpdateAdminSettings).mockReset().mockResolvedValue({});
  vi.mocked(RunAgents).mockReset().mockResolvedValue({ runId: 'run-new' });
  vi.mocked(GetAgentRuns).mockReset().mockResolvedValue([]);
  vi.mocked(GetAgentActions).mockReset().mockResolvedValue([]);
  vi.mocked(GetNewsThemes).mockReset().mockResolvedValue({ running: false, themeDate: '2026-12-04', themes: [] });
  vi.mocked(RefreshNewsThemes).mockReset().mockResolvedValue({ started: true });
  vi.mocked(GetCriticAudit).mockReset().mockResolvedValue({ running: false, last: null });
  vi.mocked(StartCriticAudit).mockReset().mockResolvedValue({ started: true });
});

async function openAgents() {
  render(<SettingsPage />);
  const user = userEvent.setup();
  await waitFor(() => expect(GetAdminSettings).toHaveBeenCalled());
  await user.click(screen.getByRole('button', { name: /Activity agents/ }));
  await screen.findByText(/Tester accounts agents may engage/);
  return user;
}

describe('Activity agents settings', () => {
  it('shows the saved settings and the tester count', async () => {
    await openAgents();
    expect(screen.getByRole('switch', { name: 'Agents on' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('switch', { name: 'Forum agent' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByDisplayValue('150')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('No runs yet.')).toBeInTheDocument();
  });

  it('saves only the agents section, without the tester list', async () => {
    const user = await openAgents();
    await user.click(screen.getByRole('switch', { name: 'Agents on' }));
    expect(screen.getByText(/every day until you switch this off/)).toBeInTheDocument();
    await user.click(screen.getByRole('switch', { name: 'Engagement agent' }));
    const topics = screen.getByLabelText(/Topics per day/);
    await user.clear(topics);
    await user.type(topics, '5');
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));
    await waitFor(() => expect(UpdateAdminSettings).toHaveBeenCalledTimes(1));
    const [key, body] = vi.mocked(UpdateAdminSettings).mock.calls[0];
    expect(key).toBe('agents');
    expect(body).toEqual({
      enabled: true,
      agents: { forum: true, nook: true, feed: true, conversation: true, engagement: false, onboarding: true },
      quotas: { topics: 5, nooks: 10, posts: 40, comments: 150, engagements: 500, accounts: 12 },
      max_per_persona: 12,
      min_space_members: 8,
      min_students: 100,
      skip_spaces: ['Memorial University of Newfoundland', 'Staples Canada'],
      llm: 'vllm',
      news: {
        enabled: true,
        share: 0.5,
        categories: ['politics', 'business', 'work', 'immigration', 'discrimination', 'identity', 'law', 'tech', 'students', 'general'],
      },
      critic: { enabled: true, min_coherent: 4 },
    });
    expect(body).not.toHaveProperty('tester_user_ids');
  });

  it("shows the News agent's themes and its sources", async () => {
    vi.mocked(GetNewsThemes).mockResolvedValue({
      running: false,
      themeDate: '2026-12-04',
      influence: { today: { themed: 12, total: 25 }, last7: { themed: 101, total: 198 } },
      themes: [{
        id: 'th1', themeDate: '2026-12-04', rank: 1, title: 'November jobs report', category: 'work',
        summary: 'Hiring slowed.', angle: 'How secure does your job feel?', sourceCount: 7,
        sources: ['CNBC', 'Fox Business'], headlines: [{ source: 'CNBC', title: 'Payrolls miss' }], usedToday: 2,
      }],
    });
    const user = await openAgents();
    expect(await screen.findByText('Themes for 2026-12-04')).toBeInTheDocument();
    expect(screen.getByText('1. November jobs report')).toBeInTheDocument();
    expect(screen.getByText('7 sources')).toBeInTheDocument();
    expect(screen.getByText('· used 2 of 3 today')).toBeInTheDocument();
    expect(screen.getByTestId('news-influence')).toHaveTextContent(
      'Target 50% · today 48% (12 of 25) · 7 days 51% (101 of 198)',
    );
    expect(screen.getByText('How secure does your job feel?')).toBeInTheDocument();
    await user.click(screen.getByText('1. November jobs report'));
    expect(screen.getByText('CNBC: Payrolls miss')).toBeInTheDocument();
  });

  it('reads the news again on request and saves the share and categories', async () => {
    const user = await openAgents();
    await user.click(await screen.findByRole('button', { name: /Refresh themes/ }));
    expect(RefreshNewsThemes).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: /Reading the news/ })).toBeDisabled();

    const share = screen.getByRole('spinbutton', { name: 'News influence (%)' });
    await user.clear(share);
    await user.type(share, '20');
    await user.click(screen.getByRole('checkbox', { name: 'politics' }));
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));
    await waitFor(() => expect(UpdateAdminSettings).toHaveBeenCalledTimes(1));
    const news = (vi.mocked(UpdateAdminSettings).mock.calls[0][1] as any).news;
    expect(news.share).toBe(0.2);
    expect(news.categories).not.toContain('politics');
  });

  it('saves the critic switch and strictness', async () => {
    const user = await openAgents();
    await user.click(screen.getByRole('switch', { name: 'Critic on' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Critic strictness' }), '5');
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));
    await waitFor(() => expect(UpdateAdminSettings).toHaveBeenCalledTimes(1));
    expect((vi.mocked(UpdateAdminSettings).mock.calls[0][1] as any).critic).toEqual({ enabled: false, min_coherent: 5 });
  });

  it('shows the last check and starts a new one', async () => {
    vi.mocked(GetCriticAudit).mockResolvedValue({
      running: false,
      last: {
        apply: false, days: 14, startedAt: '2026-12-04T10:00:00Z', finishedAt: '2026-12-04T10:05:00Z',
        checked: 40, passed: 35, removed: 0, wouldRemove: 4, keptForMembers: 1, errors: 0,
        items: [{ id: 't1', kind: 'post', preview: 'My uncle runs a small machine shop', outcome: 'would_remove', notes: 'coherent 2' }],
      },
    });
    const user = await openAgents();
    expect(await screen.findByTestId('critic-audit-summary')).toHaveTextContent(
      'Last check: 40 checked · 35 passed · 4 would be removed · 1 kept (real members replied)',
    );
    expect(screen.getByText('My uncle runs a small machine shop')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Check recent content/ }));
    expect(StartCriticAudit).toHaveBeenCalledWith(false);
    expect(await screen.findByRole('button', { name: /Checking/ })).toBeDisabled();
  });

  it('asks before removing failures', async () => {
    const user = await openAgents();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await user.click(await screen.findByRole('button', { name: /Remove failures/ }));
    expect(StartCriticAudit).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /Remove failures/ }));
    expect(StartCriticAudit).toHaveBeenCalledWith(true);
    confirm.mockRestore();
  });

  it('starts a dry run without asking', async () => {
    const user = await openAgents();
    const confirm = vi.spyOn(window, 'confirm');
    await user.click(screen.getByRole('button', { name: 'Dry run' }));
    await waitFor(() => expect(RunAgents).toHaveBeenCalledWith({ dryRun: true }));
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it('asks before a live run and only starts it when confirmed', async () => {
    const user = await openAgents();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await user.click(screen.getByRole('button', { name: 'Run now' }));
    expect(confirm).toHaveBeenCalledWith('Agents will post as seeded accounts now. Continue?');
    expect(RunAgents).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Run now' }));
    await waitFor(() => expect(RunAgents).toHaveBeenCalledWith({}));
    confirm.mockRestore();
  });

  it('lists runs with their counts and loads actions when a run is opened', async () => {
    vi.mocked(GetAgentRuns).mockResolvedValue([doneRun]);
    vi.mocked(GetAgentActions).mockResolvedValue([
      {
        id: 'a1', agent: 'forum', action: 'create_topic', persona_username: 'BraveLeader12',
        target_type: 'forum', created_id: null, status: 'dry_run', error: null,
        preview: 'How do you handle exam stress?', created_at: '2026-11-30T08:01:00Z',
        news_theme: 'Campus burnout',
        critic_verdict: 'revised',
        critic_notes: 'coherent 3; wandered',
      },
    ]);
    const user = await openAgents();
    const run = await screen.findByRole('button', { expanded: false });
    expect(within(run).getByText('Forum: 2/2')).toBeInTheDocument();
    expect(within(run).getByText(/1 failed/)).toBeInTheDocument();
    expect(within(run).getByText('LLM timed out once')).toBeInTheDocument();
    await user.click(run);
    await waitFor(() => expect(GetAgentActions).toHaveBeenCalledWith('run-1', 50));
    expect(await screen.findByText('How do you handle exam stress?')).toBeInTheDocument();
    expect(screen.getByText('@BraveLeader12')).toBeInTheDocument();
    expect(screen.getByText('theme: Campus burnout')).toBeInTheDocument();
    expect(screen.getByText('critic: revised')).toBeInTheDocument();
    expect(screen.getByText('Editor: coherent 3; wandered')).toBeInTheDocument();
  });

  it('disables Run now while a run is in progress', async () => {
    vi.mocked(GetAgentRuns).mockResolvedValue([{ ...doneRun, status: 'running', finished_at: null }]);
    await openAgents();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Run now' })).toBeDisabled());
    expect(screen.getByRole('button', { name: 'Dry run' })).toBeEnabled();
  });
});
