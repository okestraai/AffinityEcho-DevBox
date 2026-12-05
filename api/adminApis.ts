// api/adminApis.ts
import { getAuthInstance, API_URL, unwrap } from "./base";

const BASE = `${API_URL}/admin`;

function buildQS(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "")
      qs.append(key, String(val));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

// List endpoints return res.data (includes both .data and .meta at top level)
// Detail/action endpoints return unwrap(res) (just the inner data)

/* ─── Coaching safety support tickets (harm to self/others) ─── */
export interface CoachingSupportTicket {
  reference: string;
  userId: string;
  handle: string | null;
  category: string;
  severity: string;
  status: string;
  sessionId: string | null;
  createdAt: string;
  transcript: string | null;
}

export const GetCoachingSupportTickets = async (): Promise<
  CoachingSupportTicket[]
> => {
  const api = getAuthInstance();
  const res = await api.get(`${API_URL}/coaching/support-tickets`);
  return unwrap(res);
};

export interface CoachingSafetyEvals {
  counts: { classifier_miss: number; regex_gap: number };
  items: {
    kind: "classifier_miss" | "regex_gap";
    regexCategory: string | null;
    classifierCategory: string | null;
    classifierSeverity: string | null;
    message: string | null;
    createdAt: string;
  }[];
}

export const GetCoachingSafetyEvals =
  async (): Promise<CoachingSafetyEvals> => {
    const api = getAuthInstance();
    const res = await api.get(`${API_URL}/coaching/safety-evals`);
    return unwrap(res);
  };

/* ─── 1. Dashboard ─── */
export const GetAdminDashboard = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/dashboard`);
  return unwrap(res);
};

/* ─── 2. Users ─── */
export const GetAdminUsers = async (
  params: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    status?: string;
    provider?: string;
    student?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/users${buildQS(params as any)}`);
  return res.data; // { success, data: [...], meta: {...} }
};

// In your adminApis.ts file, add:

export const ExportUsers = async (params: {
  format: "csv" | "pdf";
  search?: string;
  role?: string;
  status?: string;
  provider?: string;
  sortBy?: string;
  sortOrder?: string;
}) => {
  const api = getAuthInstance();
  // Note: responseType is important for file downloads
  const res = await api.get(`${BASE}/export${buildQS(params as any)}`, {
    responseType: "blob",
  });
  return res; // Returns blob data
};

export const ExportReports = async (params: {
  format: "csv" | "pdf";
  status?: string;
  priority?: string;
  type?: string;
  sortBy?: string;
  sortOrder?: string;
}) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/reports/export${buildQS(params as any)}`, {
    responseType: "blob",
  });
  return res;
};

export const GetAdminUserById = async (userId: string) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/users/${userId}`);
  return unwrap(res); // { user, reports_against, suspension_history }
};

export const SuspendUser = async (
  userId: string,
  payload: { reason: string; expires_at?: string | null },
) => {
  const api = getAuthInstance();
  const res = await api.patch(`${BASE}/users/${userId}/suspend`, payload);
  return unwrap(res);
};

export const UnsuspendUser = async (
  userId: string,
  payload?: { reason?: string },
) => {
  const api = getAuthInstance();
  const res = await api.patch(
    `${BASE}/users/${userId}/unsuspend`,
    payload ?? {},
  );
  return unwrap(res);
};

export const ChangeUserRole = async (userId: string, role: string) => {
  const api = getAuthInstance();
  const res = await api.patch(`${BASE}/users/${userId}/role`, { role });
  return unwrap(res);
};

export const DeleteAdminUser = async (userId: string, reason: string) => {
  const api = getAuthInstance();
  await api.delete(`${BASE}/users/${userId}`, { data: { reason } });
};

export const NotifyUser = async (
  userId: string,
  payload: { title: string; message: string; type?: string },
) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/users/${userId}/notify`, payload);
  return unwrap(res);
};

/* ─── 3. Reports ─── */
export const GetAdminReports = async (
  params: {
    page?: number;
    limit?: number;
    status?: string;
    type?: string;
    priority?: string;
    assignedTo?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/reports${buildQS(params as any)}`);
  return res.data; // { success, data: { summary, items }, meta }
};

