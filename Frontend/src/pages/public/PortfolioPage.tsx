import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { apiFetch, safeExternalUrl } from '../../lib/api';
import type { PortfolioItem } from '../../types/api';

export function PortfolioPage() {
  const { data: items = [], isLoading, isError } = useQuery({
    queryKey: ['portfolio'],
    queryFn: () => apiFetch<PortfolioItem[]>('/api/portfolio'),
  });

  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-16">
        <div className="mb-12 text-center">
          <h1 className="font-heading text-4xl font-extrabold sm:text-5xl">
            Our <span className="gradient-text">Portfolio</span>
          </h1>
          <p className="mt-3 text-base text-fg-muted">Selected projects delivered through the NutzyCraft ecosystem.</p>
        </div>

        {isLoading ? (
          <div className="glass-card p-12 text-center text-sm text-fg-muted">Loading projects...</div>
        ) : isError ? (
          <div className="glass-card p-12 text-center text-sm text-danger-500">
            Failed to load projects. Please try again later.
          </div>
        ) : items.length === 0 ? (
          <div className="glass-card p-12 text-center text-sm text-fg-muted">No projects found.</div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => {
              const imgSrc = item.imageUrl
                ? safeExternalUrl(item.imageUrl)
                : 'https://via.placeholder.com/800x600?text=NutzyCraft';
              const link = item.link ? safeExternalUrl(item.link) : '#';
              return (
                <div key={`${item.title}-${idx}`} className="glass-card flex flex-col overflow-hidden">
                  <img src={imgSrc} alt={item.title} className="h-52 w-full object-cover" />
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="font-heading text-lg font-extrabold">{item.title}</h3>
                    {item.techStack && <p className="mt-1 text-xs font-bold text-brand">{item.techStack}</p>}
                    <p className="mt-3 flex-1 text-sm text-fg-muted">{item.description || ''}</p>
                    {link !== '#' && (
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border-2 border-brand-secondary px-4 py-1.5 text-xs font-bold text-fg hover:bg-brand-secondary hover:text-on-brand"
                      >
                        View Project <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
