import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  CheckCircle2,
  CheckCheck,
  Download,
  Edit3,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNotify } from '../../context/NotifyContext';
import { apiFetch, avatarFallback, safeExternalUrl } from '../../lib/api';
import { compressImageIfNeeded } from '../../lib/imageCompression';
import type { JobDTO, Milestone, SharedFileItem } from '../../types/api';

const DEFAULT_TIMELINE = ['Project Started', 'Initial Concepts', 'Revisions', 'Final Delivery'];
const ALLOWED_FILE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

export function JobTracker({ mode }: { mode: 'client' | 'freelancer' | 'admin' }) {
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get('jobId');
  const paymentParam = searchParams.get('payment');
  const notify = useNotify();
  const queryClient = useQueryClient();

  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mAmount, setMAmount] = useState('');
  const [mDueDate, setMDueDate] = useState('');

  const [timelineModalOpen, setTimelineModalOpen] = useState(false);
  const [timelineInputs, setTimelineInputs] = useState<string[]>(DEFAULT_TIMELINE);

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [uploading, setUploading] = useState(false);

  const { data: job, isLoading: jobLoading } = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => apiFetch<JobDTO>(`/api/jobs/${jobId}`),
    enabled: Boolean(jobId),
  });

  const { data: milestones = [] } = useQuery({
    queryKey: ['milestones', jobId],
    queryFn: () => apiFetch<Milestone[]>(`/api/milestones/job/${jobId}`),
    enabled: Boolean(jobId),
  });

  const { data: sharedFiles = [] } = useQuery({
    queryKey: ['shared-files', jobId],
    queryFn: () => apiFetch<SharedFileItem[]>(`/api/shared-files/job/${jobId}`),
    enabled: Boolean(jobId),
  });

  const createMilestoneMutation = useMutation({
    mutationFn: () =>
      apiFetch<Milestone>('/api/milestones', {
        method: 'POST',
        body: JSON.stringify({
          jobId: Number(jobId),
          title: mTitle,
          description: mDesc,
          amount: parseFloat(mAmount) || 0,
          dueDate: mDueDate || null,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones', jobId] });
      setMilestoneModalOpen(false);
      setMTitle('');
      setMDesc('');
      setMAmount('');
      setMDueDate('');
    },
    onError: (err) => notify.alert(err instanceof Error ? err.message : 'Failed to create milestone', 'error'),
  });

  const toggleMilestoneMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiFetch<Milestone>(`/api/milestones/${id}/status?status=${encodeURIComponent(status)}`, { method: 'PUT' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['milestones', jobId] }),
    onError: (err) => notify.alert(err instanceof Error ? err.message : 'Failed to update milestone', 'error'),
  });

  const deleteMilestoneMutation = useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/api/milestones/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['milestones', jobId] }),
    onError: (err) => notify.alert(err instanceof Error ? err.message : 'Failed to delete milestone', 'error'),
  });

  const stepMutation = useMutation({
    mutationFn: (step: number) => apiFetch<JobDTO>(`/api/jobs/${jobId}/step?step=${step}`, { method: 'PUT' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['job', jobId] }),
  });

  const timelineMutation = useMutation({
    mutationFn: (labels: string[]) =>
      apiFetch<JobDTO>(`/api/jobs/${jobId}/timeline`, {
        method: 'PUT',
        body: JSON.stringify({ labels: labels.join(',') }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job', jobId] });
      setTimelineModalOpen(false);
    },
  });

  const completeJobMutation = useMutation({
    mutationFn: () => apiFetch<void>(`/api/jobs/${jobId}/complete`, { method: 'POST' }),
    onSuccess: async () => {
      await notify.alert(
        'Project marked as completed! Once admin confirms the bank transfer, payout will be queued.',
        'success'
      );
      queryClient.invalidateQueries({ queryKey: ['job', jobId] });
    },
    onError: (err) => notify.alert(err instanceof Error ? err.message : 'Failed to complete project', 'error'),
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      apiFetch<JobDTO>(
        `/api/jobs/${jobId}/review?rating=${rating}&reviewText=${encodeURIComponent(reviewText)}&role=${
          mode === 'client' ? 'CLIENT' : 'FREELANCER'
        }`,
        { method: 'POST' }
      ),
    onSuccess: async () => {
      setReviewModalOpen(false);
      await notify.alert('Review submitted successfully!', 'success');
      queryClient.invalidateQueries({ queryKey: ['job', jobId] });
    },
    onError: (err) => notify.alert(err instanceof Error ? err.message : 'Failed to submit review', 'error'),
  });

  if (!jobId) {
    return <div className="glass-card p-8 text-center text-sm text-fg-muted">No Job ID specified.</div>;
  }

  if (jobLoading || !job) {
    return <div className="glass-card p-8 text-center text-sm text-fg-muted">Loading project tracking...</div>;
  }

  const timelineLabels = job.timelineLabels
    ? job.timelineLabels.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_TIMELINE;
  const activeLabels = timelineLabels.length > 0 ? timelineLabels : DEFAULT_TIMELINE;
  const currentStep = job.currentStep ?? 1;
  const progressPct = activeLabels.length > 1 ? ((currentStep - 1) / (activeLabels.length - 1)) * 100 : 100;

  const myRating = mode === 'client' ? job.ratingForFreelancer : job.ratingForClient;
  const canReview = mode !== 'admin' && job.status === 'COMPLETED';

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!ALLOWED_FILE_TYPES.has(file.type)) {
      await notify.alert('Invalid file type. Allowed: JPG, PNG, GIF, WEBP, PDF, PPT/PPTX.', 'error');
      return;
    }

    setUploading(true);
    try {
      const preparedFile = await compressImageIfNeeded(file);
      if (preparedFile.size > 10 * 1024 * 1024) {
        await notify.alert('File exceeds the 10MB limit.', 'error');
        return;
      }

      const formData = new FormData();
      formData.append('jobId', jobId);
      formData.append('file', preparedFile);
      await apiFetch('/api/shared-files/upload', { method: 'POST', body: formData });
      queryClient.invalidateQueries({ queryKey: ['shared-files', jobId] });
    } catch (err) {
      await notify.alert(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (fileId: number) => {
    if (!(await notify.confirm('Are you sure you want to delete this file?'))) return;
    await apiFetch(`/api/shared-files/${fileId}`, { method: 'DELETE' });
    queryClient.invalidateQueries({ queryKey: ['shared-files', jobId] });
  };

  return (
    <div className="space-y-6">
      {paymentParam === 'success' && (
        <div className="rounded-2xl border border-success-200 bg-success-50 px-5 py-3 text-sm font-bold text-success-800">
          PayHere checkout completed! Your payment is being confirmed and reflected on your milestone.
        </div>
      )}
      {paymentParam === 'cancelled' && (
        <div className="rounded-2xl border border-warning-200 bg-warning-50 px-5 py-3 text-sm font-bold text-warning-800">
          Payment was cancelled before completion.
        </div>
      )}

      {/* Header Summary Card */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-6 p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h2 className="font-heading text-xl font-extrabold text-fg">{job.title}</h2>
            <span className="rounded-full bg-brand/15 px-3 py-1 text-xs font-bold text-fg">{job.status}</span>
          </div>
          <p className="text-sm text-fg-muted">
            Budget: <strong>Rs {job.budget ?? 0}</strong> • Duration: <strong>{job.duration || 'TBD'}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {mode === 'client' && job.freelancer && !job.freelancer.deletedAt && (
            <Link
              to={`/client/messages?userId=${job.freelancer.id}&name=${encodeURIComponent(job.freelancer.fullName)}`}
              className="inline-flex items-center gap-2 rounded-full border-2 border-brand px-4 py-2 text-sm font-bold text-fg hover:bg-brand hover:text-on-brand"
            >
              <MessageSquare className="h-4 w-4" /> Message {job.freelancer.fullName}
            </Link>
          )}
          {mode === 'freelancer' && job.client && !job.client.deletedAt && (
            <Link
              to={`/freelancer/messages?userId=${job.client.id}&name=${encodeURIComponent(job.client.fullName)}`}
              className="inline-flex items-center gap-2 rounded-full border-2 border-brand px-4 py-2 text-sm font-bold text-fg hover:bg-brand hover:text-on-brand"
            >
              <MessageSquare className="h-4 w-4" /> Message {job.client.fullName}
            </Link>
          )}

          {mode === 'client' && job.status === 'IN_PROGRESS' && job.freelancer && (
            <button
              type="button"
              onClick={async () => {
                if (
                  await notify.confirm(
                    'Mark this project as Completed? Admin will confirm your bank transfer before queuing the freelancer payout.'
                  )
                ) {
                  completeJobMutation.mutate();
                }
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-bold text-on-brand shadow-sm hover:bg-brand-strong"
            >
              <CheckCheck className="h-4 w-4" /> Complete Project
            </button>
          )}

          {canReview &&
            (myRating ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success-100 px-4 py-1.5 text-xs font-bold text-success-700">
                <CheckCircle2 className="h-4 w-4" /> You rated: {myRating}/5
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-bold text-on-brand"
              >
                <Star className="h-4 w-4" /> Leave Review
              </button>
            ))}
        </div>
      </div>

      {/* Admin Participants Strip */}
      {mode === 'admin' && (
        <div className="glass-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <div className="flex items-center gap-3">
            <img
              src={avatarFallback(job.client?.fullName)}
              alt="Client"
              className="h-11 w-11 rounded-full object-cover"
            />
            <div>
              <div className="text-xs font-bold uppercase text-fg-muted">Client</div>
              <div className="font-bold text-fg">{job.client?.fullName || 'Unknown'}</div>
              {job.client?.id && (
                <Link
                  to={`/admin/users/profile?userId=${job.client.id}&role=CLIENT`}
                  className="text-xs font-bold text-brand hover:underline"
                >
                  View Profile
                </Link>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <img
              src={avatarFallback(job.freelancer?.fullName || 'Unassigned')}
              alt="Freelancer"
              className="h-11 w-11 rounded-full object-cover"
            />
            <div>
              <div className="text-xs font-bold uppercase text-fg-muted">Freelancer</div>
              <div className="font-bold text-fg">{job.freelancer?.fullName || 'Not Assigned'}</div>
              {job.freelancer?.id && (
                <Link
                  to={`/admin/users/profile?userId=${job.freelancer.id}&role=FREELANCER`}
                  className="text-xs font-bold text-brand hover:underline"
                >
                  View Profile
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="glass-card p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="font-heading text-lg font-extrabold">Project Timeline</h3>
          {mode === 'freelancer' && (
            <button
              type="button"
              onClick={() => {
                setTimelineInputs(activeLabels);
                setTimelineModalOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs font-bold text-fg hover:border-brand"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit Steps
            </button>
          )}
        </div>

        <div className="relative">
          <div className="h-2 w-full rounded-full bg-surface-strong">
            <div
              className="h-2 rounded-full bg-brand transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div
            className="mt-4 grid gap-3"
            style={{ gridTemplateColumns: `repeat(${activeLabels.length}, minmax(0, 1fr))` }}
          >
            {activeLabels.map((label, idx) => {
              const stepNum = idx + 1;
              const completed = stepNum < currentStep;
              const active = stepNum === currentStep;
              const isFinalStep = stepNum === activeLabels.length;
              const clickable =
                mode === 'freelancer'
                  ? !isFinalStep
                  : mode === 'client' && isFinalStep && job.status !== 'COMPLETED';
              return (
                <button
                  key={`${label}-${idx}`}
                  type="button"
                  disabled={!clickable}
                  title={
                    mode === 'freelancer' && isFinalStep
                      ? 'Only the client can mark final delivery complete'
                      : undefined
                  }
                  onClick={async () => {
                    if (!clickable) return;
                    if (await notify.confirm(`Update project progress to step ${stepNum} (${label})?`)) {
                      stepMutation.mutate(stepNum);
                    }
                  }}
                  className={`flex flex-col items-center text-center ${clickable ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${
                      completed
                        ? 'bg-success-500 text-on-brand'
                        : active
                          ? 'bg-brand text-on-brand ring-4 ring-brand/25'
                          : 'bg-surface-strong text-fg-secondary'
                    }`}
                  >
                    {completed ? <Check className="h-4 w-4" /> : stepNum}
                  </div>
                  <span className="mt-2 text-xs font-bold text-fg">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Milestones & Shared Files */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-heading text-lg font-extrabold">Milestones &amp; Tasks</h3>
            {mode !== 'admin' && (
              <button
                type="button"
                onClick={() => setMilestoneModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-bold text-on-brand"
              >
                <Plus className="h-4 w-4" /> Add New
              </button>
            )}
          </div>

          {milestones.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface p-6 text-center text-sm text-fg-muted">
              No milestones created yet.
            </div>
          ) : (
            <div className="space-y-3">
              {milestones.map((m) => {
                const isPaid = m.status === 'PAID';
                const isCompleted = m.status === 'COMPLETED' || isPaid;
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4"
                  >
                    <div className="flex items-start gap-3">
                      {mode === 'client' && (
                        <input
                          type="checkbox"
                          checked={isCompleted}
                          disabled={isPaid}
                          onChange={(e) =>
                            toggleMilestoneMutation.mutate({
                              id: m.id,
                              status: e.target.checked ? 'COMPLETED' : 'PENDING',
                            })
                          }
                          className="mt-1 h-4 w-4 accent-brand"
                        />
                      )}
                      {mode === 'freelancer' && !isCompleted && (
                        <button
                          type="button"
                          onClick={() =>
                            toggleMilestoneMutation.mutate({
                              id: m.id,
                              status: m.status === 'IN_PROGRESS' ? 'PENDING' : 'IN_PROGRESS',
                            })
                          }
                          className="mt-0.5 cursor-pointer rounded-full border border-line px-2.5 py-0.5 text-[11px] font-bold text-fg-secondary hover:border-brand hover:text-fg"
                        >
                          {m.status === 'IN_PROGRESS' ? 'Mark Pending' : 'Start Work'}
                        </button>
                      )}
                      <div>
                        <h4 className="font-bold text-fg">{m.title}</h4>
                        {m.description && <p className="text-sm text-fg-muted">{m.description}</p>}
                        <p className="mt-1 text-xs text-fg-subtle">
                          Due: {m.dueDate || 'N/A'} • Rs {m.amount ?? 0} • Created by: {m.createdBy || 'Unknown'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {mode === 'client' && !isPaid && (m.amount ?? 0) > 0 && (
                        <Link
                          to={`/payment?milestoneId=${m.id}&jobId=${jobId}&amount=${m.amount}&title=${encodeURIComponent(m.title)}`}
                          className="rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-on-brand hover:bg-brand-strong"
                        >
                          Fund via PayHere
                        </Link>
                      )}
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          isPaid
                            ? 'bg-success-100 text-success-700'
                            : isCompleted
                              ? 'bg-info-100 text-info-700'
                              : 'bg-warning-100 text-warning-800'
                        }`}
                      >
                        {m.status}
                      </span>
                      {((mode === 'client' && !isPaid) || (mode === 'freelancer' && m.status === 'PENDING')) && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (await notify.confirm('Delete this milestone?')) {
                              deleteMilestoneMutation.mutate(m.id);
                            }
                          }}
                          className="cursor-pointer rounded-lg p-1.5 text-danger-500 hover:bg-danger-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Shared Files */}
        <div className="glass-card p-6">
          <h3 className="mb-4 font-heading text-lg font-extrabold">Shared Files</h3>
          {sharedFiles.length === 0 ? (
            <p className="mb-4 text-center text-sm text-fg-muted">No files shared yet.</p>
          ) : (
            <div className="mb-4 space-y-2.5">
              {sharedFiles.map((f) => {
                const isImg = /\.(jpg|jpeg|png|gif)$/i.test(f.fileName);
                return (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface p-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isImg ? (
                        <ImageIcon className="h-5 w-5 shrink-0 text-brand" />
                      ) : (
                        <FileText className="h-5 w-5 shrink-0 text-brand-secondary" />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-fg">{f.fileName}</div>
                        <div className="text-xs text-fg-subtle">
                          {f.uploaderName || 'User'} • {(f.size / 1024).toFixed(1)} KB
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <a
                        href={safeExternalUrl(f.downloadUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg p-1.5 text-fg-tertiary hover:bg-surface-muted"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                      {mode !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteFile(f.id)}
                          className="cursor-pointer rounded-lg p-1.5 text-danger-500 hover:bg-danger-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {mode !== 'admin' && (
            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-dashed border-brand/60 py-2.5 text-sm font-bold text-fg hover:bg-brand/10">
              <Upload className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Upload File'}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.ppt,.pptx"
                onChange={handleUploadFile}
                disabled={uploading}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      {/* Create Milestone Modal */}
      {milestoneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/45 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMilestoneMutation.mutate();
            }}
            className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-xl space-y-4"
          >
            <h3 className="font-heading text-lg font-extrabold">Create Milestone</h3>
            <div>
              <label className="mb-1 block text-xs font-bold">Title *</label>
              <input
                required
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
                className="w-full rounded-xl border border-line px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Description</label>
              <textarea
                value={mDesc}
                onChange={(e) => setMDesc(e.target.value)}
                className="w-full rounded-xl border border-line px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold">Amount (LKR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={mAmount}
                  onChange={(e) => setMAmount(e.target.value)}
                  className="w-full rounded-xl border border-line px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Due Date</label>
                <input
                  type="date"
                  value={mDueDate}
                  onChange={(e) => setMDueDate(e.target.value)}
                  className="w-full rounded-xl border border-line px-3.5 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMilestoneModalOpen(false)}
                className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMilestoneMutation.isPending}
                className="cursor-pointer rounded-full bg-brand px-5 py-2 text-sm font-bold text-on-brand"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Timeline Modal */}
      {timelineModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/45 p-4">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-xl space-y-4">
            <h3 className="font-heading text-lg font-extrabold">Customize Timeline Steps</h3>
            <div className="space-y-2">
              {timelineInputs.map((val, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={val}
                    onChange={(e) => {
                      const next = [...timelineInputs];
                      next[i] = e.target.value;
                      setTimelineInputs(next);
                    }}
                    className="flex-1 rounded-xl border border-line px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setTimelineInputs(timelineInputs.filter((_, idx) => idx !== i))}
                    className="cursor-pointer rounded-xl border border-danger-200 px-3 text-danger-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTimelineInputs([...timelineInputs, 'New Step'])}
              className="cursor-pointer text-xs font-bold text-brand hover:underline"
            >
              + Add Step
            </button>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTimelineModalOpen(false)}
                className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => timelineMutation.mutate(timelineInputs.map((s) => s.trim()).filter(Boolean))}
                className="cursor-pointer rounded-full bg-brand px-5 py-2 text-sm font-bold text-on-brand"
              >
                Save Timeline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/45 p-4">
          <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-xl space-y-4">
            <h3 className="font-heading text-lg font-extrabold">Leave a Review</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} className="cursor-pointer">
                  <Star className={`h-7 w-7 ${n <= rating ? 'fill-warning-400 text-warning-400' : 'text-fg-disabled'}`} />
                </button>
              ))}
            </div>
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Write your feedback..."
              rows={4}
              className="w-full rounded-xl border border-line p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (rating > 0) reviewMutation.mutate();
                }}
                className="cursor-pointer rounded-full bg-brand px-5 py-2 text-sm font-bold text-on-brand"
              >
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