export const GetAdminReportById = async (reportId: string) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/reports/${reportId}`);
  return unwrap(res);
};

export const UpdateReport = async (
  reportId: string,
  payload: {
    status?: string;
    resolution_action?: string | null;
    admin_notes?: string;
    assigned_to?: string | null;
  },
) => {
  const api = getAuthInstance();
  const res = await api.patch(`${BASE}/reports/${reportId}`, payload);
  return unwrap(res);
};

export const AssignReport = async (reportId: string) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/reports/${reportId}/assign`);
  return unwrap(res);
};

/* ─── 4. Content Moderation ─── */

// List content with filters
export const GetAdminContent = async (
  params: {
    page?: number;
    limit?: number;
    type?: string; // feed_post, feed_comment, forum_topic, forum_comment, nook, nook_message
    status?: string; // visible, hidden, removed
    flagged?: string; // "true" to return only content with reports_count > 0
    search?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/content${buildQS(params as any)}`);
  return res.data; // { success, data: { summary, items }, meta }
};

// Get single content item details
export const GetAdminContentById = async (
  contentType: string,
  contentId: string,
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/content/${contentType}/${contentId}`);
  return res.data; // { success, data: { id, type, content_id, author, content, moderation_status, ... } }
};

// Hide content (sets is_hidden = true, creates content_moderation entry)
export const HideContent = async (
  contentType: string,
  contentId: string,
  payload: { reason: string },
) => {
  const api = getAuthInstance();
  const res = await api.patch(
    `${BASE}/content/${contentType}/${contentId}/hide`,
    payload,
  );
  return unwrap(res);
};

// Restore content (sets is_hidden = false, updates moderation status to "visible")
export const RestoreContent = async (
  contentType: string,
  contentId: string,
  payload: { reason: string },
) => {
  const api = getAuthInstance();
  const res = await api.patch(
    `${BASE}/content/${contentType}/${contentId}/restore`,
    payload,
  );
  return unwrap(res);
};

// Remove content permanently (delete)
export const RemoveContent = async (
  contentType: string,
  contentId: string,
  payload: { reason: string },
) => {
  const api = getAuthInstance();
  const res = await api.delete(`${BASE}/content/${contentType}/${contentId}`, {
    data: payload,
  });
  return unwrap(res);
};

// Export content
export const ExportContent = async (params: {
  format: "csv" | "pdf";
  type?: string;
  status?: string;
  flagged?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/content/export${buildQS(params as any)}`, {
    responseType: "blob",
  });
  return res;
};

/* ─── Companies ─── */
export interface AdminCompany {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const GetAdminCompanies = async (): Promise<AdminCompany[]> => {
  const api = getAuthInstance();
  return unwrap(await api.get(`${BASE}/companies`));
};

export const GetCompanySuggestions = async (): Promise<{ name: string; members: number }[]> => {
  const api = getAuthInstance();
  return unwrap(await api.get(`${BASE}/companies/suggestions`));
};

export const AddCompany = async (
  name: string,
): Promise<{ company: AdminCompany; membersMoved: number }> => {
  const api = getAuthInstance();
  return unwrap(await api.post(`${BASE}/companies`, { name }));
};

export const SetCompanyActive = async (companyId: string, isActive: boolean) => {
  const api = getAuthInstance();
  return unwrap(await api.patch(`${BASE}/companies/${companyId}`, { is_active: isActive }));
};

// Takes a member out of Students; their school is kept as a past school.
export const RemoveStudentStatus = async (userId: string) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/users/${userId}/student-status/remove`);
  return unwrap(res);
};

