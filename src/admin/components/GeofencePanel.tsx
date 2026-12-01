import { useState } from 'react';
import { Loader2, MapPin, Plus, Trash2 } from 'lucide-react';
import { SectionCard, Toggle, ToggleRow } from './SettingsUI';
import { CountryMultiSelect } from './CountryMultiSelect';
import { RegionChips } from './RegionChips';
import { GetMyGeo, type MyGeo } from '../../../api/geoApis';
import { countryName } from '../../constants/countries';
import {
  GEO_SOURCES,
  MAX_GEOFENCE_RULES,
  SECTIONS,
  geofenceRuleProblem,
  regionName,
  type GeoLevel,
  type GeofenceRule,
  type GeofenceSettings,
  type Section,
} from '../../constants/geo';

interface Props {
  value: GeofenceSettings;
  onChange: (next: GeofenceSettings) => void;
}

function newRuleId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {
    // Fall through to a random id below.
  }
  return `rule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function newRule(): GeofenceRule {
  return {
    id: newRuleId(),
    name: '',
    enabled: true,
    level: 'region',
    regions: [],
    countries: [],
    source: 'profile',
    sections: [],
  };
}

function placeText(country: string | null, region: string | null): string {
  if (!country && !region) return 'unknown';
  const parts = [country ? `${countryName(country)} (${country})` : null, region ? regionName(region) : null];
  return parts.filter(Boolean).join(', ');
}

// Admin geofencing: the IP switch and platform rules that open sections to some regions or countries.
export function GeofencePanel({ value, onChange }: Props) {
  const [me, setMe] = useState<MyGeo | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const setRule = (id: string, patch: Partial<GeofenceRule>) =>
    onChange({ ...value, rules: value.rules.map(r => (r.id === id ? { ...r, ...patch } : r)) });
  const removeRule = (id: string) => onChange({ ...value, rules: value.rules.filter(r => r.id !== id) });
  const addRule = () => onChange({ ...value, rules: [...value.rules, newRule()] });

  // A rule is region-level or country-level: switching clears the other list.
  const setLevel = (rule: GeofenceRule, level: GeoLevel) =>
    setRule(rule.id, { level, regions: level === 'region' ? rule.regions : [], countries: level === 'country' ? rule.countries : [] });

  const toggleSection = (rule: GeofenceRule, section: Section) =>
    setRule(rule.id, {
      sections: rule.sections.includes(section)
        ? rule.sections.filter(s => s !== section)
        : SECTIONS.map(s => s.id).filter(s => s === section || rule.sections.includes(s)),
    });

  const checkMe = async () => {
    setChecking(true);
    setCheckError(null);
    try {
      setMe(await GetMyGeo());
    } catch {
      setCheckError("Couldn't check your location.");
    } finally {
      setChecking(false);
    }
  };

  const closedForMe = me ? SECTIONS.filter(s => me.sections?.[s.id] === false) : [];

  return (
    <div className="space-y-4">
      <SectionCard title="IP location">
        <ToggleRow
          label="Use IP location"
          desc="Rules and forums set to IP or Either check where members connect from (from Cloudflare). Needs Cloudflare IP Geolocation turned on. VPNs and travel change a member's IP location. When off, only the profile country is used."
          checked={value.ip_enabled}
          onChange={() => onChange({ ...value, ip_enabled: !value.ip_enabled })}
        />
        <div className="py-4 text-sm text-gray-700 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={checkMe}
            disabled={checking}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
          >
            {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
            Test as me
          </button>
          {checkError && <span role="alert" className="text-red-600">{checkError}</span>}
          {me && (
            <span data-testid="geo-me">
              Profile: {placeText(me.profile.country, me.profile.region)} · IP: {placeText(me.ip.country, me.ip.region)}
              {' · '}
              {closedForMe.length ? `Closed for you: ${closedForMe.map(s => s.label).join(', ')}` : 'Every section is open for you'}
              {' '}(saved settings)
            </span>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Rules">
        <div className="py-4 space-y-4">
          <p className="text-xs text-gray-500">
            A rule opens the sections it covers only to members in its regions or countries. Several rules on the same
            section add up. Sections with no enabled rule stay open to everyone. Staff always see everything.
          </p>
          {value.rules.length === 0 && (
            <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4">No rules: every section is open everywhere.</p>
          )}
          {value.rules.map((rule, index) => {
            const problem = geofenceRuleProblem(rule);
            const ruleLabel = rule.name.trim() || `Rule ${index + 1}`;
            return (
              <div key={rule.id} className="border border-gray-200 rounded-2xl p-4 space-y-4" aria-label={ruleLabel} role="group">
                <div className="flex items-center gap-3">
                  <input
                    value={rule.name}
                    onChange={e => setRule(rule.id, { name: e.target.value })}
                    maxLength={60}
                    placeholder="Rule name, e.g. Africa launch"
                    aria-label={`Name of ${ruleLabel}`}
                    className="flex-1 px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-purple-300"
                  />
                  <Toggle
                    checked={rule.enabled}
                    onChange={() => setRule(rule.id, { enabled: !rule.enabled })}
                    label={`${ruleLabel} enabled`}
                  />
                  <button
                    type="button"
                    onClick={() => removeRule(rule.id)}
                    aria-label={`Remove ${ruleLabel}`}
                    className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <fieldset>
                  <legend className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Level</legend>
                  <div className="flex gap-2">
                    {(['region', 'country'] as const).map(level => (
                      <label key={level} className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                        <input
                          type="radio"
                          name={`level-${rule.id}`}
                          checked={rule.level === level}
                          onChange={() => setLevel(rule, level)}
                        />
                        {level === 'region' ? 'Region' : 'Country'}
                      </label>
                    ))}
                  </div>
                </fieldset>

                {rule.level === 'region' ? (
                  <RegionChips value={rule.regions} onChange={regions => setRule(rule.id, { regions })} />
                ) : (
                  <CountryMultiSelect value={rule.countries} onChange={countries => setRule(rule.id, { countries })} />
                )}

                <fieldset>
                  <legend className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Location</legend>
                  <div className="flex flex-wrap gap-4">
                    {GEO_SOURCES.map(s => {
                      const needsIp = s.id !== 'profile';
                      return (
                        <label key={s.id} className={`inline-flex items-center gap-2 text-sm ${needsIp && !value.ip_enabled ? 'text-gray-400' : 'text-gray-700'}`}>
                          <input
                            type="radio"
                            name={`source-${rule.id}`}
                            checked={rule.source === s.id}
                            disabled={needsIp && !value.ip_enabled}
                            onChange={() => setRule(rule.id, { source: s.id })}
                          />
                          {s.label}
                        </label>
                      );
                    })}
                  </div>
                  {!value.ip_enabled && (
                    <p className="text-xs text-gray-500 mt-1">Turn on "Use IP location" to check IP. Until then rules use the profile country.</p>
                  )}
                </fieldset>

                <fieldset>
                  <legend className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Applies to</legend>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {SECTIONS.map(s => (
                      <label key={s.id} className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rule.sections.includes(s.id)}
                          onChange={() => toggleSection(rule, s.id)}
                          className="rounded"
                        />
                        {s.label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                {problem && <p className="text-xs text-red-600" role="alert">{problem}</p>}
              </div>
            );
          })}
          <button
            type="button"
            onClick={addRule}
            disabled={value.rules.length >= MAX_GEOFENCE_RULES}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-purple-300 text-purple-700 text-sm font-medium hover:bg-purple-50 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Add rule
          </button>
          {value.rules.length >= MAX_GEOFENCE_RULES && (
            <p className="text-xs text-gray-500">Up to {MAX_GEOFENCE_RULES} rules.</p>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
