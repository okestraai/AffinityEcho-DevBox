import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Heart, Phone, MessageCircle, ExternalLink, Loader2 } from 'lucide-react';
import { GetCrisisResources } from '../../../../api/profileApis';

interface CrisisResource {
  name: string;
  description?: string;
  phone?: string;
  text?: string;
  website?: string;
  available?: string;
  tips?: string[];
}

interface CrisisCategory {
  id: string;
  title: string;
  resources: CrisisResource[];
}

export interface CrisisData {
  emergency: { title: string; description: string; number: string | null; available?: string };
  categories: CrisisCategory[];
  disclaimer?: string;
}

// Shown when the resources can't be loaded, so nobody is left with US-only numbers abroad.
export const FALLBACK_RESOURCES: CrisisData = {
  emergency: {
    title: 'Emergency Services',
    description: 'If you are in immediate danger, call your local emergency number',
    number: null,
  },
  categories: [
    {
      id: 'mental-health',
      title: 'Mental Health Support',
      resources: [
        {
          name: 'Find A Helpline',
          description: 'Free, confidential helplines in your country, by phone, text or chat',
          website: 'https://findahelpline.com',
        },
        {
          name: 'Befrienders Worldwide',
          description: 'Emotional support centres around the world',
          website: 'https://befrienders.org',
        },
      ],
    },
  ],
};

export function CrisisResourcesPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [resources, setResources] = useState<CrisisData>(FALLBACK_RESOURCES);

  useEffect(() => {
    GetCrisisResources()
      .then((data: CrisisData | null) => {
        if (data?.emergency && Array.isArray(data.categories)) setResources(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const { emergency, categories, disclaimer } = resources;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-3 sm:p-6">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Profile
        </button>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 sm:p-6 lg:p-8 text-white">
            <div className="flex items-center gap-3 mb-3 sm:mb-4">
              <Heart className="w-6 h-6 sm:w-8 sm:h-8" />
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">Crisis Resources & Support</h1>
            </div>
            <p className="text-blue-100 text-sm sm:text-base">
              You're not alone. Help is available for mental health and personal crises, wherever you are.
            </p>
          </div>

          <div className="p-4 sm:p-6 lg:p-8">
            {loading && (
              <div className="flex items-center justify-center py-8 mb-6">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                <span className="ml-2 text-sm text-gray-500">Loading resources...</span>
              </div>
            )}

            <div className="bg-red-50 border-2 border-red-300 rounded-xl p-4 sm:p-6 mb-6 sm:mb-8">
              <h2 className="text-lg sm:text-xl font-bold text-red-900 mb-3 flex items-center gap-2">
                <Phone className="w-5 h-5 sm:w-6 sm:h-6" />
                {emergency.number ? `Emergency: Call ${emergency.number}` : 'Emergency: Call your local emergency number'}
              </h2>
              <p className="text-red-700">{emergency.description}</p>
            </div>

            {categories.map((category) => (
              <section key={category.id} className="mb-8 sm:mb-12">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">{category.title}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                  {category.resources.map((resource) => (
                    <div key={resource.name} className="bg-gray-50 border border-gray-200 rounded-xl p-4 sm:p-6">
                      <h3 className="font-bold text-gray-900 mb-1">{resource.name}</h3>
                      {resource.description && <p className="text-sm text-gray-600 mb-3">{resource.description}</p>}
                      {resource.phone && (
                        <a href={`tel:${resource.phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-2 text-sm font-medium text-blue-700 mb-1">
                          <Phone className="w-4 h-4" /> {resource.phone}
                        </a>
                      )}
                      {resource.text && (
                        <p className="flex items-center gap-2 text-sm text-gray-700 mb-1">
                          <MessageCircle className="w-4 h-4" /> {resource.text}
                        </p>
                      )}
                      {resource.available && <p className="text-xs text-gray-500 mb-2">{resource.available}</p>}
                      {resource.website && (
                        <a href={resource.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline">
                          Visit website <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {resource.tips && (
                        <ul className="mt-2 space-y-1 text-sm text-gray-700 list-disc pl-5">
                          {resource.tips.map((tip) => (
                            <li key={tip}>{tip}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {disclaimer && <p className="text-xs text-gray-500 mb-6">{disclaimer}</p>}

            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-4 sm:p-6 text-white text-center">
              <h3 className="text-lg sm:text-xl font-bold mb-2">Remember: You Are Not Alone</h3>
              <p className="text-blue-100 mb-4 text-sm sm:text-base">
                Seeking help is a sign of strength, not weakness. These resources are here for you.
              </p>
              <button
                onClick={() => navigate('/report-harassment')}
                className="bg-white text-blue-600 px-4 sm:px-6 py-3 rounded-xl font-medium hover:bg-blue-50 transition-colors text-sm sm:text-base min-h-[44px]"
              >
                Report Harassment
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
