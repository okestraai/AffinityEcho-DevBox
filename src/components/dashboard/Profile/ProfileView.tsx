import { useState, useEffect, useCallback } from 'react';
import {
  User,
  Settings,
  Shield,
  Heart,
  Award,
  MessageCircle,
  MessageSquare,
  Share2,
  Sparkles,
  Users,
  TrendingUp,
  LogOut,
  ChevronRight,
  Lightbulb,
  Zap,
  Edit3,
  Key,
  Pause,
  Trash2,
  Loader2,
  Bookmark,
  FileText,
  Clock,
  Flame,
  Eye,
  Globe,
  Building,
  UserPlus,
  Star,
  BadgeCheck,
  Mail,
  CheckCircle2,
  ShieldOff,
  HelpCircle,
  BarChart3,
} from 'lucide-react';
import { ClapIcon } from '../../shared/ClapIcon';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import {
  GetUserStats,
  GetUserBadges,
  GetPrivacySettings,
  UpdatePrivacySettings,
  GetNotificationSettings,
  UpdateNotificationSettings,
  DeactivateAccount,
  DeleteAccount,
  SendCompanyVerificationEmail,
  UpdateCompanyVerificationEmail,
  GetCompanyVerificationStatus,
  VerifyCompanyCode,
} from '../../../../api/profileApis';
import { GetUserPosts, GetBookmarks, DeletePost } from '../../../../api/feedApis';
import { GetMyForumTopics, GetBookmarkedForumTopics, DeleteForumTopic } from '../../../../api/forumApis';
import { GetMyNooks, GetBookmarkedNooks, DeleteNooksById } from '../../../../api/nookApis';
import { GetMyActivity, GetMyBookmarks } from '../../../../api/profileApis';
import { GetFollowers, GetFollowing, UnfollowUser } from '../../../../api/mentorshipApis';
import { showToast } from '../../../Helper/ShowToast';
import { MSG } from '../../../constants/messages';
import { EditProfilePanel } from './EditProfilePanel';
import { ProfileSkeleton, ProfilePageSkeleton, FollowListSkeleton, SettingsSkeleton } from '../../../Helper/SkeletonLoader';
import { DecryptData } from '../../../../api/EncrytionApis';
import { resolveAuthorName } from '../../../utils/nameUtils';
import { validateEmailDomain, getDomainsForCompany } from '../../../utils/companyDomains';
import { VerifiedBadge } from '../../shared/VerifiedBadge';
import { ContentMenu } from '../../shared/ContentMenu';
import { ConfirmModal } from '../../shared/ConfirmModal';
import { EditContentModal } from '../../shared/EditContentModal';

interface PrivacySettings {
  profileVisibility: 'public' | 'connections' | 'private';
  showEmail: boolean;
  showCompany: boolean;
  showLocation: boolean;
  allowMessagesFrom: 'everyone' | 'connections' | 'no_one';
  showActivity: boolean;
  showConnections: boolean;
}

interface NotificationSettings {
  emailNotifications: boolean;
  pushNotifications: boolean;
  notifyOnComment: boolean;
  notifyOnLike: boolean;
  notifyOnFollow: boolean;
  notifyOnMention: boolean;
  notifyOnMessage: boolean;
  notifyOnConnectionRequest: boolean;
  digestFrequency: 'daily' | 'weekly' | 'never';
}