/* ─── 5. Forums ─── */
export const GetAdminForums = async (
  params: {
    page?: number;
    limit?: number;
    type?: string;
    space?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/forums${buildQS(params as any)}`);
  return res.data; // { success, data: [...], meta }
};

export const CreateForum = async (payload: {
  name: string;
  description?: string;
  icon?: string;
  category?: string;
  scope: string;
  company_id?: string | null;
  company_name?: string | null;
  rules?: string[];
  moderator_ids?: string[];
  featured?: boolean;
  // Global forums only: countries that can see it (by profile country); empty means every country.
  allowed_countries?: string[];
}) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/forums`, payload);
  return unwrap(res);
};

export const UpdateForum = async (
  forumId: string,
  payload: {
    name?: string;
    description?: string;
    icon?: string;
    category?: string;
    rules?: string[];
    moderator_ids?: string[];
    is_locked?: boolean;
    is_hidden?: boolean;
    featured?: boolean;
    allowed_countries?: string[];
  },
) => {
  const api = getAuthInstance();
  const res = await api.patch(`${BASE}/forums/${forumId}`, payload);
  return unwrap(res);
};

// Sets the order of a space's forums. No space means Global (featured forums included).
export const ReorderForums = async (payload: {
  space?: string;
  forum_ids: string[];
}) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/forums/reorder`, payload);
  return unwrap(res);
};

export const GetForumLabels = async (space?: string) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/forums/labels${buildQS({ space })}`);
  return res.data; // { success, data: [{ label, topics }] }
};

export const PromoteForumLabel = async (payload: {
  space?: string;
  label: string;
  name?: string;
  icon?: string;
}) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/forums/labels/promote`, payload);
  return unwrap(res);
};

export const DeleteForum = async (forumId: string, reason: string) => {
  const api = getAuthInstance();
  await api.delete(`${BASE}/forums/${forumId}`, { data: { reason } });
};

/* ─── 6. Nooks ─── */
export const GetAdminNooks = async (
  params: {
    page?: number;
    limit?: number;
    search?: string;
    scope?: string;
    is_locked?: string;
    is_hidden?: string;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/nooks${buildQS(params as any)}`);
  return res.data; // { success, data: { summary, items }, meta }
};

export const CreateNook = async (payload: {
  name: string;
  description?: string;
  scope: string;
  company_id?: string | null;
}) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/nooks`, payload);
  return unwrap(res);
};

export const UpdateNook = async (
  nookId: string,
  payload: {
    name?: string;
    description?: string;
    scope?: string;
    is_locked?: boolean;
    is_hidden?: boolean;
  },
) => {
  const api = getAuthInstance();
  const res = await api.patch(`${BASE}/nooks/${nookId}`, payload);
  return unwrap(res);
};

export const DeleteNook = async (nookId: string, reason: string) => {
  const api = getAuthInstance();
  await api.delete(`${BASE}/nooks/${nookId}`, { data: { reason } });
};

export const RemoveNookMember = async (
  nookId: string,
  userId: string,
  reason?: string,
) => {
  const api = getAuthInstance();
  const res = await api.delete(`${BASE}/nooks/${nookId}/members/${userId}`, {
    data: { reason },
  });
  return unwrap(res);
};

/* ─── 7. Broadcast Notifications ─── */
export const GetAdminNotifications = async (
  params: {
    page?: number;
    limit?: number;
    status?: string;
    audience?: string;
    type?: string;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/notifications${buildQS(params as any)}`);
  return res.data; // { success, data: { summary, items }, meta }
};

export const CreateAdminNotification = async (payload: {
  title: string;
  message: string;
  type: string;
  audience: string;
  action?: string;
  action_url?: string | null;
  scheduled_at?: string | null;
}) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/notifications`, payload);
  return unwrap(res);
};

export const SendAdminNotification = async (notifId: string) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/notifications/${notifId}/send`);
  return unwrap(res);
};

export const DeleteAdminNotification = async (notifId: string) => {
  const api = getAuthInstance();
  await api.delete(`${BASE}/notifications/${notifId}`);
};

