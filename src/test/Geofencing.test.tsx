// Geofencing: admin rules in Settings, the forum geofence, closed sections and the 403 handling.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsPage } from '../admin/pages/SettingsPage';
import { ForumsPage } from '../admin/pages/ForumsPage';
import { GetAdminSettings, UpdateAdminSettings, GetAdminForums, CreateForum } from '../../api/adminApis';
import { GetMyGeo } from '../../api/geoApis';
import { BottomNavigation } from '../components/NavComponent/BottomNavigation';
import SectionRoute from '../routes/SectionRoute';
import { useAuth } from '../hooks/useAuth';
import { showToast } from '../Helper/ShowToast';
import {
  GEO_RESTRICTED_EVENT,
  handleGeoRestricted,
  resetGeoRestrictedToast,
} from '../utils/geoRestricted';
import { geofenceRuleProblem, sectionOpen, type GeofenceRule } from '../constants/geo';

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
vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('../Helper/ShowToast', () => ({ showToast: vi.fn() }));

const asUser = (sections?: Record<string, boolean>) =>
  vi.mocked(useAuth).mockReturnValue({ user: { id: 'u1', sections } } as unknown as ReturnType<typeof useAuth>);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(UpdateAdminSettings).mockReset().mockResolvedValue({});
  vi.mocked(GetAdminSettings).mockResolvedValue({ storage_status: { bucketReady: false, bucketName: null } });
  vi.mocked(GetAdminForums).mockResolvedValue({ data: [], meta: { total: 0, totalPages: 1 } });
});

describe('sectionOpen and rule checks', () => {
  it('treats a missing map or key as open', () => {
    expect(sectionOpen(null, 'nooks')).toBe(true);
    expect(sectionOpen({}, 'nooks')).toBe(true);
    expect(sectionOpen({ sections: { nooks: false } }, 'nooks')).toBe(false);
    expect(sectionOpen({ sections: { nooks: false } }, 'events')).toBe(true);
  });

  it('wants one level, its list, and at least one section', () => {
    const rule: GeofenceRule = {
      id: 'r', name: 'Africa', enabled: true, level: 'region', regions: ['AF'], countries: [], source: 'ip', sections: ['nooks'],
    };
    expect(geofenceRuleProblem(rule)).toBeNull();
    expect(geofenceRuleProblem({ ...rule, regions: [] })).toMatch(/region/);
    expect(geofenceRuleProblem({ ...rule, countries: ['NG'] })).toMatch(/region/);
    expect(geofenceRuleProblem({ ...rule, level: 'country', regions: [], countries: ['NG'] })).toBeNull();
    expect(geofenceRuleProblem({ ...rule, sections: [] })).toMatch(/section/);
    expect(geofenceRuleProblem({ ...rule, name: ' ' })).toMatch(/name/);
  });
});

