import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Search, Star } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { apiFetch, avatarFallback, safeExternalUrl } from '../../lib/api';
import type { FreelancerDTO } from '../../types/api';

export function FindFreelancerPage() {
  const [searchInput, setSearchInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');

  const { data: freelancers = [], isLoading } = useQuery({
    queryKey: ['freelancers', submittedQuery],
    queryFn: () =>
      apiFetch<FreelancerDTO[]>(
        submittedQuery ? `/api/freelancers?query=${encodeURIComponent(submittedQuery)}` : '/api/freelancers'
      ),
  });

  return (
    <DashboardLayout
      role="CLIENT"
      title="Hire Top Talent"
      subtitle="Search for the perfect expert for your project."
      actions={
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmittedQuery(searchInput.trim());
          }}
          className="flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-1.5 shadow-xs"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Try 'Logo Design' or 'React'..."
            className="w-48 text-sm outline-none sm:w-64"
          />
          <button type="submit" className="cursor-pointer rounded-full bg-primary p-2 text-white">
            <Search className="h-4 w-4" />
          </button>
        </form>
      }
    >
      {isLoading ? (
        <div className="glass-card p-10 text-center text-sm text-text-muted">Loading freelancers...</div>
      ) : freelancers.length === 0 ? (
        <div className="glass-card p-10 text-center text-sm text-text-muted">No freelancers found.</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {freelancers.map((f) => {
            const name = f.user?.fullName || 'Freelancer';
            const img = f.profileImage || f.user?.profilePictureUrl;
            const avatar = img ? safeExternalUrl(img) : avatarFallback(name);
            return (
              <div key={f.id} className="glass-card flex flex-col p-6">
                <div className="flex items-center gap-4">
                  <img src={avatar} alt={name} className="h-14 w-14 rounded-full object-cover" />
                  <div className="min-w-0">
                    <h3 className="truncate font-heading text-lg font-extrabold">{name}</h3>
                    <p className="truncate text-xs font-semibold text-text-muted">{f.title || 'Freelancer'}</p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {f.rating ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> Remote
                      </span>
                    </div>
                  </div>
                </div>

                <p className="my-4 line-clamp-3 flex-1 text-sm text-text-muted">{f.bio || 'No bio available.'}</p>

                <div className="mb-4 flex flex-wrap gap-1.5">
                  {(f.skills || []).slice(0, 3).map((skill) => (
                    <span key={skill} className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-stone-100 pt-4">
                  <span className="font-heading text-base font-extrabold">Rs {f.hourlyRate ?? 0}/hr</span>
                  <Link
                    to={`/client/freelancers/view?id=${f.id}`}
                    className="rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-white hover:bg-primary-dark"
                  >
                    View Profile
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
