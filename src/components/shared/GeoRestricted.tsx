import { Link } from "react-router-dom";
import { Globe } from "lucide-react";

// Shown in place of a section the member's region can't use yet (admin geofencing).
export function GeoRestricted({ title }: { title?: string }) {
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full text-center bg-white/90 rounded-2xl border border-gray-200 shadow-sm p-8">
        <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-purple-50 flex items-center justify-center">
          <Globe className="w-7 h-7 text-purple-600" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">
          {title ? `${title} isn't available in your region yet` : "Not available in your region yet"}
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          We're opening Affinity Echo one region at a time. This part of the app isn't open where you
          are right now, but everything else is.
        </p>
        <Link
          to="/dashboard/feeds"
          className="mt-6 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-semibold min-h-[44px]"
        >
          Back to your feed
        </Link>
      </div>
    </main>
  );
}
