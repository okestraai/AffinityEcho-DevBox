// src/components/forums/company/CompanyMode.tsx - COMPLETE
import { ArrowLeft, Search } from "lucide-react";
import { CreateTopicModal } from "../../Modals/ForumModals/CreateTopicModal";
import { TopicDetailModal } from "../../Modals/ForumModals/TopicDetailModal";
import { UserProfileModal } from "../../Modals/UserProfileModal";
import { formatLastActivity } from "../../../utils/forumUtils";
import { GLOBAL_BADGE, STUDENTS_SPACE } from "../../../constants/spaces";

interface CompanyModeProps {
  currentUser: { id?: string } | null;
  selectedCompany: string;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  showCreateModal: boolean;
  setShowCreateModal: (show: boolean) => void;
  showTopicDetail: boolean;
  setShowTopicDetail: (show: boolean) => void;
  showUserProfile: boolean;
  setShowUserProfile: (show: boolean) => void;
  selectedUserProfile: unknown;
  selectedTopic: unknown;
  handleUserClick: (userId: string) => void;
  handleBackToOverview: () => void;
  foundationForums: { id: string; name: string; icon: string; description: string; lastActivity?: string; last_activity?: string; metrics?: { topicCount?: number; memberCount?: number }; originalTopicCount?: number; originalMemberCount?: number }[];
  localMetrics: { totalMembers?: number } | null;
  userCompany: { actualCompanyName?: string } | null;
  featuredForums?: { id: string; name: string; icon?: string; description?: string }[];
  handleForumSelect: (forumId: string) => void;
  handleTopicCreated?: () => void;
  handleFollow?: () => void;
  handleUnfollow?: () => void;
  handleChat?: (userId: string) => void;
}

export function CompanyMode(props: CompanyModeProps) {
  const {
    currentUser,
    selectedCompany,
    searchTerm,
    setSearchTerm,
    showCreateModal,
    setShowCreateModal,
    showTopicDetail,
    setShowTopicDetail,
    showUserProfile,
    setShowUserProfile,
    selectedUserProfile,
    selectedTopic,
    handleUserClick,
    handleBackToOverview,
    foundationForums,
    localMetrics,
    userCompany,
  } = props;

  const { featuredForums = [] } = props;
  const isStudents = selectedCompany === STUDENTS_SPACE;
  const displayTitle =
    selectedCompany === "Others"
      ? `Others (${userCompany?.actualCompanyName})`
      : isStudents
        ? "Students"
        : selectedCompany;

  return (
    <div className="max-w-6xl mx-auto">
      {/* Company Header */}
      <header className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg border border-gray-200/50 p-4 md:p-6 lg:p-8 mb-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={handleBackToOverview}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg">
            {selectedCompany === "Others"
              ? "OT"
              : selectedCompany?.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{displayTitle}</h1>
            <p className="text-gray-600">
              {isStudents
                ? "Only students can see this space"
                : `${localMetrics?.totalMembers || 0} anonymous members`}
            </p>
          </div>
        </div>
        <div className="relative group">
          <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-400 group-focus-within:text-purple-500 transition-colors" />
          <input
            type="text"
            placeholder={`Search ${selectedCompany} forums...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-16 pr-6 py-4 bg-gray-50/80 backdrop-blur-sm rounded-2xl focus:ring-4 focus:ring-purple-500/20 focus:bg-white outline-none transition-all border-2 border-gray-200 focus:border-purple-500 text-gray-900 placeholder-gray-500 font-medium hover:border-gray-300 text-lg"
          />
        </div>
      </header>

      {/* Company Forums Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {foundationForums.map((forum) => (
          <button
            key={forum.id}
            onClick={() => props.handleForumSelect(forum.id)}
            className="text-left bg-white/90 backdrop-blur-sm rounded-2xl p-4 md:p-6 border border-gray-200 hover:border-purple-300 hover:shadow-lg transition-all group flex flex-col"
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl">{forum.icon}</span>
              <h3 className="text-xl font-bold text-gray-900 group-hover:text-purple-600 transition-colors">
                {forum.name}
              </h3>
            </div>
            <p className="text-gray-600 mb-4 leading-relaxed line-clamp-2 h-12">
              {forum.description}
            </p>

            <div className="grid grid-cols-3 gap-3 mb-4 mt-auto">
              <div className="text-center p-2 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-lg font-bold text-blue-600">
                  {forum.metrics?.topicCount || forum.originalTopicCount || 0}
                </div>
                <div className="text-xs text-blue-700 font-medium">Topics</div>
              </div>
              <div className="text-center p-2 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-lg font-bold text-purple-600">
                  {forum.metrics?.memberCount || forum.originalMemberCount || 0}
                </div>
                <div className="text-xs text-purple-700 font-medium">
                  Members
                </div>
              </div>
              <div className="text-center p-2 bg-green-50 rounded-lg border border-green-200">
                <div className="text-xs font-bold text-green-600">
                  {formatLastActivity(
                    forum.lastActivity || forum.last_activity
                  )}
                </div>
                <div className="text-xs text-green-700 font-medium">Last</div>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <span className="text-sm text-purple-600 font-medium group-hover:text-purple-700 transition-colors">
                View Forum
              </span>
            </div>
          </button>
        ))}
      </div>

      {foundationForums.length === 0 && (
        <div className="text-center py-8 md:py-12">
          <p className="text-gray-500 text-lg">
            No forums available for this company
          </p>
        </div>
      )}

      {featuredForums.length > 0 && (
        <section className="mt-10" aria-labelledby="from-global-heading">
          <h2 id="from-global-heading" className="text-lg font-bold text-gray-900">
            From Global
          </h2>
          <p className="text-sm text-gray-500 mb-4">{GLOBAL_BADGE}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredForums.map((forum) => (
              <button
                key={forum.id}
                onClick={() => props.handleForumSelect(forum.id)}
                className="text-left bg-white/90 rounded-2xl p-4 border border-blue-200 hover:border-blue-400 hover:shadow-lg transition-all group min-h-[44px]"
              >
                <span className="flex items-center gap-3">
                  <span className="text-2xl">{forum.icon}</span>
                  <span className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {forum.name}
                  </span>
                </span>
                <span className="mt-2 inline-block text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5">
                  Global
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <CreateTopicModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onTopicCreated={props.handleTopicCreated}
        forumName={selectedCompany}
        companyId={selectedCompany}
        space={selectedCompany}
      />
      <TopicDetailModal
        isOpen={showTopicDetail}
        onClose={() => setShowTopicDetail(false)}
        topic={selectedTopic}
        onUserClick={handleUserClick}
      />
      <UserProfileModal
        isOpen={showUserProfile}
        onClose={() => setShowUserProfile(false)}
        profile={selectedUserProfile}
        onFollow={props.handleFollow}
        onUnfollow={props.handleUnfollow}
        onChat={props.handleChat}
        currentUserId={currentUser?.id}
      />
    </div>
  );
}
