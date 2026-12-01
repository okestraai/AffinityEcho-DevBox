// Geofencing limits whose content members see; every feature stays available everywhere.
// Covers the admin rules in Settings, "Test as me", the nav (never hidden) and the forum
// country visibility setting (separate from geofencing).
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsPage } from '../admin/pages/SettingsPage';
import { ForumsPage } from '../admin/pages/ForumsPage';
import { GetAdminSettings, UpdateAdminSettings, GetAdminForums, CreateForum } from '../../api/adminApis';
import { GetMyGeo } from '../../api/geoApis';
import { BottomNavigation } from '../components/NavComponent/BottomNavigation';
import { fenceText } from '../admin/components/GeofencePanel';
import { showToast } from '../Helper/ShowToast';
import { geofenceRuleProblem, type GeofenceRule } from '../constants/geo';

vi.mock('../../api/adminApis', () => ({
  GetAdminSettings: vi.fn(),
  UpdateAdminSettings: vi.fn().mockResolvedValue({}),
  GetAdminForums: vi.fn(),
  CreateForum: vi.fn().mockResolvedValue({}),
  UpdateForum: vi.fn().mockResolvedValue({}),
  DeleteForum: vi.fn(),
  ExportForums: vi.fn(),
  ReorderForums: vi.fn(),
  GetForumLabels: vi.fn().mockResolvedValue([]),
  PromoteForumLabel: vi.fn(),
}));
vi.mock('../../api/geoApis', () => ({ GetMyGeo: vi.fn() }));
vi.mock('../Helper/ShowToast', () => ({ showToast: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(UpdateAdminSettings).mockReset().mockResolvedValue({});
  vi.mocked(GetAdminSettings).mockResolvedValue({ storage_status: { bucketReady: false, bucketName: null } });
  vi.mocked(GetAdminForums).mockResolvedValue({ data: [], meta: { total: 0, totalPages: 1 } });
});

describe('rule checks', () => {
  it('wants one level, its list, and at least one section', () => {
    const rule: GeofenceRule = {
      id: 'r', name: 'Africa', enabled: true, level: 'region', regions: ['AF'], countries: [], source: 'ip', sections: ['nooks'],
    };
    expect(geofenceRuleProblem(rule)).toBeNull();
    expect(geofenceRuleProblem({ ...rule, regions: [] })).toMatch(/region/);
    expect(geofenceRuleProblem({ ...rule, countries: ['NG'] })).toMatch(/region/);
    expect(geofenceRuleProblem({ ...rule, level: 'country', regions: [], countries: ['NG'] })).toBeNull();
    expect(geofenceRuleProblem({ ...rule, level: 'country', regions: [], countries: [] })).toMatch(/country/);
    expect(geofenceRuleProblem({ ...rule, sections: [] })).toMatch(/section/);
    expect(geofenceRuleProblem({ ...rule, name: ' ' })).toMatch(/name/);
  });
});

describe('every feature stays available', () => {
  it('always shows every tab', () => {
    render(<BottomNavigation activeTab="feeds" setActiveTab={() => {}} />);
    for (const label of ['Home', 'Forums', 'Nooks', 'Events', 'Mentors', 'Profile']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});

describe('what a member sees per section', () => {
  it('describes not fenced, inside a bubble, and outside the fenced places', () => {
    expect(fenceText(undefined)).toBe('Not fenced');
    expect(fenceText({ fenced: false, inside: [] })).toBe('Not fenced');
    expect(fenceText({ fenced: true, inside: ['AF'] })).toBe('Your bubble: Africa');
    expect(fenceText({ fenced: true, inside: ['NG'] })).toMatch(/^Your bubble: /);
    expect(fenceText({ fenced: true, inside: [] })).toBe('Outside fenced places — sees everything except their content');
  });
});

describe('admin Geofencing settings', () => {
  const openGeofencing = async () => {
    render(<SettingsPage />);
    const user = userEvent.setup();
    await waitFor(() => expect(GetAdminSettings).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: /Geofencing/ }));
    return user;
  };

  it('explains that content is geofenced, not features', async () => {
    await openGeofencing();
    expect(screen.getByText(/Geofencing limits whose content members see/)).toBeInTheDocument();
    expect(screen.getByText(/Every feature stays available everywhere/)).toBeInTheDocument();
  });

  it('saves a region rule and only the geofence section', async () => {
    const user = await openGeofencing();
    await user.click(screen.getByRole('switch', { name: 'Use IP location' }));
    await user.click(screen.getByRole('button', { name: /Add rule/ }));
    const rule = screen.getByRole('group', { name: 'Rule 1' });
    for (const label of ['Forum topics', 'Nooks', 'Public posts', 'Events', 'Referrals', 'Mentors']) {
      expect(within(rule).getByLabelText(label)).toBeInTheDocument();
    }
    await user.type(within(rule).getByLabelText('Name of Rule 1'), 'Africa');
    await user.click(within(rule).getByRole('button', { name: 'Africa' }));
    await user.click(within(rule).getByLabelText('IP location'));
    await user.click(within(rule).getByLabelText('Nooks'));
    await user.click(within(rule).getByLabelText('Forum topics'));
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));

    await waitFor(() => expect(UpdateAdminSettings).toHaveBeenCalledTimes(1));
    expect(UpdateAdminSettings).toHaveBeenCalledWith('geofence', {
      ip_enabled: true,
      rules: [expect.objectContaining({
        name: 'Africa', enabled: true, level: 'region', regions: ['AF'], countries: [], source: 'ip',
        sections: ['global_forums', 'nooks'],
      })],
    });
  });

  it("doesn't save a rule with no region and says why", async () => {
    const user = await openGeofencing();
    await user.click(screen.getByRole('button', { name: /Add rule/ }));
    const rule = screen.getByRole('group', { name: 'Rule 1' });
    await user.type(within(rule).getByLabelText('Name of Rule 1'), 'Empty');
    await user.click(within(rule).getByLabelText('Events'));
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));
    expect(await screen.findByText(/Geofencing — Empty: Pick at least one region/)).toBeInTheDocument();
    expect(UpdateAdminSettings).not.toHaveBeenCalled();
  });

  it('switching to country level clears the regions, and IP choices wait for the IP switch', async () => {
    const user = await openGeofencing();
    await user.click(screen.getByRole('button', { name: /Add rule/ }));
    const rule = screen.getByRole('group', { name: 'Rule 1' });
    expect(within(rule).getByLabelText('IP location')).toBeDisabled();
    await user.click(within(rule).getByRole('button', { name: 'Europe' }));
    await user.click(within(rule).getByLabelText('Country'));
    expect(within(rule).queryByRole('button', { name: 'Europe' })).toBeNull();
    expect(within(rule).getByLabelText('Countries')).toBeInTheDocument();
    await user.click(within(rule).getByLabelText('Region'));
    expect(within(rule).getByRole('button', { name: 'Europe' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('tests the rules as the admin: places and the bubble per section', async () => {
    vi.mocked(GetMyGeo).mockResolvedValue({
      profile: { country: 'NG', region: 'AF' },
      ip: { country: 'GB', region: 'EU' },
      ip_enabled: true,
      sections: {
        nooks: { fenced: true, inside: ['AF'] },
        feed_posts: { fenced: true, inside: [] },
        events: { fenced: false, inside: [] },
      },
    });
    const user = await openGeofencing();
    await user.click(screen.getByRole('button', { name: /Test as me/ }));
    const panel = await screen.findByTestId('geo-me');
    expect(panel).toHaveTextContent('(NG)');
    expect(panel).toHaveTextContent('(GB)');
    expect(panel).toHaveTextContent('Nooks: Your bubble: Africa');
    expect(panel).toHaveTextContent('Public posts: Outside fenced places — sees everything except their content');
    expect(panel).toHaveTextContent('Events: Not fenced');
  });
});

describe('admin forum country visibility (separate from geofencing)', () => {
  it('sends only the selected countries', async () => {
    render(<ForumsPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Create Forum/ }));
    await user.type(screen.getByPlaceholderText('e.g. General Discussion'), 'Lagos founders');
    expect(screen.queryByLabelText('Location source')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Africa' })).toBeNull();
    await user.selectOptions(screen.getByLabelText('Visible in'), 'selected');
    await user.type(screen.getByLabelText('Show in countries'), 'Nigeria');
    await user.click(screen.getByRole('button', { name: /Nigeria/ }));
    await user.click(screen.getAllByRole('button', { name: /Create Forum/ })[0]);
    await waitFor(() => expect(CreateForum).toHaveBeenCalled());
    const payload = vi.mocked(CreateForum).mock.calls[0][0] as Record<string, unknown>;
    expect(payload).toMatchObject({ name: 'Lagos founders', scope: 'global', allowed_countries: ['NG'] });
    expect(payload).not.toHaveProperty('allowed_regions');
    expect(payload).not.toHaveProperty('geo_source');
  });

  it('refuses "Selected countries" with none picked', async () => {
    render(<ForumsPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Create Forum/ }));
    await user.type(screen.getByPlaceholderText('e.g. General Discussion'), 'Somewhere');
    await user.selectOptions(screen.getByLabelText('Visible in'), 'selected');
    await user.click(screen.getAllByRole('button', { name: /Create Forum/ })[0]);
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/country/), 'error');
    expect(CreateForum).not.toHaveBeenCalled();
  });
});
