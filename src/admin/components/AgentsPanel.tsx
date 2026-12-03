import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, Loader2, Play, FlaskConical } from 'lucide-react';
import { SectionCard, ToggleRow } from './SettingsUI';
import {
  GetAgentActions,
  GetAgentRuns,
  RunAgents,
  type AgentAction,
  type AgentName,
  type AgentQuotas,
  type AgentRun,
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
