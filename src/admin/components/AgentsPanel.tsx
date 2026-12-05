import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, Loader2, Play, FlaskConical, RefreshCw } from 'lucide-react';
import { SectionCard, ToggleRow } from './SettingsUI';
import {
  GetAgentActions,
  GetAgentRuns,
  GetCriticAudit,
  GetNewsThemes,
  StartCriticAudit,
  RefreshNewsThemes,
  RunAgents,
  type NewsInfluence,
  type NewsTheme,
  type AgentAction,
  type AgentName,
  type AgentQuotas,
  type AgentRun,
  type CriticAuditResult,
} from '../../../api/adminApis';

// The editable part of the `agents` setting. tester_user_ids is set on the server and never sent back.
export interface AgentSettings {
  enabled: boolean;
  agents: Record<AgentName, boolean>;
  quotas: AgentQuotas;
  max_per_persona: number;
  min_space_members: number;
  min_students: number;
  skip_spaces: string[];
  llm: 'vllm' | 'together';
  news: NewsSettings;
  critic: CriticSettings;
}

// The quality critic reads everything agents write before it goes live.
export interface CriticSettings {
  enabled: boolean;
  min_coherent: number;
}

export const NEWS_CATEGORIES = [
  'politics', 'business', 'work', 'immigration', 'discrimination', 'identity', 'law', 'tech', 'students', 'general',
] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export interface NewsSettings {
  enabled: boolean;
  // News influence: share of new topics, Nooks and posts written around today's themes (0 to 1).
  share: number;
  categories: NewsCategory[];
}

export const AGENT_DEFAULTS: AgentSettings = {
  enabled: false,
  agents: { forum: true, nook: true, feed: true, conversation: true, engagement: true, onboarding: true },
  quotas: { topics: 30, nooks: 10, posts: 40, comments: 150, engagements: 500, accounts: 12 },
  max_per_persona: 12,
  min_space_members: 8,
  min_students: 100,
  skip_spaces: ['Memorial University of Newfoundland', 'Staples Canada'],
  llm: 'vllm',
  news: { enabled: true, share: 0.5, categories: [...NEWS_CATEGORIES] },
  critic: { enabled: true, min_coherent: 4 },
};

// Keeps only the editable keys, so tester_user_ids (or anything else) never goes back to the server.
export function editableAgents(raw: unknown): AgentSettings {
  const r = (raw ?? {}) as Partial<AgentSettings>;
  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : AGENT_DEFAULTS.enabled,
    agents: { ...AGENT_DEFAULTS.agents, ...(r.agents ?? {}) },
    quotas: { ...AGENT_DEFAULTS.quotas, ...(r.quotas ?? {}) },
    max_per_persona: typeof r.max_per_persona === 'number' ? r.max_per_persona : AGENT_DEFAULTS.max_per_persona,
    min_space_members: typeof r.min_space_members === 'number' ? r.min_space_members : AGENT_DEFAULTS.min_space_members,
    min_students: typeof r.min_students === 'number' ? r.min_students : AGENT_DEFAULTS.min_students,
    skip_spaces: Array.isArray(r.skip_spaces) ? r.skip_spaces.filter((s): s is string => typeof s === 'string') : AGENT_DEFAULTS.skip_spaces,
    llm: r.llm === 'together' ? 'together' : 'vllm',
    news: editableNews(r.news),
    critic: editableCritic(r.critic),
  };
}

function editableCritic(raw: unknown): CriticSettings {
  const c = (raw ?? {}) as Partial<CriticSettings>;
  const d = AGENT_DEFAULTS.critic;
  return {
    enabled: typeof c.enabled === 'boolean' ? c.enabled : d.enabled,
    min_coherent: c.min_coherent === 3 || c.min_coherent === 4 || c.min_coherent === 5 ? c.min_coherent : d.min_coherent,
  };
}

function editableNews(raw: unknown): NewsSettings {
  const n = (raw ?? {}) as Partial<NewsSettings>;
  const d = AGENT_DEFAULTS.news;
  return {
    enabled: typeof n.enabled === 'boolean' ? n.enabled : d.enabled,
    share: typeof n.share === 'number' && n.share >= 0 && n.share <= 1 ? n.share : d.share,
    categories: Array.isArray(n.categories)
      ? n.categories.filter((c): c is NewsCategory => (NEWS_CATEGORIES as readonly string[]).includes(c))
      : [...d.categories],
  };
}