describe('closed sections in the app', () => {
  it('hides the tabs of closed sections and keeps Feeds and Forums', () => {
    asUser({ nooks: false, events: false, mentorship: true });
    render(<BottomNavigation activeTab="feeds" setActiveTab={() => {}} />);
    expect(screen.queryByText('Nooks')).toBeNull();
    expect(screen.queryByText('Events')).toBeNull();
    expect(screen.getByText('Mentors')).toBeInTheDocument();
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Forums')).toBeInTheDocument();
  });

  it('shows "not available in your region" instead of a closed section', () => {
    asUser({ nooks: false });
    render(
      <MemoryRouter initialEntries={['/nooks']}>
        <Routes>
          <Route path="/nooks" element={<SectionRoute section="nooks"><p>Nooks list</p></SectionRoute>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.queryByText('Nooks list')).toBeNull();
    expect(screen.getByText(/Nooks isn't available in your region yet/)).toBeInTheDocument();
  });

  it('renders an open section', () => {
    asUser({ nooks: true });
    render(
      <MemoryRouter>
        <SectionRoute section="nooks"><p>Nooks list</p></SectionRoute>
      </MemoryRouter>,
    );
    expect(screen.getByText('Nooks list')).toBeInTheDocument();
  });
});

describe('GEO_RESTRICTED responses', () => {
  const refused = { response: { status: 403, data: { code: 'GEO_RESTRICTED', message: 'Not available in your region' } } };

  beforeEach(() => resetGeoRestrictedToast());

  it('toasts once for a burst and asks the app to refresh the user', () => {
    const onRefresh = vi.fn();
    window.addEventListener(GEO_RESTRICTED_EVENT, onRefresh);
    expect(handleGeoRestricted(refused)).toBe(true);
    expect(handleGeoRestricted(refused)).toBe(true);
    window.removeEventListener(GEO_RESTRICTED_EVENT, onRefresh);
    expect(showToast).toHaveBeenCalledTimes(1);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('ignores other errors', () => {
    expect(handleGeoRestricted({ response: { status: 403, data: { code: 'ONBOARDING_REQUIRED' } } })).toBe(false);
    expect(handleGeoRestricted({ response: { status: 404, data: {} } })).toBe(false);
    expect(showToast).not.toHaveBeenCalled();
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

  it('saves a region rule and only the geofence section', async () => {
    const user = await openGeofencing();
    await user.click(screen.getByRole('switch', { name: 'Use IP location' }));
    await user.click(screen.getByRole('button', { name: /Add rule/ }));
    const rule = screen.getByRole('group', { name: 'Rule 1' });
    await user.type(within(rule).getByLabelText('Name of Rule 1'), 'Africa launch');
    await user.click(within(rule).getByRole('button', { name: 'Africa' }));
    await user.click(within(rule).getByLabelText('IP location'));
    await user.click(within(rule).getByLabelText('Nooks'));
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));

    await waitFor(() => expect(UpdateAdminSettings).toHaveBeenCalledTimes(1));
    expect(UpdateAdminSettings).toHaveBeenCalledWith('geofence', {
      ip_enabled: true,
      rules: [expect.objectContaining({
        name: 'Africa launch', enabled: true, level: 'region', regions: ['AF'], countries: [], source: 'ip', sections: ['nooks'],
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

  it('tests the rules as the admin', async () => {
    vi.mocked(GetMyGeo).mockResolvedValue({
      profile: { country: 'NG', region: 'AF' },
      ip: { country: 'GB', region: 'EU' },
      ip_enabled: true,
      sections: { nooks: false },
    });
    const user = await openGeofencing();
    await user.click(screen.getByRole('button', { name: /Test as me/ }));
    const line = await screen.findByTestId('geo-me');
    expect(line).toHaveTextContent('(NG)');
    expect(line).toHaveTextContent('Africa');
    expect(line).toHaveTextContent('(GB)');
    expect(line).toHaveTextContent('Closed for you: Nooks');
  });
});

describe('admin forum geofence', () => {
  it('sends regions with an IP source and no countries', async () => {
    render(<ForumsPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Create Forum/ }));
    await user.type(screen.getByPlaceholderText('e.g. General Discussion'), 'Pan-African founders');
    await user.selectOptions(screen.getByLabelText('Geofence'), 'region');
    await user.click(screen.getByRole('button', { name: 'Africa' }));
    await user.selectOptions(screen.getByLabelText('Location source'), 'ip');
    await user.click(screen.getAllByRole('button', { name: /Create Forum/ })[0]);
    await waitFor(() => expect(CreateForum).toHaveBeenCalled());
    expect(vi.mocked(CreateForum).mock.calls[0][0]).toMatchObject({
      name: 'Pan-African founders',
      scope: 'global',
      allowed_regions: ['AF'],
      allowed_countries: [],
      geo_source: 'ip',
    });
  });

  it('refuses a Regions geofence with no region picked', async () => {
    render(<ForumsPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Create Forum/ }));
    await user.type(screen.getByPlaceholderText('e.g. General Discussion'), 'Somewhere');
    await user.selectOptions(screen.getByLabelText('Geofence'), 'region');
    await user.click(screen.getAllByRole('button', { name: /Create Forum/ })[0]);
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/region/), 'error');
    expect(CreateForum).not.toHaveBeenCalled();
  });
});
