import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  ExternalLink,
  ImagePlus,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch, apiUploadFile, safeExternalUrl } from '@/lib/api';
import type { FreelancerPortfolioItem } from '@/types/api';

interface FreelancerPortfolioSectionProps {
  mode: 'owner' | 'viewer';
  freelancerId?: number;
  userId?: number | string;
  requireAuthPrompt?: boolean;
  isAuthChecking?: boolean;
  title?: string;
  className?: string;
}

interface PortfolioFormState {
  title: string;
  description: string;
  imageUrl: string;
  projectUrl: string;
  techStack: string;
}

const EMPTY_FORM: PortfolioFormState = {
  title: '',
  description: '',
  imageUrl: '',
  projectUrl: '',
  techStack: '',
};

function splitTags(techStack?: string | null): string[] {
  if (!techStack) return [];
  return techStack
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function isValidOptionalHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function FreelancerPortfolioSection({
  mode,
  freelancerId,
  userId,
  requireAuthPrompt = false,
  isAuthChecking = false,
  title = 'Portfolio',
  className = '',
}: FreelancerPortfolioSectionProps) {
  const queryClient = useQueryClient();
  const { alert, confirm, toast } = useNotify();

  const [selectedItem, setSelectedItem] = useState<FreelancerPortfolioItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FreelancerPortfolioItem | null>(null);
  const [form, setForm] = useState<PortfolioFormState>(EMPTY_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);

  const isOwner = mode === 'owner';

  const endpoint = isOwner
    ? '/api/freelancers/me/portfolio'
    : freelancerId
      ? `/api/freelancers/${freelancerId}/portfolio`
      : userId
        ? `/api/freelancers/user/${userId}/portfolio`
        : null;

  const queryKey = isOwner
    ? ['freelancer-portfolio', 'me']
    : freelancerId
      ? ['freelancer-portfolio', 'freelancer', freelancerId]
      : ['freelancer-portfolio', 'user', userId];

  const { data: items = [], isLoading, isError } = useQuery<FreelancerPortfolioItem[]>({
    queryKey,
    queryFn: () => apiFetch<FreelancerPortfolioItem[]>(endpoint!),
    enabled: Boolean(endpoint) && !requireAuthPrompt && !isAuthChecking,
  });

  const openAddModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = (item: FreelancerPortfolioItem) => {
    setSelectedItem(null);
    setEditingItem(item);
    setForm({
      title: item.title || '',
      description: item.description || '',
      imageUrl: item.imageUrl || '',
      projectUrl: item.projectUrl || '',
      techStack: item.techStack || '',
    });
    setFormOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
        projectUrl: form.projectUrl.trim() || null,
        techStack: form.techStack.trim() || null,
      };
      if (editingItem) {
        return apiFetch<FreelancerPortfolioItem>(`/api/freelancers/me/portfolio/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      }
      return apiFetch<FreelancerPortfolioItem>('/api/freelancers/me/portfolio', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['freelancer-portfolio'] });
      setFormOpen(false);
      setEditingItem(null);
      setForm(EMPTY_FORM);
      toast(editingItem ? 'Project updated.' : 'Project added to your portfolio.', 'success');
    },
    onError: (err) => {
      alert(err instanceof Error ? err.message : 'Failed to save portfolio project.', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (itemId: number) =>
      apiFetch<void>(`/api/freelancers/me/portfolio/${itemId}`, { method: 'DELETE' }),
    onSuccess: (_data, itemId) => {
      queryClient.invalidateQueries({ queryKey: ['freelancer-portfolio'] });
      if (selectedItem?.id === itemId) {
        setSelectedItem(null);
      }
      toast('Project removed from your portfolio.', 'success');
    },
    onError: (err) => {
      alert(err instanceof Error ? err.message : 'Failed to delete portfolio project.', 'error');
    },
  });

  useEffect(() => {
    if (!formOpen && !selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (formOpen && !uploadingImage && !saveMutation.isPending) {
          setFormOpen(false);
        } else if (selectedItem && !formOpen) {
          setSelectedItem(null);
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [formOpen, selectedItem, uploadingImage, saveMutation.isPending]);

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      await alert('Please select an image file (JPEG, PNG, GIF, or WEBP).', 'warning');
      return;
    }
    try {
      setUploadingImage(true);
      const url = await apiUploadFile(file);
      setForm((prev) => ({ ...prev, imageUrl: url }));
      toast('Cover image uploaded.', 'success');
    } catch (err) {
      await alert(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      await alert('Please enter a project title.', 'warning');
      return;
    }
    if (!isValidOptionalHttpUrl(form.imageUrl)) {
      await alert('Image URL must start with http:// or https://.', 'warning');
      return;
    }
    if (!isValidOptionalHttpUrl(form.projectUrl)) {
      await alert('Project link must start with http:// or https://.', 'warning');
      return;
    }
    saveMutation.mutate();
  };

  const handleDelete = async (item: FreelancerPortfolioItem) => {
    const ok = await confirm(`Delete "${item.title}" from your portfolio?`, 'warning');
    if (!ok) return;
    deleteMutation.mutate(item.id);
  };

  const previewTags = splitTags(form.techStack);
  const safeFormImageUrl = form.imageUrl.trim() ? safeExternalUrl(form.imageUrl) : '#';

  return (
    <div className={`glass-panel p-6 ${className}`.trim()}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="text-base font-extrabold text-brown-dark flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-caramel" /> {title}
          {!isAuthChecking && !requireAuthPrompt && !isLoading && items.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-cream border border-brown/10 text-[11px] font-bold text-brown/70">
              {items.length}
            </span>
          )}
        </h3>
        {isOwner && (
          <button
            type="button"
            onClick={openAddModal}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add Project
          </button>
        )}
      </div>

      {isAuthChecking ? (
        <div className="py-10 flex items-center justify-center gap-2 text-sm text-brown/65 font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-caramel" /> Loading portfolio...
        </div>
      ) : requireAuthPrompt ? (
        <div className="rounded-2xl border border-brown/10 bg-white/70 p-8 text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-full bg-cream flex items-center justify-center border border-brown/10">
            <Lock className="w-5 h-5 text-caramel" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-brown-dark">Sign in to view this freelancer&apos;s portfolio</p>
            <p className="text-xs text-brown/65 max-w-md mx-auto">
              Portfolio projects are only visible to signed-in NutzyCraft members.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 rounded-xl border border-brown/20 bg-white text-xs font-bold text-brown-dark hover:bg-cream"
            >
              Create Account
            </Link>
          </div>
        </div>
      ) : isLoading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-sm text-brown/65 font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-caramel" /> Loading portfolio...
        </div>
      ) : isError ? (
        <p className="text-sm text-red-600 font-semibold py-4">Failed to load portfolio items.</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brown/20 bg-white/50 p-8 text-center space-y-3">
          <Briefcase className="w-8 h-8 text-caramel/70 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-brown-dark">
              {isOwner ? 'Showcase your best work to clients' : 'No portfolio projects added yet.'}
            </p>
            {isOwner && (
              <p className="text-xs text-brown/65 max-w-md mx-auto">
                Add past projects with images, descriptions, tech tags, and live links so clients can see what you build.
              </p>
            )}
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={openAddModal}
              className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark"
            >
              <Plus className="w-3.5 h-3.5" /> Add Your First Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.map((item) => {
            const safeImg = item.imageUrl ? safeExternalUrl(item.imageUrl) : '#';
            const tags = splitTags(item.techStack);
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedItem(item);
                  }
                }}
                className="group relative rounded-2xl border border-brown/10 bg-white/80 overflow-hidden cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all text-left flex flex-col focus:outline-none focus:ring-2 focus:ring-caramel/60"
              >
                <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-sky-50 via-caramel/15 to-amber-50 overflow-hidden">
                  {safeImg !== '#' ? (
                    <img
                      src={safeImg}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Briefcase className="w-8 h-8 text-caramel/50" />
                    </div>
                  )}

                  {isOwner && (
                    <div
                      className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title="Edit project"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => openEditModal(item)}
                        className="cursor-pointer w-8 h-8 rounded-lg bg-white/95 text-brown shadow-sm flex items-center justify-center hover:bg-white hover:text-brown-dark"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete project"
                        aria-label={`Delete ${item.title}`}
                        disabled={deleteMutation.isPending}
                        onClick={() => handleDelete(item)}
                        className="cursor-pointer w-8 h-8 rounded-lg bg-white/95 text-red-600 shadow-sm flex items-center justify-center hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-extrabold text-sm text-brown-dark line-clamp-1">{item.title}</h4>
                    {item.projectUrl && safeExternalUrl(item.projectUrl) !== '#' && (
                      <ExternalLink className="w-3.5 h-3.5 text-caramel shrink-0 mt-0.5" />
                    )}
                  </div>
                  {item.description && (
                    <p className="text-xs text-brown/65 line-clamp-2 leading-relaxed">{item.description}</p>
                  )}
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                      {tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full bg-cream border border-brown/10 text-[10px] font-bold text-brown/80"
                        >
                          {tag}
                        </span>
                      ))}
                      {tags.length > 3 && (
                        <span className="px-2 py-0.5 rounded-full bg-cream/70 text-[10px] font-bold text-brown/60">
                          +{tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Preview Modal */}
      {selectedItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-brown-dark/45 backdrop-blur-xs p-4"
            onClick={() => setSelectedItem(null)}
          >
            <div
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-white/90 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative bg-cream/70">
                {selectedItem.imageUrl && safeExternalUrl(selectedItem.imageUrl) !== '#' ? (
                  <img
                    src={safeExternalUrl(selectedItem.imageUrl)}
                    alt={selectedItem.title}
                    className="w-full max-h-[55vh] object-contain bg-cream/80"
                  />
                ) : (
                  <div className="w-full h-40 bg-gradient-to-br from-sky-50 via-caramel/15 to-amber-50 flex items-center justify-center">
                    <Briefcase className="w-10 h-10 text-caramel/60" />
                  </div>
                )}
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setSelectedItem(null)}
                  className="cursor-pointer absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-brown-dark shadow flex items-center justify-center hover:bg-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="text-xl font-extrabold text-brown-dark">{selectedItem.title}</h3>
                  {selectedItem.projectUrl && safeExternalUrl(selectedItem.projectUrl) !== '#' && (
                    <a
                      href={safeExternalUrl(selectedItem.projectUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View Project
                    </a>
                  )}
                </div>

                {selectedItem.description ? (
                  <p className="text-sm text-brown/80 whitespace-pre-line leading-relaxed">
                    {selectedItem.description}
                  </p>
                ) : (
                  <p className="text-sm text-brown/50 italic">No description provided.</p>
                )}

                {splitTags(selectedItem.techStack).length > 0 && (
                  <div className="pt-2 border-t border-brown/10">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-brown/50 mb-2">
                      Tech Stack &amp; Tags
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {splitTags(selectedItem.techStack).map((tag) => (
                        <span
                          key={tag}
                          className="px-3 py-1 rounded-full bg-cream border border-brown/15 text-xs font-bold text-brown-dark"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {isOwner && (
                  <div className="pt-3 border-t border-brown/10 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedItem)}
                      className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-brown/20 bg-white text-xs font-bold text-brown-dark hover:bg-cream"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      onClick={() => handleDelete(selectedItem)}
                      className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Add / Edit Modal */}
      {isOwner &&
        formOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-brown-dark/45 backdrop-blur-xs p-4"
            onClick={() => {
              if (!uploadingImage && !saveMutation.isPending) setFormOpen(false);
            }}
          >
            <div
              className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-white/90 shadow-2xl p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-extrabold text-brown-dark">
                  {editingItem ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
                </h3>
                <button
                  type="button"
                  aria-label="Close modal"
                  disabled={uploadingImage || saveMutation.isPending}
                  onClick={() => setFormOpen(false)}
                  className="cursor-pointer w-8 h-8 rounded-full bg-cream text-brown-dark flex items-center justify-center hover:bg-brown/10 disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-brown-dark mb-1.5">
                    Project Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., E-commerce Redesign for Ceylon Tea Co."
                    className="w-full rounded-xl border border-brown/15 bg-cream/40 px-3.5 py-2.5 text-sm text-brown-dark outline-none focus:border-caramel focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brown-dark mb-1.5">Description</label>
                  <textarea
                    rows={4}
                    maxLength={5000}
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Share the goal, your role, and the outcome..."
                    className="w-full rounded-xl border border-brown/15 bg-cream/40 px-3.5 py-2.5 text-sm text-brown-dark outline-none focus:border-caramel focus:bg-white resize-y"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-brown-dark">Cover Image</label>
                    <span className="text-[11px] font-medium text-brown/60">
                      Recommended: 1200 × 750 px (16:10)
                    </span>
                  </div>

                  {safeFormImageUrl !== '#' && (
                    <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-brown/10 bg-cream/60">
                      <img
                        src={safeFormImageUrl}
                        alt="Cover preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                        className="cursor-pointer absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-white/95 text-xs font-bold text-red-600 shadow hover:bg-white"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-brown/20 bg-cream/70 text-xs font-bold text-brown-dark hover:bg-cream shrink-0">
                      {uploadingImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5 text-caramel" />
                      )}
                      {uploadingImage ? 'Uploading...' : 'Upload Image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingImage}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) handleImageUpload(f);
                        }}
                      />
                    </label>
                    <input
                      type="url"
                      value={form.imageUrl}
                      onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                      placeholder="Or paste an image URL (https://...)"
                      className="flex-1 min-w-[180px] rounded-xl border border-brown/15 bg-cream/40 px-3 py-2 text-xs text-brown-dark outline-none focus:border-caramel focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brown-dark mb-1.5">Project / Live Link</label>
                  <input
                    type="url"
                    value={form.projectUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, projectUrl: e.target.value }))}
                    placeholder="https://example.com/my-project"
                    className="w-full rounded-xl border border-brown/15 bg-cream/40 px-3.5 py-2.5 text-sm text-brown-dark outline-none focus:border-caramel focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brown-dark mb-1.5">
                    Tech Stack / Tags <span className="font-normal text-brown/55">(comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={form.techStack}
                    onChange={(e) => setForm((prev) => ({ ...prev, techStack: e.target.value }))}
                    placeholder="React, TypeScript, Figma, Node.js"
                    className="w-full rounded-xl border border-brown/15 bg-cream/40 px-3.5 py-2.5 text-sm text-brown-dark outline-none focus:border-caramel focus:bg-white"
                  />
                  {previewTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {previewTags.map((tag, idx) => (
                        <span
                          key={`${tag}-${idx}`}
                          className="px-2.5 py-0.5 rounded-full bg-cream border border-brown/15 text-[11px] font-bold text-brown-dark"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-brown/10">
                  <button
                    type="button"
                    disabled={uploadingImage || saveMutation.isPending}
                    onClick={() => setFormOpen(false)}
                    className="cursor-pointer px-4 py-2 rounded-xl border border-brown/20 bg-white text-xs font-bold text-brown-dark hover:bg-cream disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploadingImage || saveMutation.isPending}
                    className="cursor-pointer inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brown text-white text-xs font-bold hover:bg-brown-dark disabled:opacity-60"
                  >
                    {saveMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {editingItem ? 'Save Changes' : 'Add Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