export const ExportForums = async (params: {
  format: "csv" | "pdf";
  search?: string;
  type?: string;
}) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/forums/export${buildQS(params as any)}`, {
    responseType: "blob",
  });
  return res;
};

export const ExportNooks = async (params: {
  format: "csv" | "pdf";
  search?: string;
  scope?: string;
  is_locked?: string;
}) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/nooks/export${buildQS(params as any)}`, {
    responseType: "blob",
  });
  return res;
};

export const ExportNotifications = async (params: {
  format: "csv" | "pdf";
  status?: string;
  audience?: string;
  type?: string;
}) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/notifications/export${buildQS(params as any)}`, {
    responseType: "blob",
  });
  return res;
};

export const ExportLogs = async (params: {
  format: "csv" | "pdf";
  search?: string;
  targetType?: string;
  from?: string;
  to?: string;
}) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/logs/export${buildQS(params as any)}`, {
    responseType: "blob",
  });
  return res;
};

/* ─── 8. Admin Profile & Settings ─── */

export const GetAdminProfile = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/profile`);
  return unwrap(res); // { id, email, username, first_name, last_name, ... }
};

export const UpdateAdminProfile = async (payload: {
  first_name?: string;
  last_name?: string;
  username?: string;
}) => {
  const api = getAuthInstance();
  const res = await api.patch(`${BASE}/profile`, payload);
  return unwrap(res); // { id, email, username, first_name, last_name, ... }
};

export const GetAdminSettings = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/settings`);
  return unwrap(res); // { general: {...}, security: {...}, notifications: {...}, moderation: {...} }
};

export const UpdateAdminSettings = async (
  key: 'general' | 'security' | 'notifications' | 'moderation' | 'events' | 'storage' | 'geofence' | 'agents',
  data: Record<string, unknown>,
) => {
  const api = getAuthInstance();
  const res = await api.put(`${BASE}/settings/${key}`, data);
  return unwrap(res);
};

/** Emails the signed-in admin the digest they would get today. */
export const SendTestDigest = async (): Promise<{
  sentTo: string;
  subject: string;
  // Who wrote the subject: the Copywriter agent (and its angle) or the fallback template.
  angle?: string;
  source?: 'agent' | 'template';
  items: number;
}> => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/digest/preview`);
  return unwrap(res);
};

/* ─── Beta activity agents ─── */

export type AgentName = 'forum' | 'nook' | 'feed' | 'conversation' | 'engagement' | 'onboarding';

export interface AgentQuotas {
  topics: number;
  nooks: number;
  posts: number;
  comments: number;
  engagements: number;
  accounts: number;
}

export interface AgentRunCount {
  planned: number;
  done: number;
  failed: number;
  skipped: number;
}

export interface AgentRun {
  id: string;
  started_at: string;
  finished_at: string | null;
  dry_run: boolean;
  trigger: 'schedule' | 'manual';
  status: 'running' | 'done' | 'failed' | 'stopped';
  counts: Partial<Record<AgentName, AgentRunCount>>;
  errors: string[];
}

export interface AgentAction {
  id: string;
  agent: AgentName | string;
  action: string;
  persona_username: string | null;
  target_type: string | null;
  created_id: string | null;
  status: 'done' | 'failed' | 'skipped' | 'dry_run';
  error: string | null;
  preview: string | null;
  // The News agent theme this creation was written around, if any.
  news_theme?: string | null;
  // The quality critic's read: passed, revised (passed after a rewrite), rejected or unavailable.
  critic_verdict?: string | null;
  critic_scores?: Record<string, number> | null;
  critic_notes?: string | null;
  created_at: string;
}

// The quality critic's audit of live agent content.
export interface CriticAuditItem {
  id: string;
  kind: 'topic' | 'nook' | 'post' | 'reply';
  preview: string;
  outcome: 'passed' | 'removed' | 'would_remove' | 'kept_member_replies' | 'gone' | 'error';
  notes?: string;
}

export interface CriticAuditResult {
  apply: boolean;
  days: number;
  startedAt: string;
  finishedAt: string | null;
  checked: number;
  passed: number;
  removed: number;
  wouldRemove: number;
  keptForMembers: number;
  errors: number;
  items: CriticAuditItem[];
}

export const GetCriticAudit = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/agents/critic/audit`);
  return unwrap(res) as { running: boolean; last: CriticAuditResult | null };
};