const AGENTS: { id: AgentName; label: string; desc: string }[] = [
  { id: 'forum', label: 'Forum agent', desc: 'Starts topics in Global, Students and company forums' },
  { id: 'nook', label: 'Nook agent', desc: 'Opens Nooks that close within 24 hours' },
  { id: 'feed', label: 'Feed agent', desc: 'Writes feed posts' },
  { id: 'conversation', label: 'Conversation agent', desc: 'Comments on topics, Nooks and posts' },
  { id: 'engagement', label: 'Engagement agent', desc: 'Reactions, likes, bookmarks and follows' },
  { id: 'onboarding', label: 'Onboarding agent', desc: "Adds test accounts to company spaces short of members, and has members join their space's forums" },
];

const QUOTAS: { key: keyof AgentQuotas; label: string; max: number }[] = [
  { key: 'topics', label: 'Topics per day', max: 500 },
  { key: 'nooks', label: 'Nooks per day', max: 200 },
  { key: 'posts', label: 'Feed posts per day', max: 500 },
  { key: 'comments', label: 'Comments per day', max: 2000 },
  { key: 'engagements', label: 'Engagements per day', max: 5000 },
  { key: 'accounts', label: 'New accounts per day', max: 50 },
];

function QuotaField({ label, value, min, max, onChange }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void;
}) {
  return (
    <label className="block bg-gray-50 rounded-2xl p-4 border border-gray-100">
      <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={e => {
          const v = Math.round(Number(e.target.value));
          onChange(Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min);
        }}
        className="w-28 py-1.5 px-2 text-sm font-semibold border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 text-gray-800"
      />
      <span className="block text-xs text-gray-400 mt-1.5">{min}–{max}</span>
    </label>
  );
}

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : '–');

// What the agents actually wrote, against the setting.
function InfluenceLine({ target, influence }: { target: number; influence: NewsInfluence }) {
  const { today, last7 } = influence;
  return (
    <p className="text-sm text-gray-700 mt-2" data-testid="news-influence">
      Target {Math.round(target * 100)}% · today {pct(today.themed, today.total)} ({today.themed} of {today.total}) · 7 days{' '}
      {pct(last7.themed, last7.total)} ({last7.themed} of {last7.total})
    </p>
  );
}