export function ProfileView() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // API Data States
  const [stats, setStats] = useState({
    postsCreated: 0,
    commentsPosted: 0,
    helpfulReactions: 0,
    reputationScore: 0,
    nooksJoined: 0,
    mentorConnections: 0
  });
  const [badges, setBadges] = useState<{ id: string; name: string; description?: string; icon?: string; earned?: boolean }[]>([]);

  // Settings States
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>({
    profileVisibility: 'private',
    showEmail: false,
    showCompany: true,
    showLocation: true,
    allowMessagesFrom: 'everyone',
    showActivity: true,
    showConnections: true
  });
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    emailNotifications: true,
    pushNotifications: true,
    notifyOnComment: true,
    notifyOnLike: true,
    notifyOnFollow: true,
    notifyOnMention: true,
    notifyOnMessage: true,
    notifyOnConnectionRequest: true,
    digestFrequency: 'daily'
  });

  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);

  // Loading States
  const [statsLoading, setStatsLoading] = useState(true);
  const [badgesLoading, setBadgesLoading] = useState(true);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [pausingAccount, setPausingAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Edit profile panel
  const [showEditProfilePanel, setShowEditProfilePanel] = useState(false);

  // Delete account confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  // Pause account confirmation
  const [showPauseConfirm, setShowPauseConfirm] = useState(false);
  const [pauseReason, setPauseReason] = useState('');

  // Decrypted name
  const [displayName, setDisplayName] = useState('');

  // Company verification
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<'none' | 'pending' | 'verified'>('none');
  const [verificationSending, setVerificationSending] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [verificationEligible, setVerificationEligible] = useState(false);
  const [verificationCompany, setVerificationCompany] = useState('');
  const [verificationTokenExpiry, setVerificationTokenExpiry] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [showChangeEmail, setShowChangeEmail] = useState(false);
  const [newVerificationEmail, setNewVerificationEmail] = useState('');

  // Page-level tab: My Posts, My Profile, Settings — persisted in URL so back navigation preserves it
  const validTabs = ['activity', 'profile', 'settings'] as const;
  const tabParam = searchParams.get('tab');
  const activePage: 'activity' | 'profile' | 'settings' = validTabs.includes(tabParam as typeof validTabs[number]) ? (tabParam as 'activity' | 'profile' | 'settings') : 'activity';
  const setActivePage = (tab: 'activity' | 'profile' | 'settings') => {
    if (tab === 'activity') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };

  // Content tabs state (within My Activity page)
  const [profileTab, setProfileTab] = useState<'my_posts' | 'bookmarked'>('my_posts');
  const [contentFilter, setContentFilter] = useState<'all' | 'post' | 'topic' | 'nook'>('all');
  const [aggregatedItems, setAggregatedItems] = useState<Record<string, unknown>[]>([]);
  const [contentLoading, setContentLoading] = useState(false);

  // Profile page inner tabs: Profile info vs Follow
  const [profileInnerTab, setProfileInnerTab] = useState<'profile' | 'follow'>('profile');
  const [followSubTab, setFollowSubTab] = useState<'following' | 'followers'>('following');
  const [followers, setFollowers] = useState<Record<string, unknown>[]>([]);
  const [following, setFollowing] = useState<Record<string, unknown>[]>([]);
  const [followersTotal, setFollowersTotal] = useState(0);
  const [followingTotal, setFollowingTotal] = useState(0);
  const [followLoading, setFollowLoading] = useState(false);

  // Edit/delete content from activity (must be before early returns)
  const [editingActivityItem, setEditingActivityItem] = useState<{ item: any; type: 'post' | 'topic' | 'nook' } | null>(null);
  const [deletingActivityItem, setDeletingActivityItem] = useState<{ id: string; contentId: string; type: string } | null>(null);
  const [deleteActivityLoading, setDeleteActivityLoading] = useState(false);

  // Decrypt first_name and last_name (cached in sessionStorage)
  useEffect(() => {
    const decryptNames = async () => {
      if (!user?.first_name && !user?.last_name) return;
      const cacheKey = `dn_${user.first_name}_${user.last_name}`;
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) { setDisplayName(cached); return; }
      try {
        // The API now sends plain names; only older stored values still need decrypting.
        const plainOrDecrypted = (value?: string | null) =>
          !value
            ? Promise.resolve('')
            : /^[A-Za-z0-9+/=]{24,}$/.test(value)
              ? DecryptData({ encryptedData: value }).then(r => r?.decryptedData ?? '')
              : Promise.resolve(value);
        const [first, last] = await Promise.all([
          plainOrDecrypted(user.first_name),
          plainOrDecrypted(user.last_name),
        ]);
        const full = `${first} ${last}`.trim();
        if (full) {
          setDisplayName(full);
          sessionStorage.setItem(cacheKey, full);
        }
      } catch {
        // Silent failure — username will be shown as fallback
      }
    };
    decryptNames();
  }, [user?.first_name, user?.last_name]);

  // Fetch user stats and badges in parallel on mount
  useEffect(() => {
    if (!user?.id) return;

    const fetchProfileData = async () => {
      setStatsLoading(true);
      setBadgesLoading(true);

      const [statsResult, badgesResult] = await Promise.allSettled([
        GetUserStats(user.id),
        GetUserBadges(user.id),
      ]);

      if (statsResult.status === "fulfilled") {
        const s = statsResult.value;
        setStats({
          postsCreated: s?.postsCreated || 0,
          commentsPosted: s?.commentsPosted || 0,
          helpfulReactions: s?.helpfulReactions || 0,
          reputationScore: s?.reputationScore || 0,
          nooksJoined: s?.nooksJoined || 0,
          mentorConnections: s?.mentorConnections || 0,
        });
      }
      setStatsLoading(false);

      if (badgesResult.status === "fulfilled") {
        const b = badgesResult.value;
        setBadges(b?.badges || []);
      }
      setBadgesLoading(false);
    };

    fetchProfileData();
  }, [user?.id]);

  // Fetch company verification status on mount
  useEffect(() => {
    const fetchVerificationStatus = async () => {
      try {
        const verifyRes = await GetCompanyVerificationStatus().catch(() => null);
        if (verifyRes) {
          setVerificationEligible(!!verifyRes.is_eligible);
          setVerificationCompany(verifyRes.company || '');
          if (verifyRes.is_verified || user?.is_company_verified) {
            setVerificationStatus('verified');
          } else if (verifyRes.is_pending) {
            setVerificationStatus('pending');
            setVerificationEmail(verifyRes.verification_email || '');
            setVerificationTokenExpiry(verifyRes.token_expires_at || null);
          } else {
            setVerificationStatus('none');
          }
        } else if (user?.is_company_verified) {
          setVerificationStatus('verified');
        }
        // Fetch blocked users
        try {
          const { GetBlockedUsers } = await import('../../../../api/profileApis');
          const blockedRes = await GetBlockedUsers();
          const blockedData = blockedRes?.data || blockedRes || [];
          setBlockedUsers(Array.isArray(blockedData) ? blockedData : blockedData.users || blockedData.blocked || []);
        } catch {}
      } catch {
        // Silent failure
      }
    };
    fetchVerificationStatus();
  }, [user?.id]);

  // Fetch settings when settings tab is active
  useEffect(() => {
    if (activePage !== 'settings') return;
    const fetchSettings = async () => {
      setSettingsLoading(true);
      try {
        const [privacyRes, notifRes] = await Promise.all([
          GetPrivacySettings().catch(() => null),
          GetNotificationSettings().catch(() => null),
        ]);
        if (privacyRes) {
          setPrivacySettings(privacyRes);
        }
        if (notifRes) {
          setNotificationSettings(notifRes);
        }
      } catch {
        // Silent failure for settings fetch
      } finally {
        setSettingsLoading(false);
      }
    };
    fetchSettings();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage]);

  // Fetch followers/following when follow tab is active
  useEffect(() => {
    if (activePage !== 'profile' || profileInnerTab !== 'follow') return;
    const fetchFollowData = async () => {
      setFollowLoading(true);
      try {
        const [followersRes, followingRes] = await Promise.allSettled([
          GetFollowers({ page: 1, limit: 50 }),
          GetFollowing({ page: 1, limit: 50 }),
        ]);
        if (followersRes.status === 'fulfilled') {
          const d = followersRes.value;
          setFollowers(d?.followers || (Array.isArray(d) ? d : []));
          setFollowersTotal(d?.total ?? (d?.followers?.length || 0));
        }
        if (followingRes.status === 'fulfilled') {
          const d = followingRes.value;
          setFollowing(d?.following || (Array.isArray(d) ? d : []));
          setFollowingTotal(d?.total ?? (d?.following?.length || 0));
        }
      } catch (err) {
        console.error('Error fetching follow data:', err);
      } finally {
        setFollowLoading(false);
      }
    };
    fetchFollowData();
  }, [activePage, profileInnerTab]);

  // Unfollow handler
  const handleUnfollow = async (userId: string) => {
    try {
      await UnfollowUser(userId);
      setFollowing(prev => prev.filter(f => (f.followed_id || f.id || f.user_id) !== userId));
      setFollowingTotal(prev => Math.max(0, prev - 1));
      showToast(MSG.FOLLOW.UNFOLLOWED, 'success');
    } catch (err: unknown) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || MSG.FOLLOW.UNFOLLOW_FAILED, 'error');
    }
  };

  // Fetch aggregated content based on active tab
  // Uses new aggregated endpoints (GET /user/me/activity, GET /user/me/bookmarks)
  // Falls back to parallel individual calls if aggregated endpoint fails
  const fetchAggregatedContent = useCallback(async () => {
    if (!user?.id) return;
    setContentLoading(true);
    try {
      let results: Record<string, unknown>[] = [];

      if (profileTab === 'my_posts') {
        try {
          // Try new aggregated endpoint first
          const response = await GetMyActivity({ page: 1, limit: 50 });
          const items = Array.isArray(response) ? response : (response?.items || []);
          results = items.map((item: Record<string, unknown>) => {
            const t = (item.type || item.content_type || 'post') as string;
            const mapped: Record<string, unknown> = {
              ...item,
              _type: t === 'nook_message' ? 'nook' : t,
            };
            // Flatten nested content fields for card rendering
            const content = item.content as Record<string, unknown> | undefined;
            const engagement = item.engagement as Record<string, unknown> | undefined;
            if (t === 'topic') {
              mapped.title = content?.title || '';
              mapped.forum_name = content?.forum_name || '';
              mapped.tags = content?.tags || [];
              mapped.views_count = engagement?.views || 0;
              mapped.comments_count = engagement?.comments || 0;
            } else if (t === 'comment') {
              mapped.title = content?.topic_title || 'Comment';
              mapped.comment_text = content?.text || '';
            } else if (t === 'nook_message') {
              mapped.title = content?.nook_title || content?.title || 'Nook Message';
              mapped.description = content?.text || '';
              mapped.nook_id = item.nook_id || item.content_id || item.id;
              mapped.urgency = content?.nook_urgency || 'low';
              mapped.scope = content?.nook_scope || 'global';
              mapped.members_count = engagement?.members || 0;
              mapped.messages_count = engagement?.comments || 0;
              if (item.expires_at) mapped.expires_at = item.expires_at;
            }
            return mapped;
          });
        } catch {
          // Fallback to parallel individual endpoints
          const [postsRes, topicsRes, nooksRes] = await Promise.allSettled([
            GetUserPosts(user.id, 1, 50),
            GetMyForumTopics(1, 50),
            GetMyNooks(1, 50),
          ]);

          if (postsRes.status === 'fulfilled') {
            const d = postsRes.value;
            const posts = d?.posts || d?.items || (Array.isArray(d) ? d : []);
            results.push(...posts.map((p: Record<string, unknown>) => ({ ...p, _type: 'post' })));
          }
          if (topicsRes.status === 'fulfilled') {
            const d = topicsRes.value;
            const topics = d?.topics || d?.items || (Array.isArray(d) ? d : []);
            results.push(...topics.map((t: Record<string, unknown>) => ({ ...t, _type: 'topic' })));
          }
          if (nooksRes.status === 'fulfilled') {
            const d = nooksRes.value;
            const nooks = d?.nooks || d?.items || (Array.isArray(d) ? d : []);
            results.push(...nooks.map((n: Record<string, unknown>) => ({ ...n, _type: 'nook' })));
          }
        }
      } else {
        try {
          // Try new aggregated bookmarks endpoint first
          const response = await GetMyBookmarks({ page: 1, limit: 50 });
          const items = Array.isArray(response) ? response : response?.items || [];
          results = items.map((item: Record<string, unknown>) => {
            const ct = (item.content_type || item.type || 'post') as string;
            const mapped: Record<string, unknown> = {
              ...item,
              _type: ct === 'nook_message' ? 'nook' : ct === 'comment' ? 'topic' : ct,
              // Bookmarks have content_id instead of id
              id: item.id || item.content_id,
            };
            // Flatten nook bookmark content fields to match nook card expectations
            const content = item.content as Record<string, unknown> | undefined;
            const engagement = item.engagement as Record<string, unknown> | undefined;
            if (ct === 'nook_message') {
              mapped.title = content?.title || 'Nook';
              mapped.description = content?.text || '';
              mapped.urgency = content?.nook_urgency || 'low';
              mapped.scope = content?.nook_scope || 'global';
              mapped.members_count = engagement?.members || 0;
              mapped.messages_count = engagement?.comments || 0;
              mapped.nook_id = item.nook_id || item.content_id;
              if (item.expires_at) mapped.expires_at = item.expires_at;
            }
            return mapped;
          });
        } catch {
          // Fallback to parallel individual endpoints
          const [postsRes, topicsRes, nooksRes] = await Promise.allSettled([
            GetBookmarks(1, 50),
            GetBookmarkedForumTopics(1, 50),
            GetBookmarkedNooks(1, 50),
          ]);

          if (postsRes.status === 'fulfilled') {
            const d = postsRes.value;
            const posts = d?.bookmarks || d?.posts || d?.items || (Array.isArray(d) ? d : []);
            results.push(...posts.map((p: Record<string, unknown>) => ({ ...p, _type: 'post' })));
          }
          if (topicsRes.status === 'fulfilled') {
            const d = topicsRes.value;
            const topics = d?.topics || d?.items || (Array.isArray(d) ? d : []);
            results.push(...topics.map((t: Record<string, unknown>) => ({ ...t, _type: 'topic' })));
          }
          if (nooksRes.status === 'fulfilled') {
            const d = nooksRes.value;
            const nooks = d?.nooks || d?.items || (Array.isArray(d) ? d : []);
            results.push(...nooks.map((n: Record<string, unknown>) => ({ ...n, _type: 'nook' })));
          }
        }
      }

      // Sort by created_at/createdAt descending
      results.sort((a, b) => {
        const dateA = new Date(a.created_at || a.createdAt || a.bookmarked_at || 0).getTime();
        const dateB = new Date(b.created_at || b.createdAt || b.bookmarked_at || 0).getTime();
        return dateB - dateA;
      });
      setAggregatedItems(results);
    } catch (err) {
      console.error('Error fetching aggregated content:', err);
    } finally {
      setContentLoading(false);
    }
  }, [user?.id, profileTab]);

  useEffect(() => {
    fetchAggregatedContent();
  }, [fetchAggregatedContent]);

  // Helper: format time ago
  const getTimeAgo = (date: string | undefined) => {
    if (!date) return '';
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    if (seconds < 2592000) return `${Math.floor(seconds / 604800)}w ago`;
    if (seconds < 31536000) return `${Math.floor(seconds / 2592000)}mo ago`;
    return `${Math.floor(seconds / 31536000)}y ago`;
  };

  // Helper: calculate time remaining from expires_at
  const getTimeLeft = (expiresAt: string | undefined) => {
    if (!expiresAt) return '';
    const ms = new Date(expiresAt).getTime() - Date.now();
    if (ms <= 0) return 'Expired';
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    const days = Math.floor(hrs / 24);
    return `${days}d`;
  };

  const getNookTimeLeft = (item: Record<string, any>) => {
    const nested = typeof item.content === 'object' ? item.content : null;
    const timeLeft = nested?.nook_time_left || item.nook_time_left;
    if (timeLeft) return timeLeft;
    return getTimeLeft(item.expires_at || nested?.expires_at) || item.timeLeft || '—';
  };

  // Filter items by content type (comments are grouped under topics)
  const filteredItems = contentFilter === 'all'
    ? aggregatedItems
    : contentFilter === 'topic'
      ? aggregatedItems.filter((item) => item._type === 'topic' || item._type === 'comment')
      : aggregatedItems.filter((item) => item._type === contentFilter);

  if (!user) return null;

  if (statsLoading && badgesLoading) {
    if (activePage === 'settings') return <SettingsSkeleton />;
    if (activePage === 'profile') return <ProfilePageSkeleton />;
    return <ProfileSkeleton />;
  }

  // Privacy toggle handler
  const handlePrivacyToggle = async (key: keyof PrivacySettings, value: PrivacySettings[keyof PrivacySettings]) => {
    const updated = { ...privacySettings, [key]: value };
    setPrivacySettings(updated);
    try {
      await UpdatePrivacySettings({ [key]: value });
    } catch {
      setPrivacySettings(privacySettings); // revert on failure
    }
  };

  // Notification toggle handler
  const handleNotificationToggle = async (key: keyof NotificationSettings) => {
    const newValue = !notificationSettings[key];
    const updated = { ...notificationSettings, [key]: newValue };
    setNotificationSettings(updated);
    try {
      await UpdateNotificationSettings({ [key]: newValue });
    } catch {
      setNotificationSettings(notificationSettings); // revert on failure
    }
  };

  const handleDigestFrequency = async (digestFrequency: NotificationSettings['digestFrequency']) => {
    const previous = notificationSettings;
    setNotificationSettings({ ...notificationSettings, digestFrequency });
    try {
      await UpdateNotificationSettings({ digestFrequency });
    } catch {
      setNotificationSettings(previous); // revert on failure
    }
  };

  // Company verification handler
  const userCompany = verificationCompany || user?.basicProfile?.company || '';
  const showVerificationSection = verificationEligible;

  const handleSendVerification = async () => {
    setVerificationError('');
    if (!verificationEmail.trim()) {
      setVerificationError('Please enter your company email');
      return;
    }
    if (!validateEmailDomain(verificationEmail, userCompany)) {
      const domains = getDomainsForCompany(userCompany);
      setVerificationError(`Email must be from: ${domains.map(d => '@' + d).join(', ')}`);
      return;
    }
    setVerificationSending(true);
    try {
      await SendCompanyVerificationEmail(verificationEmail.trim());
      setVerificationStatus('pending');
      showToast(MSG.COMPANY.VERIFICATION_SENT, 'success');
    } catch (error: unknown) {
      setVerificationError((error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to send verification email');
    } finally {
      setVerificationSending(false);
    }
  };

  // Check the 6-digit code from the email, right here in the profile.
  const handleVerifyCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = verificationCode.trim();
    if (!/^\d{6}$/.test(code)) {
      setVerificationError('Enter the 6-digit code from the email');
      return;
    }
    setVerifyingCode(true);
    setVerificationError('');
    try {
      await VerifyCompanyCode(code);
      setVerificationStatus('verified');
      setVerificationCode('');
      updateUser({ is_company_verified: true } as Partial<NonNullable<typeof user>>);
      showToast('Your company has been verified!', 'success');
    } catch (error: unknown) {
      setVerificationError((error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not check the code. Please try again.');
    } finally {
      setVerifyingCode(false);
    }
  };

  // Resend verification to the same email (PUT — works when already pending)
  const handleResendVerification = async () => {
    setVerificationSending(true);
    setVerificationError('');
    try {
      await UpdateCompanyVerificationEmail(verificationEmail);
      showToast(MSG.COMPANY.VERIFICATION_RESENT, 'success');
    } catch (error: unknown) {
      setVerificationError((error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to resend verification email');
    } finally {
      setVerificationSending(false);
    }
  };

  // Update to a new email and resend (PUT with new address)
  const handleUpdateVerificationEmail = async () => {
    setVerificationError('');
    const trimmed = newVerificationEmail.trim();
    if (!trimmed) {
      setVerificationError('Please enter your new company email');
      return;
    }
    if (!validateEmailDomain(trimmed, userCompany)) {
      const domains = getDomainsForCompany(userCompany);
      setVerificationError(`Email must be from: ${domains.map(d => '@' + d).join(', ')}`);
      return;
    }
    setVerificationSending(true);
    try {
      await UpdateCompanyVerificationEmail(trimmed);
      setVerificationEmail(trimmed);
      setNewVerificationEmail('');
      setShowChangeEmail(false);
      showToast(MSG.COMPANY.VERIFICATION_UPDATED, 'success');
    } catch (error: unknown) {
      setVerificationError((error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to update verification email');
    } finally {
      setVerificationSending(false);
    }
  };

  // Pause (deactivate) account handler
  const handlePauseAccount = async () => {
    try {
      setPausingAccount(true);
      await DeactivateAccount({ reason: pauseReason || undefined });
      showToast(MSG.USER.ACCOUNT_DEACTIVATED, 'success');
      logout();
    } catch (error: unknown) {
      const errMsg = (error as { response?: { data?: { message?: string; code?: string } } })?.response?.data?.message;
      const errCode = (error as { response?: { data?: { code?: string } }; response2?: { status?: number } })?.response?.data?.code;
      const status = (error as { response?: { status?: number } })?.response?.status;

      if (errCode === 'ALREADY_DEACTIVATED' || status === 409 || errMsg?.toLowerCase().includes('already deactivated')) {
        showToast(MSG.USER.ALREADY_PAUSED, 'info');
        logout();
      } else {
        showToast(errMsg || MSG.USER.DEACTIVATE_FAILED, 'error');
      }
    } finally {
      setPausingAccount(false);
      setShowPauseConfirm(false);
      setPauseReason('');
    }
  };

  // ── Edit content from activity ──────────────────────────────────────
  const handleEditActivitySuccess = (updatedData: any) => {
    setAggregatedItems((prev) =>
      prev.map((i) => {
        if (i.id !== editingActivityItem?.item.id) return i;
        return { ...i, ...updatedData, is_edited: true };
      })
    );
    setEditingActivityItem(null);
  };

  // ── Delete content from activity ─────────────────────────────────────
  const handleDeleteActivityItem = async () => {
    if (!deletingActivityItem) return;
    setDeleteActivityLoading(true);
    try {
      const { contentId, type } = deletingActivityItem;
      if (type === 'post') await DeletePost(contentId);
      else if (type === 'topic') await DeleteForumTopic(contentId);
      else await DeleteNooksById(contentId);
      setAggregatedItems((prev) => prev.filter((i) => i.id !== deletingActivityItem.id));
      showToast(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted`, 'success');
    } catch (err: unknown) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to delete', 'error');
    } finally {
      setDeleteActivityLoading(false);
      setDeletingActivityItem(null);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setDeletingAccount(true);
      await DeleteAccount({
        confirmDeletion: true,
        reason: deleteReason || undefined
      });
      showToast(MSG.USER.ACCOUNT_DELETED, 'success');
      logout();
    } catch (error: unknown) {
      const errMsg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast(errMsg || MSG.USER.DELETE_FAILED, 'error');
    } finally {
      setDeletingAccount(false);
      setShowDeleteConfirm(false);
      setDeleteReason('');
    }
  };

  // Toggle component for settings
  const Toggle = ({ enabled, onToggle, disabled, label }: { enabled: boolean; onToggle: () => void; disabled?: boolean; label?: string }) => (
    <div className="min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0">
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-label={label || (enabled ? 'Disable' : 'Enable')}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          enabled ? 'bg-blue-600' : 'bg-gray-200'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
            enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  // No hardcoded config — badges come from API with id, name, description, icon, earned

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Header — changes based on active page */}
      <header className="bg-white px-3 sm:px-4 py-3 sm:py-4 border-b border-gray-200">
        <div className="flex items-center justify-between gap-2">
          {activePage === 'activity' ? (
            <>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">My Activity</h1>
                <p className="text-xs sm:text-sm text-gray-500">Your posts, topics, and nooks</p>
              </div>
              <button
                onClick={() => setActivePage('profile')}
                className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium text-gray-700 shrink-0 min-h-[44px]"
              >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Account Settings</span>
                <span className="sm:hidden">Settings</span>
              </button>
            </>
          ) : activePage === 'profile' ? (
            <>
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  onClick={() => setActivePage('activity')}
                  aria-label="Back to activity"
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
                >
                  <ChevronRight className="w-5 h-5 text-gray-500 rotate-180" />
                </button>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">My Profile</h1>
                  <p className="text-xs sm:text-sm text-gray-500">Your anonymous identity</p>
                </div>
              </div>
              <button
                onClick={() => setActivePage('settings')}
                className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium text-gray-700 shrink-0 min-h-[44px]"
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  onClick={() => setActivePage('profile')}
                  aria-label="Back to profile"
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
                >
                  <ChevronRight className="w-5 h-5 text-gray-500 rotate-180" />
                </button>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Settings</h1>
                  <p className="text-xs sm:text-sm text-gray-500 truncate">Privacy, notifications, and account</p>
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      {activePage === 'activity' && (
        /* ==================== MY ACTIVITY PAGE ==================== */
        <div className="px-3 sm:px-4 pb-4 space-y-3 sm:space-y-4 mt-4 sm:mt-5">
          {/* Sub-tabs: My Posts / Bookmarked */}
          <div className="grid grid-cols-2 gap-2 mt-4 sm:mt-5">
            <button
              onClick={() => { setProfileTab('my_posts'); setContentFilter('all'); }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 p-3 rounded-xl border transition-all text-xs sm:text-sm font-medium min-h-[44px] ${
                profileTab === 'my_posts'
                  ? 'bg-purple-50 border-purple-200 text-purple-700'
                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              <FileText className="w-4 h-4" />
              My Posts
            </button>
            <button
              onClick={() => { setProfileTab('bookmarked'); setContentFilter('all'); }}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 p-3 rounded-xl border transition-all text-xs sm:text-sm font-medium min-h-[44px] ${
                profileTab === 'bookmarked'
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              Bookmarked
            </button>
          </div>

          {/* Content Type Filter */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {([
              { key: 'all' as const, label: 'All', icon: null },
              { key: 'post' as const, label: 'Posts', icon: FileText },
              { key: 'topic' as const, label: 'Topics', icon: MessageCircle },
              { key: 'nook' as const, label: 'Nooks', icon: Zap },
            ]).map((f) => {
              const FilterIcon = f.icon;
              const count = f.key === 'all'
                ? aggregatedItems.length
                : f.key === 'topic'
                  ? aggregatedItems.filter((i) => i._type === 'topic' || i._type === 'comment').length
                  : aggregatedItems.filter((i) => i._type === f.key).length;
              return (
                <button
                  key={f.key}
                  onClick={() => setContentFilter(f.key)}
                  className={`flex items-center justify-center gap-1 sm:gap-1.5 p-2.5 sm:p-3 rounded-xl border transition-all text-xs sm:text-sm font-medium min-h-[44px] ${
                    contentFilter === f.key
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {FilterIcon && <FilterIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                  <span>{f.label}</span>
                  <span className={`text-xs ${contentFilter === f.key ? 'text-blue-500' : 'text-gray-400'}`}>{count}</span>
                </button>
              );
            })}
          </div>

          {/* Content List */}
          {contentLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 animate-pulse">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-full flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="h-4 w-24 bg-gray-200 rounded-full" />
                        <div className="h-4 w-14 bg-gray-100 rounded-full" />
                      </div>
                      <div className="h-3 w-20 bg-gray-100 rounded-full" />
                    </div>
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-4 bg-gray-100 rounded w-1/2" />
                  </div>
                  <div className="flex items-center gap-4 pt-3 border-t border-gray-100">
                    <div className="h-3 w-12 bg-gray-100 rounded" />
                    <div className="h-3 w-12 bg-gray-100 rounded" />
                    <div className="h-3 w-12 bg-gray-100 rounded" />
                    <div className="ml-auto h-3 w-16 bg-gray-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-12 text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                {profileTab === 'bookmarked' ? (
                  <Bookmark className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400" />
                ) : (
                  <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400" />
                )}
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                {profileTab === 'bookmarked' ? 'No bookmarks yet' : 'No posts yet'}
              </h3>
              <p className="text-gray-500 text-xs sm:text-sm mb-4">
                {profileTab === 'bookmarked'
                  ? 'Bookmark posts, topics, and nooks to find them here.'
                  : 'Create posts, topics, or nooks to see them here.'}
              </p>
              <button
                onClick={() => navigate('/dashboard/feeds')}
                className="px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 transition-colors min-h-[44px]"
              >
                {profileTab === 'bookmarked' ? 'Explore Content' : 'Create a Post'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => {
                // === POST CARD (matches FeedsView post card) ===
                if (item._type === 'post') {
                  const authorName = resolveAuthorName(user, item.user_id, item.author?.display_name, item.author?.username);
                  const postText = item.content?.text || item.content || '';
                  const displayText = typeof postText === 'string' ? postText : '';

                  return (
                    <div
                      key={item.id}
                      onClick={() => navigate(`/dashboard/feeds/post/${item.content_id || item.id}`)}
                      className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                    >
                      <div className="p-3 sm:p-4">
                        <div className="flex items-start justify-between mb-2 sm:mb-3">
                          <div className="flex items-start gap-2 sm:gap-3 flex-1">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center text-xl sm:text-2xl flex-shrink-0">
                              {item.author?.avatar || authorName[0]?.toUpperCase() || '?'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                <span className="font-semibold text-gray-900 text-sm sm:text-base">{authorName}</span>
                                <div className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-green-50 text-green-600">
                                  <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  <span>Post</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5 sm:mt-1">
                                <span>{getTimeAgo(item.created_at)}{item.is_edited && <span className="text-xs text-gray-400 italic ml-1">(edited)</span>}</span>
                              </div>
                            </div>
                          </div>
                          {profileTab === 'my_posts' && (
                            <div onClick={(e) => e.stopPropagation()}>
                              <ContentMenu
                                isOwner
                                onEdit={() => setEditingActivityItem({ item, type: 'post' })}
                                onDelete={() => setDeletingActivityItem({ id: item.id, contentId: item.content_id || item.id, type: 'post' })}
                              />
                            </div>
                          )}
                        </div>
                        <div className="mb-2 sm:mb-3">
                          <p className="text-gray-800 leading-relaxed text-sm sm:text-base">{displayText}</p>
                        </div>
                      </div>

                      <div className="px-3 sm:px-4 py-2 border-t border-gray-100">
                        <div className="flex items-center justify-between text-xs sm:text-sm text-gray-600">
                          <div className="flex items-center gap-2 sm:gap-4">
                            <span className="flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5 text-red-500" />
                              <span>{item.reaction_counts?.heard || item.likes_count || 0}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <ClapIcon className="w-3.5 h-3.5 text-blue-600" />
                              <span>{item.reaction_counts?.validated || 0}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <Lightbulb className="w-3.5 h-3.5 text-yellow-500" />
                              <span>{item.reaction_counts?.inspired || 0}</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-2 sm:gap-3">
                            <span>{item.engagement?.comments || item.comments_count || 0} comments</span>
                          </div>
                        </div>
                      </div>

                      <div className="px-2 sm:px-4 py-1.5 sm:py-2 border-t border-gray-100">
                        <div className="flex items-center justify-around gap-0.5 sm:gap-1">
                          <button className="p-2.5 sm:p-2 rounded-lg hover:bg-red-50 transition-all duration-200 hover:scale-110 active:scale-95 text-gray-500 min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Heard" title="Heard">
                            <Heart className="w-5 h-5" />
                          </button>
                          <button className="p-2.5 sm:p-2 rounded-lg hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95 text-gray-500 min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Validated" title="Validated">
                            <ClapIcon className="w-5 h-5" />
                          </button>
                          <button className="p-2.5 sm:p-2 rounded-lg hover:bg-yellow-50 transition-all duration-200 hover:scale-110 active:scale-95 text-gray-500 min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Inspired" title="Inspired">
                            <Lightbulb className="w-5 h-5" />
                          </button>
                          <div className="w-px h-5 bg-gray-200 mx-1 hidden sm:block" />
                          <button className="p-2.5 sm:p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Comment" title="Comment">
                            <MessageSquare className="w-5 h-5" />
                          </button>
                          <button className="p-2.5 sm:p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500 min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Share" title="Share">
                            <Share2 className="w-5 h-5" />
                          </button>
                          <button className="p-2.5 sm:p-2 rounded-lg hover:bg-gray-100 transition-all duration-200 hover:scale-110 active:scale-95 text-gray-500 min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label="Save" title="Save">
                            <Bookmark className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                // === TOPIC CARD (matches OverviewMode topic card) ===
                if (item._type === 'topic') {
                  const avatarEmoji = item.user_profile?.avatar || item.author?.avatar || '👤';
                  const username = resolveAuthorName(user, item.user_id, item.author?.display_name, item.user_profile?.display_name, item.author?.username, item.user_profile?.username);

                  return (
                    <div
                      key={item.id}
                      onClick={() => navigate(`/dashboard/forums/topic/${item.content_id || item.id}`)}
                      className="bg-white/90 backdrop-blur-xl rounded-2xl p-3 sm:p-4 md:p-6 border border-gray-200/50 hover:shadow-lg hover:border-purple-300 transition-all duration-300 group relative overflow-hidden cursor-pointer"
                    >
                      <div className="absolute inset-0 bg-gradient-to-br from-purple-50/10 to-blue-50/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <div className="relative z-10">
                        <div className="flex items-start gap-2 sm:gap-3 md:gap-4 mb-3 sm:mb-4">
                          {profileTab === 'my_posts' && (
                            <div className="absolute top-3 right-3 z-20" onClick={(e) => e.stopPropagation()}>
                              <ContentMenu
                                isOwner
                                onEdit={() => setEditingActivityItem({ item, type: 'topic' })}
                                onDelete={() => setDeletingActivityItem({ id: item.id, contentId: item.content_id || item.id, type: 'topic' })}
                              />
                            </div>
                          )}
                          <button aria-label="View user profile" className="w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-gradient-to-br from-purple-100 via-indigo-100 to-blue-100 rounded-xl flex items-center justify-center text-base sm:text-lg md:text-xl shadow-sm border border-purple-200/50 flex-shrink-0 hover:bg-blue-200 transition-colors min-w-[44px] min-h-[44px]">
                            {avatarEmoji}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 sm:gap-3 mb-1.5 sm:mb-2 flex-wrap">
                              <span className="text-xs sm:text-sm text-purple-700 font-bold bg-gradient-to-r from-purple-100 to-indigo-100 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full border border-purple-200 inline-flex items-center gap-1">
                                {username} {avatarEmoji}
                              </span>
                              {(item.forum?.name || item.forum_name) && (
                                <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded-full font-medium">
                                  {item.forum?.icon} {item.forum?.name || item.forum_name}
                                </span>
                              )}
                              {item.company_name && (
                                <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded-full font-medium">
                                  {item.company_name}
                                </span>
                              )}
                              {item.scope === 'global' && (
                                <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full font-medium">Global</span>
                              )}
                              {item.is_pinned && (
                                <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded-full font-medium flex items-center gap-1">
                                  <Star className="w-3 h-3" /> Pinned
                                </span>
                              )}
                              <span className="text-gray-400 font-medium">&middot;</span>
                              <span className="text-gray-500 font-medium">{getTimeAgo(item.created_at)}{item.is_edited && <span className="text-xs text-gray-400 italic ml-1">(edited)</span>}</span>
                            </div>
                            <div className="text-sm sm:text-base md:text-xl font-bold text-gray-900 mb-1.5 sm:mb-2 group-hover:text-purple-700 transition-colors leading-tight text-left break-words">
                              {item.title}
                            </div>
                            <p className="text-xs sm:text-sm md:text-base text-gray-600 mb-3 sm:mb-4 leading-relaxed line-clamp-2 break-words">{typeof item.content === 'string' ? item.content : item.content?.text || ''}</p>
                            {item.tags && item.tags.length > 0 && (
                              <div className="flex flex-wrap gap-2 mb-4">
                                {item.tags.slice(0, 3).map((tag: string) => (
                                  <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full font-medium">#{tag}</span>
                                ))}
                                {item.tags.length > 3 && (
                                  <span className="text-xs text-gray-500">+{item.tags.length - 3} more</span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="relative z-20 flex items-center justify-between flex-wrap gap-1 sm:gap-2 md:gap-4 mt-3 sm:mt-4">
                          <div className="flex items-center gap-0 sm:gap-1 md:gap-4 flex-wrap">
                            <button className="flex items-center gap-1 md:gap-2 transition-all duration-200 font-medium hover:bg-green-50 hover:scale-110 active:scale-95 px-1.5 sm:px-2 md:px-3 py-2 md:py-2 rounded-lg text-gray-500 hover:text-green-600 min-h-[44px]">
                              <span className="sr-only">Views </span>
                              <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span className="text-xs sm:text-sm">{item.engagement?.views || item.views_count || 0}</span>
                            </button>
                            <button className="flex items-center gap-1 md:gap-2 transition-all duration-200 font-medium hover:bg-red-50 hover:scale-110 active:scale-95 px-1.5 sm:px-2 md:px-3 py-2 md:py-2 rounded-lg text-gray-500 hover:text-red-500 min-h-[44px]">
                              <span className="sr-only">Heard </span>
                              <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span className="text-xs sm:text-sm">{item.reaction_counts?.heard || item.reactions?.heard || 0}</span>
                            </button>
                            <button className="flex items-center gap-1 md:gap-2 transition-all duration-200 font-medium hover:bg-blue-50 hover:scale-110 active:scale-95 px-1.5 sm:px-2 md:px-3 py-2 md:py-2 rounded-lg text-gray-500 hover:text-blue-600 min-h-[44px]">
                              <span className="sr-only">Validated </span>
                              <ClapIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span className="text-xs sm:text-sm">{item.reaction_counts?.validated || item.reactions?.validated || 0}</span>
                            </button>
                            <button className="flex items-center gap-1 md:gap-2 transition-all duration-200 font-medium hover:bg-yellow-50 hover:scale-110 active:scale-95 px-1.5 sm:px-2 md:px-3 py-2 md:py-2 rounded-lg text-gray-500 hover:text-yellow-500 min-h-[44px]">
                              <span className="sr-only">Inspired </span>
                              <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span className="text-xs sm:text-sm">{item.reaction_counts?.inspired || item.reactions?.inspired || 0}</span>
                            </button>
                            <button aria-label="Comments" className="flex items-center gap-1 md:gap-2 transition-colors font-medium px-1.5 sm:px-2 md:px-3 py-2 md:py-2 rounded-lg text-gray-500 hover:text-purple-600 hover:bg-purple-50 min-h-[44px]">
                              <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span className="text-xs sm:text-sm">{item.engagement?.comments || item.commentCount || item.comments_count || 0}</span>
                            </button>
                            <button aria-label="AI Insights" className="flex items-center gap-1 md:gap-2 transition-colors font-medium px-1.5 sm:px-2 md:px-3 py-2 md:py-2 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 min-h-[44px]" title="AI Insights">
                              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              <span className="text-xs sm:text-sm hidden sm:inline">AI Insights</span>
                            </button>
                            <button aria-label="Bookmark" className="flex items-center gap-1 md:gap-2 transition-all duration-200 font-medium hover:scale-110 active:scale-95 px-1.5 sm:px-2 md:px-3 py-2 md:py-2 rounded-lg text-gray-500 hover:text-amber-500 hover:bg-amber-50 min-h-[44px]" title="Bookmark">
                              <Bookmark className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>
                          </div>
                          <div className="text-xs md:text-sm text-gray-500 w-full md:w-auto mt-1 md:mt-0">
                            Last activity {getTimeAgo(item.last_activity_at || item.updated_at || item.created_at)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                // === COMMENT CARD ===
                if (item._type === 'comment') {
                  const commentText = item.comment_text || item.content?.text || '';
                  const topicTitle = item.title || item.content?.topic_title || 'a topic';

                  return (
                    <div
                      key={item.id || item.content_id}
                      onClick={() => navigate(`/dashboard/forums/topic/${item.topic_id}`)}
                      className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer border-l-4 border-purple-400"
                    >
                      <div className="p-3 sm:p-4">
                        <div className="flex items-start gap-2 sm:gap-3">
                          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center text-lg sm:text-xl flex-shrink-0">
                            {item.author?.avatar || '💬'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="font-semibold text-gray-900 text-sm">{resolveAuthorName(user, item.user_id, item.author?.display_name, item.author?.username)}</span>
                              <div className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-purple-50 text-purple-600">
                                <MessageCircle className="w-3 h-3" />
                                <span>Comment</span>
                              </div>
                              <span className="text-xs text-gray-400">{getTimeAgo(item.created_at)}{item.is_edited && <span className="italic ml-1">(edited)</span>}</span>
                            </div>
                            <p className="text-xs text-gray-500 mb-2">
                              Commented on <span className="font-medium text-purple-600">{topicTitle}</span>
                            </p>
                            <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">{commentText}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                // === NOOK CARD (matches NooksCard design) ===
                if (item._type === 'nook') {
                  const urgency = item.urgency || 'low';
                  const urgencyGradient = urgency === 'high' ? 'from-red-500 to-orange-500' : urgency === 'medium' ? 'from-yellow-500 to-amber-500' : 'from-blue-500 to-cyan-500';
                  const temperature = item.temperature || 'cool';
                  const TempIcon = temperature === 'hot' ? Flame : temperature === 'warm' ? Zap : Eye;
                  const tempColor = temperature === 'hot' ? 'text-red-500' : temperature === 'warm' ? 'text-yellow-500' : 'text-blue-500';

                  return (
                    <div
                      key={item.id || item.content_id}
                      onClick={() => navigate(`/dashboard/nooks/${item.nook_id || item.id}`)}
                      className="group bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1"
                    >
                      <div className={`bg-gradient-to-r ${urgencyGradient} p-1`}>
                        <div className="bg-white/95 backdrop-blur-sm p-3 sm:p-4 rounded-t-xl">
                          <div className="flex items-start justify-between mb-2 sm:mb-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                                <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
                                <span className="text-xs font-medium text-purple-600">Nook</span>
                              </div>
                              <h3 className="font-bold text-gray-900 text-base sm:text-lg mb-1 group-hover:text-purple-600 transition-colors">
                                {item.title}
                              </h3>
                              <p className="text-gray-600 text-xs sm:text-sm leading-relaxed line-clamp-2">
                                {item.description}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 ml-3 sm:ml-4">
                              <TempIcon className={`w-4 h-4 ${tempColor}`} />
                              {profileTab === 'my_posts' && (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <ContentMenu
                                    isOwner
                                    onEdit={() => setEditingActivityItem({ item, type: 'nook' })}
                                    onDelete={() => setDeletingActivityItem({ id: item.id, contentId: item.nook_id || item.id, type: 'nook' })}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                          {item.hashtags && item.hashtags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {item.hashtags.map((tag: string) => (
                                <span key={tag} className="text-xs bg-purple-100 text-purple-700 px-2.5 py-0.5 rounded-full font-medium">#{tag}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="p-3 sm:p-4">
                        <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-3">
                          <div className="text-center">
                            <div className="text-base sm:text-lg font-bold text-purple-600">{item.members_count || 0}</div>
                            <div className="text-[10px] sm:text-xs text-gray-500 font-medium">Anonymous</div>
                          </div>
                          <div className="text-center">
                            <div className="text-base sm:text-lg font-bold text-blue-600">{item.messages_count || 0}</div>
                            <div className="text-[10px] sm:text-xs text-gray-500 font-medium">Messages</div>
                          </div>
                          <div className="text-center">
                            <div className="text-base sm:text-lg font-bold text-green-600">{getNookTimeLeft(item)}</div>
                            <div className="text-[10px] sm:text-xs text-gray-500 font-medium">Remaining</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                              urgency === 'high' ? 'bg-red-100 text-red-700' : urgency === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {urgency.toUpperCase()}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                              item.scope === 'company' ? 'bg-gray-100 text-gray-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {item.scope === 'company' ? <Building className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                              {item.scope === 'company' ? 'company' : 'global'}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {getTimeAgo(item.created_at)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                // Fallback for unknown types
                return null;
              })}
            </div>
          )}
        </div>
      )}

      {activePage === 'profile' && (
        /* ==================== MY PROFILE PAGE ==================== */
        <div className="pb-6">
          {/* Hero Card with gradient banner */}
          <div className="relative overflow-hidden">
            <div className="h-24 sm:h-32 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600" />
            <div className="px-3 sm:px-4 -mt-12 sm:-mt-16 relative z-10">
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-4 md:p-6">
                <div className="flex flex-col items-center -mt-12 sm:-mt-14 mb-3 sm:mb-4">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-purple-100 via-indigo-100 to-blue-100 rounded-2xl flex items-center justify-center text-4xl sm:text-5xl shadow-xl border-4 border-white">
                    {user.avatar}
                  </div>
                </div>
                <div className="text-center">
                  {displayName && (
                    <p className="text-sm sm:text-base text-gray-500 font-medium">{displayName}</p>
                  )}
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mt-1 inline-flex items-center gap-1.5">{user.username}{user.is_company_verified && <VerifiedBadge size={24} />}</h2>
                  {user.demographics?.careerLevel && (
                    <p className="text-xs sm:text-sm text-gray-600 mt-1">{user.demographics.careerLevel}</p>
                  )}
                  <div className="flex items-center justify-center gap-2 sm:gap-3 mt-2 sm:mt-3 flex-wrap">
                    {user.demographics?.company && (
                      <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-full text-xs sm:text-sm font-medium text-purple-700">
                        <Building className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        {user.demographics.company}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 bg-green-50 border border-green-200 rounded-full text-xs sm:text-sm font-medium text-green-700">
                      <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      Anonymous
                    </span>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-gray-100">
                  {statsLoading ? (
                    <div className="col-span-3 sm:col-span-5 flex justify-center py-4">
                      <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                    </div>
                  ) : (
                    <>
                      {[
                        { value: stats.postsCreated, label: 'Posts', color: 'text-purple-600', bg: 'bg-purple-50', nav: '/dashboard/forums', tooltip: 'Total posts you\'ve created' },
                        { value: stats.commentsPosted, label: 'Comments', color: 'text-blue-600', bg: 'bg-blue-50', nav: '/dashboard/forums', tooltip: 'Total comments you\'ve posted' },
                        { value: stats.reputationScore, label: 'Reputation', color: 'text-amber-600', bg: 'bg-amber-50', nav: '', tooltip: 'Your community reputation score' },
                        { value: stats.helpfulReactions, label: 'Helpful', color: 'text-rose-600', bg: 'bg-rose-50', nav: '/dashboard/forums', tooltip: 'Reactions received on your content' },
                        { value: stats.nooksJoined, label: 'Nooks', color: 'text-teal-600', bg: 'bg-teal-50', nav: '/dashboard/nooks', tooltip: 'Nooks you\'ve joined' },
                      ].map((stat) => (
                        <div key={stat.label} className="relative group/stat">
                          <button
                            onClick={() => stat.nav && navigate(stat.nav)}
                            className={`text-center p-2 sm:p-3 rounded-xl ${stat.bg} hover:shadow-sm transition-all group min-h-[44px] w-full`}
                          >
                            <div className={`text-lg sm:text-xl font-bold ${stat.color} group-hover:scale-110 transition-transform`}>{stat.value}</div>
                            <div className="flex items-center justify-center gap-1 mt-0.5">
                              <span className="text-[10px] sm:text-xs text-gray-500 font-medium">{stat.label}</span>
                              <HelpCircle className="w-3 h-3 text-gray-400" />
                            </div>
                          </button>
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs rounded-lg px-2.5 py-1 whitespace-nowrap z-10 shadow-lg opacity-0 group-hover/stat:opacity-100 transition-opacity pointer-events-none">
                            {stat.tooltip}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Profile / Follow Tab Switcher */}
          <div className="px-3 sm:px-4 mt-4">
            <div className="grid grid-cols-2 gap-2 bg-gray-100 rounded-xl p-1">
              <button
                onClick={() => setProfileInnerTab('profile')}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all min-h-[44px] ${
                  profileInnerTab === 'profile'
                    ? 'bg-white text-purple-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <User className="w-4 h-4" />
                Profile
              </button>
              <button
                onClick={() => setProfileInnerTab('follow')}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all min-h-[44px] ${
                  profileInnerTab === 'follow'
                    ? 'bg-white text-purple-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Users className="w-4 h-4" />
                Follow
                {(followingTotal + followersTotal > 0) && (
                  <span className="text-xs bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded-full">{followingTotal + followersTotal}</span>
                )}
              </button>
            </div>
          </div>

          {/* ===== PROFILE TAB CONTENT ===== */}
          {profileInnerTab === 'profile' && (
            <div className="px-3 sm:px-4 mt-4 space-y-3 sm:space-y-4">
              {/* Badges & Achievements */}
              <div className="bg-white rounded-2xl p-4 md:p-5 border border-gray-200 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 sm:gap-2.5 text-sm sm:text-base">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-yellow-100 to-amber-100 rounded-lg flex items-center justify-center">
                    <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600" />
                  </div>
                  Badges & Achievements
                </h3>

                {badgesLoading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                  </div>
                ) : badges.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                    {badges.map((badge) => (
                      <div
                        key={badge.id}
                        className={`text-center p-3 sm:p-4 rounded-xl border transition-all hover:shadow-md ${
                          badge.earned !== false
                            ? 'bg-gradient-to-br from-yellow-50 to-amber-50 border-amber-200 hover:border-amber-300'
                            : 'bg-gray-50 border-gray-200 opacity-40 grayscale'
                        }`}
                        title={badge.description}
                      >
                        <div className="text-2xl sm:text-3xl mb-1.5 sm:mb-2">{badge.icon || '🏅'}</div>
                        <p className="text-[10px] sm:text-xs font-semibold text-gray-700">{badge.name}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 sm:py-6">
                    <div className="text-3xl sm:text-4xl mb-2 sm:mb-3">🏆</div>
                    <p className="text-sm text-gray-500 font-medium">No badges earned yet</p>
                    <p className="text-xs text-gray-400 mt-1">Keep participating to earn your first badge!</p>
                  </div>
                )}
              </div>

              {/* Company Verification */}
              {showVerificationSection && (
                <div className="bg-white rounded-2xl p-4 md:p-5 border border-gray-200 shadow-sm">
                  <h3 className="font-bold text-gray-900 mb-1 flex items-center gap-2 sm:gap-2.5 text-sm sm:text-base">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center">
                      <BadgeCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
                    </div>
                    Company Verification
                  </h3>
                  <p className="text-[10px] sm:text-xs text-gray-500 mb-4 ml-9 sm:ml-[42px]">
                    Verify you work at <span className="font-medium text-gray-700">{userCompany}</span> to get a verified badge
                  </p>

                  {verificationStatus === 'verified' ? (
                    <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-green-800">Company Verified</p>
                        <p className="text-xs text-green-600">Your {userCompany} affiliation has been verified</p>
                      </div>
                      <VerifiedBadge size={24} className="ml-auto" />
                    </div>
                  ) : verificationStatus === 'pending' ? (
                    <div className="space-y-2">
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <div className="flex items-start gap-2">
                          <Mail className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-amber-800">Verification email sent</p>
                            <p className="text-xs text-amber-600 truncate">
                              Sent to <span className="font-medium">{verificationEmail}</span>
                            </p>
                            {verificationTokenExpiry && (
                              <p className="text-xs text-amber-500 mt-0.5">
                                Code expires {new Date(verificationTokenExpiry).toLocaleString()}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={handleResendVerification}
                            disabled={verificationSending}
                            className="px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 flex-shrink-0"
                          >
                            {verificationSending && !showChangeEmail ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Mail className="w-3 h-3" />
                            )}
                            Resend
                          </button>
                        </div>
                        <form onSubmit={handleVerifyCode} className="mt-3 ml-7 flex gap-2">
                          <input
                            value={verificationCode}
                            onChange={(e) => { setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setVerificationError(''); }}
                            placeholder="6-digit code"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            aria-label="Verification code"
                            className="flex-1 min-w-0 px-3 py-1.5 text-sm tracking-widest border border-amber-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                          />
                          <button
                            type="submit"
                            disabled={verifyingCode || verificationCode.length !== 6}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5"
                          >
                            {verifyingCode && <Loader2 className="w-3 h-3 animate-spin" />}
                            Verify
                          </button>
                        </form>
                        <p className="mt-1 ml-7 text-xs text-amber-600">Enter the 6-digit code from the email.</p>
                        <button
                          type="button"
                          onClick={() => { setShowChangeEmail((v) => !v); setVerificationError(''); setNewVerificationEmail(''); }}
                          className="mt-2 ml-7 text-xs text-amber-700 underline hover:text-amber-900 transition-colors"
                        >
                          {showChangeEmail ? 'Cancel' : 'Wrong email?'}
                        </button>
                      </div>

                      {showChangeEmail && (
                        <div className="space-y-2">
                          <label className="block text-xs font-medium text-gray-700">
                            Enter your correct {userCompany} email
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="email"
                              value={newVerificationEmail}
                              onChange={(e) => { setNewVerificationEmail(e.target.value); setVerificationError(''); }}
                              placeholder={`you@${getDomainsForCompany(userCompany)[0] || 'company.com'}`}
                              className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm min-h-[44px]"
                            />
                            <button
                              type="button"
                              onClick={handleUpdateVerificationEmail}
                              disabled={verificationSending}
                              className="px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2 min-h-[44px] whitespace-nowrap"
                            >
                              {verificationSending && showChangeEmail ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Mail className="w-4 h-4" />
                              )}
                              Update & Resend
                            </button>
                          </div>
                          {verificationError && (
                            <p className="text-xs text-red-600">{verificationError}</p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : !user?.first_name || !user?.last_name ? (
                    <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <BadgeCheck className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800">
                        Please add your <span className="font-medium">first and last name</span> in your profile before verifying your company affiliation.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Your {userCompany} email address
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="email"
                            value={verificationEmail}
                            onChange={(e) => { setVerificationEmail(e.target.value); setVerificationError(''); }}
                            placeholder={`you@${getDomainsForCompany(userCompany)[0] || 'company.com'}`}
                            className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm min-h-[44px]"
                          />
                          <button
                            type="button"
                            onClick={handleSendVerification}
                            disabled={verificationSending}
                            className="px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2 min-h-[44px]"
                          >
                            {verificationSending ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Mail className="w-4 h-4" />
                            )}
                            Verify
                          </button>
                        </div>
                        {verificationError && (
                          <p className="text-xs text-red-600 mt-1">{verificationError}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Your Impact */}
              <div className="bg-white rounded-2xl p-4 md:p-5 border border-gray-200 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 sm:gap-2.5 text-sm sm:text-base">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-green-100 to-emerald-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600" />
                  </div>
                  Your Impact
                </h3>

                <div className="space-y-2">
                  {[
                    { label: 'Forum Posts', value: stats.postsCreated, icon: MessageCircle, color: 'text-blue-600', bg: 'bg-blue-50', nav: '/dashboard/forums', tooltip: 'Total posts you\'ve created' },
                    { label: 'Comments Posted', value: stats.commentsPosted, icon: MessageSquare, color: 'text-green-600', bg: 'bg-green-50', nav: '/dashboard/forums', tooltip: 'Total comments you\'ve posted' },
                    { label: 'Helpful Reactions', value: stats.helpfulReactions, icon: Heart, color: 'text-rose-500', bg: 'bg-rose-50', nav: '/dashboard/forums', tooltip: 'Reactions received on your content' },
                    { label: 'Reputation Score', value: stats.reputationScore, icon: Star, color: 'text-amber-500', bg: 'bg-amber-50', nav: '', tooltip: 'Your community reputation score' },
                    { label: 'Nooks Participated', value: stats.nooksJoined, icon: Zap, color: 'text-purple-600', bg: 'bg-purple-50', nav: '/dashboard/nooks', tooltip: 'Nooks you\'ve joined' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        onClick={() => item.nav && navigate(item.nav)}
                        className="w-full flex items-center justify-between p-2.5 sm:p-3 rounded-xl hover:bg-gray-50 transition-colors group min-h-[44px]"
                      >
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className={`w-8 h-8 sm:w-9 sm:h-9 ${item.bg} rounded-lg flex items-center justify-center shrink-0`}>
                            <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${item.color}`} />
                          </div>
                          <span className="text-xs sm:text-sm text-gray-700 font-medium">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <span className={`text-base sm:text-lg font-bold ${item.color}`}>{item.value}</span>
                          {item.nav
                            ? <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-400 group-hover:translate-x-0.5 transition-all" />
                            : <span className="w-4 h-4 shrink-0" />
                          }
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Communities */}
              <div className="bg-white rounded-2xl p-4 md:p-5 border border-gray-200 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 sm:gap-2.5 text-sm sm:text-base">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center">
                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
                  </div>
                  Your Communities
                </h3>

                <div className="space-y-2">
                  {user.demographics?.company && (
                    <button
                      onClick={() => navigate('/dashboard/forums')}
                      className="w-full flex items-center gap-2.5 sm:gap-3 p-3 sm:p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl hover:shadow-md transition-all border border-blue-100 group min-h-[44px]"
                    >
                      <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-sm shrink-0">
                        <span className="text-white font-bold text-xs sm:text-sm">
                          {user.demographics?.company.substring(0, 2).toUpperCase()}
                        </span>
                      </div>
                      <div className="text-left flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-xs sm:text-sm truncate">{user.demographics?.company}</p>
                        <p className="text-[10px] sm:text-xs text-gray-500">Company Forum</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  )}

                  {user.demographics?.affinityTags && user.demographics.affinityTags.length > 0 && (
                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mt-2 mb-1">Affinity Groups</p>
                  )}
                  {user.demographics?.affinityTags?.map((tag) => {
                    const groupNames: { [key: string]: string } = {
                      'black-professionals': 'Black Professionals',
                      'latino-leaders': 'Latino Leaders',
                      'lgbtq-finance': 'LGBTQ+ in Finance',
                      'asian-entrepreneurs': 'Asian Entrepreneurs',
                      'women-leadership': 'Women in Leadership',
                      'first-gen-college': 'First-Gen College Grads',
                      'working-parents': 'Working Parents',
                      'military-veterans': 'Military Veterans',
                      'disabled-professionals': 'Disabled Professionals',
                      'immigrant-professionals': 'Immigrant Professionals',
                      'allies-advocates': 'Allies & Advocates'
                    };

                    return (
                      <button
                        key={tag}
                        onClick={() => navigate('/dashboard/forums')}
                        className="w-full flex items-center gap-2.5 sm:gap-3 p-3 sm:p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl hover:shadow-md transition-all border border-purple-100 group min-h-[44px]"
                      >
                        <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-sm shrink-0">
                          <span className="text-white text-base sm:text-lg">💜</span>
                        </div>
                        <div className="text-left flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 text-xs sm:text-sm truncate">{groupNames[tag] || tag}</p>
                          <p className="text-[10px] sm:text-xs text-gray-500">Affinity Group</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Demographics section removed */}

              {/* Safety & Support */}
              <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl p-4 md:p-5 border border-red-200 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2 sm:gap-2.5 text-sm sm:text-base">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 bg-gradient-to-br from-red-100 to-orange-100 rounded-lg flex items-center justify-center">
                    <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600" />
                  </div>
                  Safety & Support
                </h3>

                <div className="space-y-2">
                  <button
                    onClick={() => navigate('/dashboard/my-cases')}
                    className="w-full flex items-center gap-2.5 sm:gap-3 p-3 sm:p-4 bg-white/80 rounded-xl hover:bg-white transition-colors group min-h-[44px]"
                  >
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                      <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <div className="text-xs sm:text-sm text-gray-900 font-semibold">My Cases</div>
                      <div className="text-[10px] sm:text-xs text-gray-500">Track your harassment reports</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>

                  <button
                    onClick={() => navigate('/report-harassment')}
                    className="w-full flex items-center gap-2.5 sm:gap-3 p-3 sm:p-4 bg-white/80 rounded-xl hover:bg-white transition-colors group min-h-[44px]"
                  >
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-orange-100 rounded-lg flex items-center justify-center shrink-0">
                      <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-600" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <div className="text-xs sm:text-sm text-gray-900 font-semibold">Report Harassment</div>
                      <div className="text-[10px] sm:text-xs text-gray-500">Anonymous reporting system</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>

                  <button
                    onClick={() => navigate('/crisis-resources')}
                    className="w-full flex items-center gap-2.5 sm:gap-3 p-3 sm:p-4 bg-white/80 rounded-xl hover:bg-white transition-colors group min-h-[44px]"
                  >
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-rose-100 rounded-lg flex items-center justify-center shrink-0">
                      <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <div className="text-xs sm:text-sm text-gray-900 font-semibold">Crisis Resources</div>
                      <div className="text-[10px] sm:text-xs text-gray-500">Mental health and career support</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===== FOLLOW TAB CONTENT ===== */}
          {profileInnerTab === 'follow' && (
            <div className="px-3 sm:px-4 mt-4">
              {/* Following / Followers Sub-tabs */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  onClick={() => setFollowSubTab('following')}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 p-3 rounded-xl border transition-all text-xs sm:text-sm font-medium min-h-[44px] ${
                    followSubTab === 'following'
                      ? 'bg-purple-50 border-purple-200 text-purple-700'
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  Following
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${followSubTab === 'following' ? 'bg-purple-200 text-purple-700' : 'bg-gray-200 text-gray-500'}`}>{followingTotal}</span>
                </button>
                <button
                  onClick={() => setFollowSubTab('followers')}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 p-3 rounded-xl border transition-all text-xs sm:text-sm font-medium min-h-[44px] ${
                    followSubTab === 'followers'
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Followers
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${followSubTab === 'followers' ? 'bg-blue-200 text-blue-700' : 'bg-gray-200 text-gray-500'}`}>{followersTotal}</span>
                </button>
              </div>

              {followLoading ? (
                <FollowListSkeleton />
              ) : followSubTab === 'following' ? (
                /* === FOLLOWING LIST === */
                following.length > 0 ? (
                  <div className="space-y-2">
                    {following.map((person) => {
                      const personId = person.followed_id || person.id || person.user_id;
                      const profile = person.followed_user || person.user || person;
                      const name = profile.display_name || profile.username || 'Anonymous';
                      const avatar = profile.avatar || name[0]?.toUpperCase() || '?';

                      return (
                        <div
                          key={personId}
                          className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5 hover:bg-gray-100 transition-colors"
                        >
                          <button
                            onClick={() => navigate(`/dashboard/profile/${personId}`)}
                            className="w-10 h-10 bg-gradient-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center text-lg flex-shrink-0 hover:scale-105 transition-transform"
                          >
                            {avatar}
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => navigate(`/dashboard/profile/${personId}`)}
                              className="font-semibold text-gray-900 text-sm hover:text-purple-600 text-left truncate block"
                            >
                              {name}
                            </button>
                            <p className="text-xs text-gray-400">
                              @{profile.username || name}{(person.followed_at || person.followedAt || person.created_at) ? ` · Followed ${new Date(person.followed_at || person.followedAt || person.created_at).toLocaleDateString()}` : ''}
                            </p>
                          </div>
                          <button
                            onClick={() => handleUnfollow(personId)}
                            className="px-3 py-1.5 text-xs font-semibold text-purple-600 border border-gray-200 rounded-lg hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors shrink-0"
                          >
                            Unfollow
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-12 text-center">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                      <UserPlus className="w-6 h-6 sm:w-8 sm:h-8 text-purple-300" />
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Not following anyone yet</h3>
                    <p className="text-gray-500 text-xs sm:text-sm mb-4">Follow mentors and peers to stay connected.</p>
                    <button
                      onClick={() => navigate('/dashboard/find-mentorship')}
                      className="px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 transition-colors min-h-[44px]"
                    >
                      Find People
                    </button>
                  </div>
                )
              ) : (
                /* === FOLLOWERS LIST === */
                followers.length > 0 ? (
                  <div className="space-y-2">
                    {followers.map((person) => {
                      const personId = person.follower_id || person.id || person.user_id;
                      const profile = person.follower_user || person.user || person;
                      const name = profile.display_name || profile.username || 'Anonymous';
                      const avatar = profile.avatar || name[0]?.toUpperCase() || '?';

                      return (
                        <div
                          key={personId}
                          className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5 hover:bg-gray-100 transition-colors"
                        >
                          <button
                            onClick={() => navigate(`/dashboard/profile/${personId}`)}
                            className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center text-lg flex-shrink-0 hover:scale-105 transition-transform"
                          >
                            {avatar}
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => navigate(`/dashboard/profile/${personId}`)}
                              className="font-semibold text-gray-900 text-sm hover:text-purple-600 text-left truncate block"
                            >
                              {name}
                            </button>
                            <p className="text-xs text-gray-400">
                              @{profile.username || name}{(person.followed_at || person.followedAt || person.created_at) ? ` · Followed ${new Date(person.followed_at || person.followedAt || person.created_at).toLocaleDateString()}` : ''}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-12 text-center">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                      <Users className="w-6 h-6 sm:w-8 sm:h-8 text-blue-300" />
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">No followers yet</h3>
                    <p className="text-gray-500 text-xs sm:text-sm">Engage with the community to gain followers.</p>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      {activePage === 'settings' && (
        /* ==================== SETTINGS PAGE ==================== */
        <div className="px-3 sm:px-4 py-3 sm:py-4 space-y-3 sm:space-y-4">
          {settingsLoading ? (
            <SettingsSkeleton />
          ) : (
            <>
              {/* Privacy Section */}
              <div className="bg-white rounded-xl p-4 md:p-6 border border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm sm:text-base">
                  <Shield className="w-4 h-4" />
                  Privacy & Safety
                </h3>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">Anonymous Mode</p>
                      <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5">Anonymous by default to all.</p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 bg-green-100 text-green-700 text-[10px] sm:text-xs font-medium rounded-full">
                      <Shield className="w-3 h-3" />
                      Always On
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">Allow Messages</p>
                      <p className="text-[10px] sm:text-xs text-gray-500">Let others send you direct messages</p>
                    </div>
                    <Toggle enabled={privacySettings.allowMessagesFrom !== 'no_one'} onToggle={() => handlePrivacyToggle('allowMessagesFrom', privacySettings.allowMessagesFrom === 'no_one' ? 'everyone' : 'no_one')} label="Toggle allow messages" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">Show Company</p>
                      <p className="text-[10px] sm:text-xs text-gray-500">Show your company on your profile</p>
                    </div>
                    <Toggle enabled={privacySettings.showCompany} onToggle={() => handlePrivacyToggle('showCompany', !privacySettings.showCompany)} label="Toggle show company" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">Show Activity</p>
                      <p className="text-[10px] sm:text-xs text-gray-500">Let others see your activity history</p>
                    </div>
                    <Toggle enabled={privacySettings.showActivity} onToggle={() => handlePrivacyToggle('showActivity', !privacySettings.showActivity)} label="Toggle show activity" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">Show Email</p>
                      <p className="text-[10px] sm:text-xs text-gray-500">Display your email on your profile</p>
                    </div>
                    <Toggle enabled={privacySettings.showEmail} onToggle={() => handlePrivacyToggle('showEmail', !privacySettings.showEmail)} label="Toggle show email" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">Show Location</p>
                      <p className="text-[10px] sm:text-xs text-gray-500">Display your location on your profile</p>
                    </div>
                    <Toggle enabled={privacySettings.showLocation} onToggle={() => handlePrivacyToggle('showLocation', !privacySettings.showLocation)} label="Toggle show location" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">Show Connections</p>
                      <p className="text-[10px] sm:text-xs text-gray-500">Let others see your connections list</p>
                    </div>
                    <Toggle enabled={privacySettings.showConnections} onToggle={() => handlePrivacyToggle('showConnections', !privacySettings.showConnections)} label="Toggle show connections" />
                  </div>
                </div>
              </div>

              {/* Notifications */}
              <div className="bg-white rounded-xl p-4 md:p-6 border border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-3 text-sm sm:text-base">Notifications</h3>
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between gap-2 sm:gap-3 min-h-[44px]">
                    <p className="font-medium text-gray-900 text-xs sm:text-sm">New Messages</p>
                    <Toggle enabled={notificationSettings.pushNotifications} onToggle={() => handleNotificationToggle('pushNotifications')} label="Toggle new message notifications" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3 min-h-[44px]">
                    <p className="font-medium text-gray-900 text-xs sm:text-sm">Forum Activity</p>
                    <Toggle enabled={notificationSettings.notifyOnComment} onToggle={() => handleNotificationToggle('notifyOnComment')} label="Toggle forum activity notifications" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3 min-h-[44px]">
                    <p className="font-medium text-gray-900 text-xs sm:text-sm">Direct Messages</p>
                    <Toggle enabled={notificationSettings.notifyOnMessage} onToggle={() => handleNotificationToggle('notifyOnMessage')} label="Toggle message notifications" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3 min-h-[44px]">
                    <p className="font-medium text-gray-900 text-xs sm:text-sm">Email Notifications</p>
                    <Toggle enabled={notificationSettings.emailNotifications} onToggle={() => handleNotificationToggle('emailNotifications')} label="Toggle email notifications" />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 min-h-[44px]">
                    <div>
                      <p className="font-medium text-gray-900 text-xs sm:text-sm">Digest Email</p>
                      <p className="text-xs text-gray-500">Top conversations picked for you</p>
                    </div>
                    <div role="radiogroup" aria-label="Digest email frequency" className="flex gap-1.5">
                      {([['daily', 'Daily'], ['weekly', 'Weekly'], ['never', 'Off']] as const).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={notificationSettings.digestFrequency === value}
                          disabled={!notificationSettings.emailNotifications}
                          onClick={() => handleDigestFrequency(value)}
                          className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs sm:text-sm font-medium border transition-colors disabled:opacity-50 ${notificationSettings.digestFrequency === value ? 'bg-purple-600 text-white border-purple-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3 min-h-[44px]">
                    <p className="font-medium text-gray-900 text-xs sm:text-sm">New Followers</p>
                    <Toggle enabled={notificationSettings.notifyOnFollow} onToggle={() => handleNotificationToggle('notifyOnFollow')} label="Toggle follower notifications" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3 min-h-[44px]">
                    <p className="font-medium text-gray-900 text-xs sm:text-sm">Mentions</p>
                    <Toggle enabled={notificationSettings.notifyOnMention} onToggle={() => handleNotificationToggle('notifyOnMention')} label="Toggle mention notifications" />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:gap-3 min-h-[44px]">
                    <p className="font-medium text-gray-900 text-xs sm:text-sm">Connection Requests</p>
                    <Toggle enabled={notificationSettings.notifyOnConnectionRequest} onToggle={() => handleNotificationToggle('notifyOnConnectionRequest')} label="Toggle connection request notifications" />
                  </div>
                </div>
              </div>

              {/* Restricted Users */}
              <div className="bg-white rounded-xl p-4 md:p-6 border border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm sm:text-base">
                  <ShieldOff className="w-4 h-4" />
                  Restricted Users
                </h3>
                {blockedUsers.length === 0 ? (
                  <p className="text-xs sm:text-sm text-gray-400">No restricted users. Users you restrict will appear here.</p>
                ) : (
                  <div className="space-y-2">
                    {blockedUsers.map((bu: any) => (
                      <div key={bu.userId || bu.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-purple-600">
                            {(bu.avatar || (bu.display_name || bu.username || '?').charAt(0).toUpperCase())}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{bu.display_name || bu.username || 'Unknown'}</p>
                            {bu.username && <p className="text-xs text-gray-400">@{bu.username}</p>}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const { UnblockUser } = await import('../../../../api/profileApis');
                              await UnblockUser(bu.userId || bu.id);
                              setBlockedUsers((prev: any[]) => prev.filter((u: any) => (u.userId || u.id) !== (bu.userId || bu.id)));
                              showToast('User unrestricted', 'success');
                            } catch {
                              showToast('Failed to unrestrict', 'error');
                            }
                          }}
                          className="text-xs font-medium text-purple-600 hover:text-purple-700 px-3 py-1.5 border border-purple-200 rounded-lg hover:bg-purple-50 transition-colors"
                        >
                          Unrestrict
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Account Actions */}
              <div className="bg-white rounded-xl p-4 md:p-6 border border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-3 text-sm sm:text-base">Account</h3>
                <div className="space-y-2">
                  <div className="p-3 border border-gray-200 rounded-lg">
                    <button
                      onClick={() => setShowEditProfilePanel(true)}
                      className="w-full flex items-center justify-between min-h-[44px] hover:bg-gray-50 rounded-lg transition-colors px-1"
                    >
                      <div className="flex items-center gap-2">
                        <Edit3 className="w-4 h-4 text-blue-600" />
                        <span className="text-xs sm:text-sm font-medium text-gray-700">Edit My Profile</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>
                  </div>

                  <button onClick={() => navigate('/change-password')} className="w-full text-left p-3 hover:bg-gray-50 rounded-lg transition-colors min-h-[44px]">
                    <div className="flex items-center gap-2">
                      <Key className="w-4 h-4 text-gray-500" />
                      <span className="text-xs sm:text-sm text-gray-700">Change Password</span>
                    </div>
                  </button>

                  {showPauseConfirm ? (
                    <div className="p-3 border border-yellow-200 rounded-lg bg-yellow-50 space-y-2">
                      <p className="text-xs sm:text-sm text-yellow-800 font-medium">Pause your account?</p>
                      <p className="text-[10px] sm:text-xs text-yellow-700">You can reactivate by logging back in.</p>
                      <textarea value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-500 outline-none resize-none" placeholder="Reason for pausing (optional)" />
                      <div className="flex gap-2">
                        <button onClick={handlePauseAccount} disabled={pausingAccount} className="flex items-center gap-1 px-3 py-2 bg-yellow-600 text-white rounded-lg text-xs hover:bg-yellow-700 transition-colors disabled:opacity-50 min-h-[44px]">
                          {pausingAccount && <Loader2 className="w-3 h-3 animate-spin" />}
                          {pausingAccount ? 'Pausing...' : 'Confirm Pause'}
                        </button>
                        <button onClick={() => { setShowPauseConfirm(false); setPauseReason(''); }} className="px-3 py-2 border border-gray-300 rounded-lg text-xs text-gray-600 hover:bg-gray-50 min-h-[44px]">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowPauseConfirm(true)} className="w-full text-left p-3 hover:bg-yellow-50 rounded-lg transition-colors min-h-[44px]">
                      <div className="flex items-center gap-2">
                        <Pause className="w-4 h-4 text-yellow-600" />
                        <span className="text-xs sm:text-sm text-gray-700">Pause Account</span>
                      </div>
                    </button>
                  )}

                  <button onClick={() => navigate('/export-data')} className="w-full text-left p-3 hover:bg-gray-50 rounded-lg transition-colors min-h-[44px]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm text-gray-700">Export My Data</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </div>
                  </button>

                  <button onClick={() => navigate('/community-guidelines')} className="w-full text-left p-3 hover:bg-gray-50 rounded-lg transition-colors min-h-[44px]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm text-gray-700">Community Guidelines</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </div>
                  </button>

                  {showDeleteConfirm ? (
                    <div className="p-3 border border-red-200 rounded-lg bg-red-50 space-y-2">
                      <p className="text-xs sm:text-sm text-red-800 font-medium">Permanently delete your account?</p>
                      <p className="text-[10px] sm:text-xs text-red-700">This action cannot be undone. All your data will be removed.</p>
                      <textarea value={deleteReason} onChange={(e) => setDeleteReason(e.target.value)} rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 outline-none resize-none" placeholder="Reason for leaving (optional)" />
                      <div className="flex gap-2">
                        <button onClick={handleDeleteAccount} disabled={deletingAccount} className="flex items-center gap-1 px-3 py-2 bg-red-600 text-white rounded-lg text-xs hover:bg-red-700 transition-colors disabled:opacity-50 min-h-[44px]">
                          {deletingAccount && <Loader2 className="w-3 h-3 animate-spin" />}
                          {deletingAccount ? 'Deleting...' : 'Delete Forever'}
                        </button>
                        <button onClick={() => { setShowDeleteConfirm(false); setDeleteReason(''); }} className="px-3 py-2 border border-gray-300 rounded-lg text-xs text-gray-600 hover:bg-gray-50 min-h-[44px]">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowDeleteConfirm(true)} className="w-full text-left p-3 hover:bg-red-50 rounded-lg transition-colors text-red-600 min-h-[44px]">
                      <div className="flex items-center gap-2">
                        <Trash2 className="w-4 h-4" />
                        <span className="text-xs sm:text-sm">Delete Account</span>
                      </div>
                    </button>
                  )}

                  <button onClick={logout} className="w-full text-left p-3 hover:bg-red-50 rounded-lg transition-colors text-red-600 min-h-[44px]">
                    <div className="flex items-center gap-2">
                      <LogOut className="w-4 h-4" />
                      <span className="text-xs sm:text-sm">Sign Out</span>
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Edit Profile Panel */}
      {showEditProfilePanel && (
        <EditProfilePanel onClose={() => setShowEditProfilePanel(false)} />
      )}

      {editingActivityItem && (
        <EditContentModal
          isOpen={!!editingActivityItem}
          onClose={() => setEditingActivityItem(null)}
          onSuccess={handleEditActivitySuccess}
          contentType={editingActivityItem.type}
          item={editingActivityItem.item}
        />
      )}

      <ConfirmModal
        isOpen={!!deletingActivityItem}
        title={`Delete ${deletingActivityItem?.type === 'post' ? 'Post' : deletingActivityItem?.type === 'topic' ? 'Topic' : 'Nook'}`}
        message={
          deletingActivityItem?.type === 'nook'
            ? 'Delete this nook? All messages will also be deleted. This cannot be undone.'
            : `Delete this ${deletingActivityItem?.type || 'content'}? All comments and replies will also be deleted. This cannot be undone.`
        }
        confirmLabel="Delete"
        loading={deleteActivityLoading}
        onConfirm={handleDeleteActivityItem}
        onCancel={() => setDeletingActivityItem(null)}
      />
    </div>
  );
}