// Starts the audit in the background; poll GetCriticAudit. apply removes what fails.
export const StartCriticAudit = async (apply: boolean, days = 14) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/agents/critic/audit`, { apply, days });
  return unwrap(res) as { started: boolean };
};

// Starts a run in the background. A dry run writes nothing; it only shows what would be posted.
export const RunAgents = async (body: { dryRun?: boolean; quotas?: Partial<AgentQuotas> }) => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/agents/run`, body);
  return unwrap(res) as { runId: string };
};

export const GetAgentRuns = async (limit = 10) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/agents/runs`, { params: { limit } });
  return (unwrap(res) ?? []) as AgentRun[];
};

export const GetAgentActions = async (runId: string, limit = 50) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/agents/actions`, { params: { runId, limit } });
  return (unwrap(res) ?? []) as AgentAction[];
};

// The News agent's themes: what ~50 news sources are covering today, offered to the content agents.
export interface NewsTheme {
  id: string;
  themeDate: string;
  rank: number;
  title: string;
  category: string;
  summary: string;
  angle: string;
  sourceCount: number;
  sources: string[];
  headlines: { source: string; title: string }[];
  // New topics, Nooks and posts written around this theme today.
  usedToday: number;
}

// Actual news influence: themed share of new topics, Nooks and posts.
export interface NewsInfluence {
  today: { themed: number; total: number };
  last7: { themed: number; total: number };
}

export const GetNewsThemes = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/agents/news`);
  return unwrap(res) as { running: boolean; themeDate: string | null; influence?: NewsInfluence; themes: NewsTheme[] };
};

// Starts reading the news in the background (about a minute); poll GetNewsThemes for the result.
export const RefreshNewsThemes = async () => {
  const api = getAuthInstance();
  const res = await api.post(`${BASE}/agents/news/run`);
  return unwrap(res) as { started: boolean };
};

/* ─── 9. Admin Permissions (super_admin only) ─── */

/**
 * Get a single admin's assigned permissions.
 * GET /admin/admins/:adminId/permissions
 * Returns { permissions: string[] }
 */
export const GetAdminPermissions = async (adminId: string) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/admins/${adminId}/permissions`);
  return unwrap(res); // { permissions: string[] }
};

/**
 * Replace a single admin's full permission set.
 * PUT /admin/admins/:adminId/permissions
 * Body: { permissions: string[] }
 * Returns { admin_id: string, permissions: string[] }
 */
export const UpdateAdminPermissions = async (
  adminId: string,
  permissions: string[],
) => {
  const api = getAuthInstance();
  const res = await api.put(`${BASE}/admins/${adminId}/permissions`, {
    permissions,
  });
  return unwrap(res);
};

/* ─── 9. Audit Logs ─── */
export const GetAdminLogs = async (
  params: {
    page?: number;
    limit?: number;
    search?: string;
    adminId?: string;
    action?: string;
    targetType?: string;
    from?: string;
    to?: string;
    sortDir?: string;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/logs${buildQS(params as any)}`);
  return res.data; // { success, data: [...], meta }
};

/* ─── 10. Analytics ─── */
export const GetAdminAnalytics = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/analytics`);
  return unwrap(res);
};

export const GetAdminFunnel = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/analytics/funnel`);
  return unwrap(res);
};

export const GetAdminGrowth = async (period: 30 | 60 | 90 = 30) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/analytics/growth${buildQS({ period })}`);
  return unwrap(res);
};

export const GetAdminTopContent = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/analytics/top-content`);
  return unwrap(res);
};

/* ─── 11. System Health ─── */
export const GetAdminHealth = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/health`);
  return unwrap(res);
};

export const GetAdminHealthHistory = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/health/history`);
  return unwrap(res);
};

/* ─── 12. Content Flags ─── */
export const GetContentFlags = async (
  params: {
    status?: string;
    content_type?: string;
    page?: number;
    limit?: number;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/flags${buildQS(params)}`);
  return res.data;
};

