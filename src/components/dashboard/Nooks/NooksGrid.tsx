import React, { useEffect, useState } from "react";
import { Plus, Zap } from "lucide-react";
import { NookCard } from "./NooksCard";
import { NooksGridSkeleton } from "../../../Helper/SkeletonLoader";

// Deals items into columns left to right (1st, 2nd, 3rd across, then the 4th under the 1st...).
export function masonryColumns<T>(items: T[], count: number): T[][] {
  const columns: T[][] = Array.from({ length: Math.max(1, count) }, () => []);
  items.forEach((item, i) => columns[i % columns.length].push(item));
  return columns;
}

// Columns for the screen width: one on phones, two from 640px (sm), up to `max` from 1024px (lg).
function useColumnCount(max: number): number {
  const pick = () => {
    if (typeof window === "undefined") return 1;
    const w = window.innerWidth;
    return w >= 1024 ? max : w >= 640 ? Math.min(2, max) : 1;
  };
  const [count, setCount] = useState(pick);
  useEffect(() => {
    const update = () => setCount(pick());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [max]);
  return count;
}

interface NooksGridProps {
  nooks: Record<string, unknown>[];
  viewMode: "grid" | "all";
  totalCount: number;
  onNookClick: (id: string) => void;
  onCreateClick: () => void;
  onViewModeChange: (mode: "grid" | "all") => void;
  onResetFilters: () => void;
  onBookmarkNook?: (id: string, e: React.MouseEvent) => void;
  loading?: boolean;
}

export function NooksGrid({
  nooks,
  viewMode,
  totalCount,
  onNookClick,
  onCreateClick,
  onViewModeChange,
  onResetFilters,
  onBookmarkNook,
  loading,
}: NooksGridProps) {
  const columns = useColumnCount(viewMode === "all" ? 3 : 2);

  // Show skeleton on initial load
  if (loading) {
    return (
      <NooksGridSkeleton
        viewMode={viewMode}
        count={viewMode === "grid" ? 4 : 8}
      />
    );
  }

  return (
    <div className="mb-6 md:mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 md:mb-6">
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
            {viewMode === "grid"
              ? "Active Conversations"
              : `All Nooks (${totalCount})`}
          </h2>
          {viewMode === "grid" && totalCount > 4 && (
            <button
              onClick={() => onViewModeChange("all")}
              className="text-purple-600 hover:text-purple-700 font-medium text-xs sm:text-sm bg-purple-50 px-3 py-1.5 min-h-[44px] sm:min-h-0 sm:py-1 rounded-full hover:bg-purple-100 transition-colors"
            >
              View All ({totalCount})
            </button>
          )}
          {viewMode === "all" && (
            <button
              onClick={() => onViewModeChange("grid")}
              className="text-gray-600 hover:text-gray-700 font-medium text-xs sm:text-sm bg-gray-100 px-3 py-1.5 min-h-[44px] sm:min-h-0 sm:py-1 rounded-full hover:bg-gray-200 transition-colors"
            >
              Back to Grid
            </button>
          )}
        </div>
        <button
          onClick={onCreateClick}
          className="flex items-center justify-center gap-2 px-4 sm:px-6 py-3 min-h-[44px] bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-2xl hover:from-purple-700 hover:to-indigo-700 transition-all font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 text-sm sm:text-base w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          Create Nook
        </button>
      </div>

      {/* Masonry: each card keeps its own height and the next one in its column sits right under
          it. Cards are dealt left to right, so the newest still read across the top. */}
      <div className="flex items-start gap-3 md:gap-6" data-testid="nooks-masonry">
        {masonryColumns(nooks, columns).map((column, i) => (
          <div key={i} className="flex-1 min-w-0 flex flex-col gap-3 md:gap-6">
            {column.map((nook) => (
              <NookCard key={nook.id as string} nook={nook} onClick={onNookClick} onBookmark={onBookmarkNook} />
            ))}
          </div>
        ))}
      </div>

      {/* No Results Message */}
      {!loading && nooks.length === 0 && (
        <div className="text-center py-8 md:py-12 bg-white rounded-2xl border border-gray-200 px-4">
          <Zap className="w-10 h-10 md:w-12 md:h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-medium text-gray-500 mb-1 text-sm md:text-base">
            No nooks match your filters
          </h3>
          <p className="text-xs md:text-sm text-gray-400 mb-4">
            Try adjusting your filter criteria
          </p>
          <button
            onClick={onResetFilters}
            className="px-4 py-2.5 min-h-[44px] bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}