// The News agent: its settings and today's themes, with a button to read the news again.
function NewsSection({ value, onChange }: { value: NewsSettings; onChange: (v: NewsSettings) => void }) {
  const [data, setData] = useState<{ running: boolean; themeDate: string | null; influence?: NewsInfluence; themes: NewsTheme[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await GetNewsThemes());
    } catch {
      // Keep what's shown; the next poll tries again.
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // While the News agent reads, check every 5 seconds.
  useEffect(() => {
    if (!data?.running) return;
    const timer = setInterval(load, 5_000);
    return () => clearInterval(timer);
  }, [data?.running, load]);

  const refresh = async () => {
    setError(null);
    try {
      const { started } = await RefreshNewsThemes();
      if (!started) setError('The News agent is already reading the news.');
      setData(d => ({ running: true, themeDate: d?.themeDate ?? null, influence: d?.influence, themes: d?.themes ?? [] }));
    } catch (err) {
      const m = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      setError((Array.isArray(m) ? m[0] : m) || "Couldn't start the News agent.");
    }
  };

  const toggleCategory = (c: NewsCategory) =>
    onChange({
      ...value,
      categories: value.categories.includes(c) ? value.categories.filter(x => x !== c) : [...value.categories, c],
    });

  return (
    <SectionCard title="News agent">
      <p className="text-sm text-gray-600 pb-2">
        Each morning (10:30 UTC) the News agent reads about 50 public news sources across the political spectrum and
        picks out today&apos;s themes. A set share of new topics, Nooks and posts is written around one of them, as
        something from the writer&apos;s own week, never as news commentary. Replies and reactions follow their threads.
      </p>
      <ToggleRow
        label="News influence on"
        desc="Off keeps every new topic, Nook and post on the usual subject rotation."
        checked={value.enabled}
        onChange={() => onChange({ ...value, enabled: !value.enabled })}
      />
      <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 mt-3">
        <label className="block">
          <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">News influence</span>
          <span className="flex items-center gap-3">
            <input
              type="range"
              aria-label="News influence slider"
              min={0}
              max={100}
              step={5}
              value={Math.round(value.share * 100)}
              onChange={e => onChange({ ...value, share: Number(e.target.value) / 100 })}
              className="flex-1 accent-purple-600"
            />
            <input
              type="number"
              aria-label="News influence (%)"
              min={0}
              max={100}
              value={Math.round(value.share * 100)}
              onChange={e => {
                const v = Math.round(Number(e.target.value));
                onChange({ ...value, share: (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0) / 100 });
              }}
              className="w-20 py-1.5 px-2 text-sm font-semibold border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 text-gray-800"
            />
            <span className="text-sm text-gray-600">%</span>
          </span>
        </label>
        <p className="text-xs text-gray-500 mt-2">
          Share of new topics, Nooks and posts written around today&apos;s themes. Each theme is used at most 3 times a day.
        </p>
        {data?.influence && <InfluenceLine target={value.share} influence={data.influence} />}
      </div>
      <fieldset className="pt-3">
        <legend className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Theme categories agents may use</legend>
        <div className="flex flex-wrap gap-2">
          {NEWS_CATEGORIES.map(c => (
            <label key={c} className="inline-flex items-center gap-1.5 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1">
              <input type="checkbox" checked={value.categories.includes(c)} onChange={() => toggleCategory(c)} />
              {c}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center justify-between pt-5 pb-2">
        <h4 className="text-sm font-semibold text-gray-800">
          {data?.themeDate ? `Themes for ${data.themeDate}` : 'Themes'}
        </h4>
        <button
          type="button"
          onClick={refresh}
          disabled={!!data?.running}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {data?.running ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {data?.running ? 'Reading the news…' : 'Refresh themes'}
        </button>
      </div>
      {error && <p className="text-sm text-red-600 pb-2" role="alert">{error}</p>}
      {data?.themes.length ? (
        <ol className="space-y-2">
          {data.themes.map(t => (
            <li key={t.id ?? t.rank} className="border border-gray-100 rounded-xl p-3 bg-white">
              <button type="button" className="w-full text-left" onClick={() => setOpen(open === t.id ? null : t.id)}>
                <span className="text-sm font-semibold text-gray-900">{t.rank}. {t.title}</span>
                <span className="ml-2 text-xs text-purple-700 bg-purple-50 rounded px-1.5 py-0.5">{t.category}</span>
                <span className="ml-2 text-xs text-gray-500">{t.sourceCount} {t.sourceCount === 1 ? 'source' : 'sources'}</span>
                <span className="ml-2 text-xs text-gray-500">· used {t.usedToday ?? 0} of 3 today</span>
                <span className="block text-sm text-gray-600 mt-1">{t.angle}</span>
              </button>
              {open === t.id && (
                <div className="mt-2 text-xs text-gray-500 space-y-1">
                  {t.summary && <p>{t.summary}</p>}
                  <ul className="list-disc pl-4">
                    {t.headlines.slice(0, 8).map((h, i) => <li key={i}>{h.source}: {h.title}</li>)}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-gray-500">{data?.running ? 'Reading the news…' : 'No themes yet. Refresh to read today’s news.'}</p>
      )}
    </SectionCard>
  );
}

const OUTCOME_LABEL: Record<string, string> = {
  removed: 'Removed',
  would_remove: 'Would remove',
  kept_member_replies: 'Kept: real members replied',
  error: 'Could not check',
};

function CriticSection({ value, onChange }: { value: CriticSettings; onChange: (v: CriticSettings) => void }) {
  const [audit, setAudit] = useState<{ running: boolean; last: CriticAuditResult | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setAudit(await GetCriticAudit());
    } catch {
      // Keep what's shown; the next poll tries again.
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!audit?.running) return;
    const timer = setInterval(load, 5_000);
    return () => clearInterval(timer);
  }, [audit?.running, load]);

  const start = async (apply: boolean) => {
    if (apply && !window.confirm('Remove agent content the critic fails from the last 14 days? Threads real members replied to are kept.')) return;
    setError(null);
    try {
      const { started } = await StartCriticAudit(apply);
      if (!started) setError('A check is already running.');
      setAudit(a => ({ running: true, last: a?.last ?? null }));
    } catch (err) {
      const m = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      setError((Array.isArray(m) ? m[0] : m) || "Couldn't start the check.");
    }
  };

  const last = audit?.last;
  return (
    <SectionCard title="Quality critic">
      <p className="text-sm text-gray-600 pb-2">
        An editor reads every topic, Nook, post and reply before it goes live. Drafts that don&apos;t make one clear
        point, don&apos;t fit where they&apos;re posted, or don&apos;t read like a person get one rewrite; if the rewrite
        fails too, they&apos;re not posted. If the editor can&apos;t be reached, nothing is posted. Every day at 11:00 UTC
        it also re-checks the last two days and removes what fails.
      </p>
      <ToggleRow
        label="Critic on"
        desc="Off posts drafts without an editor's read."
        checked={value.enabled}
        onChange={() => onChange({ ...value, enabled: !value.enabled })}
      />
      <label className="flex items-center gap-3 pt-3 text-sm text-gray-700">
        <span>How strict on making sense</span>
        <select
          aria-label="Critic strictness"
          value={value.min_coherent}
          onChange={e => onChange({ ...value, min_coherent: Number(e.target.value) })}
          className="py-1.5 px-2 text-sm border border-gray-200 rounded-lg bg-white"
        >
          <option value={3}>Lenient</option>
          <option value={4}>Standard</option>
          <option value={5}>Strict</option>
        </select>
      </label>

      <div className="flex flex-wrap items-center gap-2 pt-5 pb-2">
        <h4 className="text-sm font-semibold text-gray-800 mr-auto">Live content (last 14 days)</h4>
        <button
          type="button"
          onClick={() => start(false)}
          disabled={!!audit?.running}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {audit?.running ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />}
          {audit?.running ? 'Checking…' : 'Check recent content'}
        </button>
        <button
          type="button"
          onClick={() => start(true)}
          disabled={!!audit?.running}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-xl border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Remove failures
        </button>
      </div>
      {error && <p className="text-sm text-red-600 pb-2" role="alert">{error}</p>}
      {last && (
        <div className="text-sm text-gray-700 space-y-2">
          <p data-testid="critic-audit-summary">
            {last.finishedAt ? (last.apply ? 'Last clean-up' : 'Last check') : 'Checking now'}: {last.checked} checked · {last.passed} passed ·{' '}
            {last.apply ? `${last.removed} removed` : `${last.wouldRemove} would be removed`} · {last.keptForMembers} kept (real members replied)
            {last.errors > 0 && ` · ${last.errors} could not be checked`}
          </p>
          {last.items.length > 0 && (
            <ul className="space-y-1.5 max-h-80 overflow-y-auto">
              {last.items.map(i => (
                <li key={i.id} className="text-xs bg-gray-50 rounded-lg px-3 py-2">
                  <span className="font-medium">{OUTCOME_LABEL[i.outcome] ?? i.outcome}</span> · {i.kind}
                  <span className="block mt-1 text-gray-600 line-clamp-2">{i.preview}</span>
                  {i.notes && <span className="block mt-1 text-gray-500">Editor: {i.notes}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </SectionCard>
  );
}

const CRITIC_STYLE: Record<string, string> = {
  passed: 'bg-green-50 text-green-700 border-green-200',
  revised: 'bg-blue-50 text-blue-700 border-blue-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  unavailable: 'bg-gray-100 text-gray-600 border-gray-200',
};

const STATUS_STYLE: Record<string, string> = {
  running: 'bg-blue-50 text-blue-700 border-blue-200',
  done: 'bg-green-50 text-green-700 border-green-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  stopped: 'bg-gray-100 text-gray-600 border-gray-200',
  dry_run: 'bg-amber-50 text-amber-700 border-amber-200',
  skipped: 'bg-gray-100 text-gray-600 border-gray-200',
};

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

function RunRow({ run }: { run: AgentRun }) {
  const [open, setOpen] = useState(false);
  const [actions, setActions] = useState<AgentAction[] | null>(null);
  const [loading, setLoading] = useState(false);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && actions === null) {
      setLoading(true);
      try {
        setActions(await GetAgentActions(run.id, 50));
      } catch {
        setActions([]);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <li className="border border-gray-100 rounded-xl">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-gray-50 rounded-xl"
      >
        {open ? <ChevronDown className="w-4 h-4 mt-0.5 text-gray-400" /> : <ChevronRight className="w-4 h-4 mt-0.5 text-gray-400" />}
        <span className="flex-1 min-w-0">
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium text-gray-800">{formatTime(run.started_at)}</span>
            <span className="text-xs text-gray-500">{run.trigger === 'manual' ? 'Manual' : 'Scheduled'}</span>
            {run.dry_run && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full border bg-amber-50 text-amber-700 border-amber-200">Dry run</span>
            )}
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_STYLE[run.status] ?? STATUS_STYLE.stopped}`}>
              {run.status}
            </span>
          </span>
          <span className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
            {AGENTS.map(a => {
              const c = run.counts?.[a.id];
              if (!c) return null;
              return (
                <span key={a.id}>
                  {a.label.replace(' agent', '')}: {c.done}/{c.planned}
                  {c.failed > 0 && <span className="text-red-600"> · {c.failed} failed</span>}
                </span>
              );
            })}
          </span>
          {run.errors?.length > 0 && (
            <span className="mt-1 block text-xs text-red-600">{run.errors.slice(0, 3).join(' · ')}</span>
          )}
        </span>
      </button>
      {open && (
        <div className="px-4 pb-3">
          {loading ? (
            <p className="text-xs text-gray-500 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading actions…</p>
          ) : actions && actions.length ? (
            <ul className="space-y-1.5">
              {actions.map(a => (
                <li key={a.id} className="text-xs text-gray-700 bg-gray-50 rounded-lg px-3 py-2">
                  <span className="font-medium">{a.agent}</span> · {a.action}
                  {a.persona_username && <> · <span className="text-gray-500">@{a.persona_username}</span></>}
                  {' '}
                  <span className={`ml-1 px-1.5 py-0.5 rounded border ${STATUS_STYLE[a.status] ?? STATUS_STYLE.skipped}`}>{a.status}</span>
                  {a.preview && <span className="block mt-1 text-gray-600 line-clamp-2">{a.preview}</span>}
                  {a.news_theme && (
                    <span className="inline-block mt-1 text-[11px] text-purple-700 bg-purple-50 border border-purple-100 rounded px-1.5 py-0.5">
                      theme: {a.news_theme}
                    </span>
                  )}
                  {a.critic_verdict && (
                    <span
                      className={`inline-block mt-1 ml-1 text-[11px] border rounded px-1.5 py-0.5 ${CRITIC_STYLE[a.critic_verdict] ?? CRITIC_STYLE.unavailable}`}
                      title={a.critic_notes ?? undefined}
                    >
                      critic: {a.critic_verdict}
                    </span>
                  )}
                  {a.critic_notes && a.status !== 'skipped' && <span className="block mt-1 text-gray-500">Editor: {a.critic_notes}</span>}
                  {a.error && <span className="block mt-1 text-red-600">{a.error}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gray-500">No actions recorded for this run.</p>
          )}
        </div>
      )}
    </li>
  );
}

interface Props {
  value: AgentSettings;
  onChange: (next: AgentSettings) => void;
  testerCount: number;
}

export function AgentsPanel({ value, onChange, testerCount }: Props) {
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [starting, setStarting] = useState<'dry' | 'live' | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const loadRuns = useCallback(async () => {
    try {
      setRuns(await GetAgentRuns(5));
    } catch {
      // Keep the last list; the next poll or action tries again.
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  const running = runs.some(r => r.status === 'running');

  // While a run is going, check on it every 10 seconds.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(loadRuns, 10_000);
    return () => clearInterval(timer);
  }, [running, loadRuns]);

  const start = async (dryRun: boolean) => {
    if (!dryRun && !window.confirm('Agents will post as seeded accounts now. Continue?')) return;
    setStarting(dryRun ? 'dry' : 'live');
    setRunError(null);
    try {
      await RunAgents(dryRun ? { dryRun: true } : {});
      await loadRuns();
    } catch (err) {
      const m = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      setRunError((Array.isArray(m) ? m[0] : m) || "Couldn't start the agents.");
    } finally {
      setStarting(null);
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard title="Activity agents">
        <p className="text-sm text-gray-600 pb-2">
          Beta activity agents post, comment and react through the seeded test accounts to exercise every feature.
          Content is stored like any member's. Keep this off once real members join.
        </p>
        <ToggleRow
          label="Agents on"
          desc="Runs the daily schedule (planning at 00:05 UTC, top-ups every few hours)."
          checked={value.enabled}
          onChange={() => onChange({ ...value, enabled: !value.enabled })}
        />
        {value.enabled && (
          <p className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            Agents will create topics, Nooks, posts, comments and reactions every day until you switch this off.
          </p>
        )}
      </SectionCard>

      <SectionCard title="Agents">
        {AGENTS.map(a => (
          <ToggleRow
            key={a.id}
            label={a.label}
            desc={a.desc}
            checked={value.agents[a.id]}
            onChange={() => onChange({ ...value, agents: { ...value.agents, [a.id]: !value.agents[a.id] } })}
          />
        ))}
      </SectionCard>

      <SectionCard title="Daily limits">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {QUOTAS.map(q => (
            <QuotaField
              key={q.key}
              label={q.label}
              value={value.quotas[q.key]}
              min={0}
              max={q.max}
              onChange={v => onChange({ ...value, quotas: { ...value.quotas, [q.key]: v } })}
            />
          ))}
          <QuotaField
            label="Max actions per account per day"
            value={value.max_per_persona}
            min={1}
            max={100}
            onChange={v => onChange({ ...value, max_per_persona: v })}
          />
          <QuotaField
            label="Members per company space"
            value={value.min_space_members}
            min={0}
            max={50}
            onChange={v => onChange({ ...value, min_space_members: v })}
          />
          <QuotaField
            label="Student members (US universities)"
            value={value.min_students}
            min={0}
            max={1000}
            onChange={v => onChange({ ...value, min_students: v })}
          />
        </div>
      </SectionCard>

      <NewsSection value={value.news} onChange={news => onChange({ ...value, news })} />

      <CriticSection value={value.critic} onChange={critic => onChange({ ...value, critic })} />

      <SectionCard title="Spaces agents leave alone">
        <label className="block text-sm text-gray-700">
          <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">One company space per line</span>
          <textarea
            aria-label="Spaces agents leave alone"
            rows={3}
            value={value.skip_spaces.join('\n')}
            onChange={e => onChange({ ...value, skip_spaces: e.target.value.split('\n').map(s => s.trimStart()) })}
            onBlur={() => onChange({ ...value, skip_spaces: [...new Set(value.skip_spaces.map(s => s.trim()).filter(Boolean))] })}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-purple-300"
          />
        </label>
        <p className="text-xs text-gray-500 mt-1">
          The beta is US-based: agents create no accounts, join no forums and start no topics in these spaces. The spaces themselves stay open to real members.
        </p>
      </SectionCard>

      <SectionCard title="Language model">
        <label className="block text-sm text-gray-700">
          <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Writes the content</span>
          <select
            value={value.llm}
            onChange={e => onChange({ ...value, llm: e.target.value === 'together' ? 'together' : 'vllm' })}
            className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-purple-300"
          >
            <option value="vllm">Self-hosted (vLLM)</option>
            <option value="together">Together</option>
          </select>
        </label>
        <p className="text-sm text-gray-600 mt-4">
          Tester accounts agents may engage: <span className="font-semibold">{testerCount}</span>
        </p>
        <p className="text-xs text-gray-500 mt-1">
          Agents only comment on or react to content from seeded accounts and these testers. Anyone who joins later is never engaged.
        </p>
      </SectionCard>

      <SectionCard title="Runs">
        <div className="flex flex-wrap gap-2 pb-3">
          <button
            type="button"
            onClick={() => start(true)}
            disabled={starting !== null}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {starting === 'dry' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />}
            Dry run
          </button>
          <button
            type="button"
            onClick={() => start(false)}
            disabled={starting !== null || running}
            title={running ? 'A run is in progress' : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {starting === 'live' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Run now
          </button>
        </div>
        <p className="text-xs text-gray-500 pb-3">
          A run is a small sample spread over about an hour: new topics, Nooks and posts first, then replies and reactions minutes apart. A dry run writes the content and shows it below without posting anything. Save your changes first so runs use them.
        </p>
        {runError && <p className="text-sm text-red-600 pb-3" role="alert">{runError}</p>}
        {runs.length ? (
          <ul className="space-y-2">
            {runs.map(r => <RunRow key={r.id} run={r} />)}
          </ul>
        ) : (
          <p className="text-sm text-gray-500">No runs yet.</p>
        )}
      </SectionCard>
    </div>
  );
}