export const ReviewContentFlag = async (
  flagId: string,
  status: "reviewed" | "dismissed" | "actioned",
) => {
  const api = getAuthInstance();
  const res = await api.patch(`${BASE}/flags/${flagId}`, { status });
  return unwrap(res);
};

/* ─── 13. AI Moderation ─── */

/** List AI review queue items */
export const GetAIReviewQueue = async (
  params: {
    status?: string;
    priority?: string;
    contentType?: string;
    currentState?: string;
    page?: number;
    limit?: number;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/moderation/review${buildQS(params)}`);
  return res.data;
};

/** Resolve a review queue item (reverse / confirm / hide) */
export const ResolveReviewItem = async (
  id: string,
  payload: { action: "reverse" | "confirm" | "hide"; reason?: string },
) => {
  const api = getAuthInstance();
  const res = await api.patch(`${BASE}/moderation/review/${id}/resolve`, payload);
  return unwrap(res);
};

/** Get review queue statistics */
export const GetAIReviewStats = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/moderation/review/stats`);
  return unwrap(res);
};

/** List AI audit trail */
export const GetAIAuditTrail = async (
  params: {
    page?: number;
    limit?: number;
    contentType?: string;
    status?: string;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/moderation/audit${buildQS(params)}`);
  return res.data;
};

/** Get single item moderation history */
export const GetAIAuditItemHistory = async (
  contentType: string,
  contentId: string,
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/moderation/audit/${contentType}/${contentId}`);
  return unwrap(res);
};

/** Get AI moderation stats (charts/dashboard) */
export const GetAIModerationStats = async () => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/moderation/stats`);
  return unwrap(res);
};

/** List AI vs human disagreements */
export const GetAIDisagreements = async (
  params: {
    page?: number;
    limit?: number;
    contentType?: string;
  } = {},
) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/moderation/disagreements${buildQS(params)}`);
  return res.data;
};

/* ─── Events ─── */
export interface AdminEvent {
  id: string;
  slug: string;
  title: string;
  mode: string;
  starts_at: string;
  venue_city: string | null;
  organiser_name: string;
  status: string;
  host_id: string;
  removed_reason: string | null;
  reports: { reason: string; created_at: string }[];
}

export const GetAdminEvents = async (params: { status?: string; reported?: string; page?: number; limit?: number } = {}) => {
  const api = getAuthInstance();
  const res = await api.get(`${BASE}/events${buildQS(params)}`);
  return res.data as { success: boolean; data: AdminEvent[]; meta: { page: number; limit: number; total: number } };
};

export interface EventFunnel {
  days: number;
  linkOpens: number;
  codesRequested: number;
  codesVerified: number;
  newAccounts: number;
  registrations: number;
  onboardingStarted: number;
  onboarded: number;
  onboardedIn7Days: number;
  eventsCreated: number;
  guestsNotified: number;
  allSignups: number;
  rates: {
    openToCode: number | null;
    codeToVerified: number | null;
    newAccountsOnboardedIn7Days: number | null;
    signupsFromEvents: number | null;
  };
}

export const GetEventFunnel = async (days = 30): Promise<EventFunnel> => {
  const api = getAuthInstance();
  return unwrap(await api.get(`${BASE}/events/funnel?days=${days}`));
};

export const RemoveAdminEvent = async (eventId: string, reason: string) => {
  const api = getAuthInstance();
  return unwrap(await api.post(`${BASE}/events/${eventId}/remove`, { reason }));
};

export const DismissEventReports = async (eventId: string) => {
  const api = getAuthInstance();
  return unwrap(await api.post(`${BASE}/events/${eventId}/reports/dismiss`));
};

export const StopEventHost = async (userId: string, reason: string) => {
  const api = getAuthInstance();
  return unwrap(await api.post(`${BASE}/events/hosts/${userId}/stop`, { reason }));
};
