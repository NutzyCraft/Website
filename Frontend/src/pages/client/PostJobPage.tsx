import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { CloudUpload, File as FileIcon, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useNotify } from '../../context/NotifyContext';
import { apiFetch, apiUploadFile } from '../../lib/api';

const CATEGORIES = [
  'Web Development',
  'Mobile App Development',
  'UI / UX Design',
  'Software & Systems',
  'API & Backend',
  'Custom IT Solutions',
];

const DURATIONS = ['Less than 1 week', '1 to 4 weeks', '1 to 3 months', 'More than 3 months'];

export function PostJobPage() {
  const navigate = useNavigate();
  const notify = useNotify();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [duration, setDuration] = useState(DURATIONS[1]);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const postJobMutation = useMutation({
    mutationFn: (attachments: string) =>
      apiFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          category,
          budget: parseFloat(budget),
          duration,
          attachments,
        }),
      }),
    onSuccess: async () => {
      await notify.alert('Job posted successfully!', 'success');
      navigate('/client/jobs');
    },
    onError: (err) => notify.alert(err instanceof Error ? err.message : 'Failed to post job', 'error'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !budget) {
      await notify.alert('Please fill in all required fields.', 'warning');
      return;
    }

    const attachmentUrls: string[] = [];
    if (files.length > 0) {
      setUploading(true);
      try {
        for (const f of files) {
          attachmentUrls.push(await apiUploadFile(f));
        }
      } catch (err) {
        setUploading(false);
        await notify.alert(err instanceof Error ? err.message : 'Failed to upload attachment', 'error');
        return;
      }
      setUploading(false);
    }

    postJobMutation.mutate(attachmentUrls.join(','));
  };

  return (
    <DashboardLayout role="CLIENT" title="Post a New Job" subtitle="Describe your project and attract top freelancers.">
      <form onSubmit={handleSubmit} className="glass-card mx-auto max-w-3xl space-y-6 p-8">
        <div>
          <h3 className="mb-4 font-heading text-lg font-extrabold text-primary">1. Project Overview</h3>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-bold">Job Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Build an E-Commerce Web Application"
                className="w-full rounded-xl border border-stone-200 px-4 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-primary"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-heading text-lg font-extrabold text-primary">2. Scope &amp; Attachments</h3>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-bold">Project Description *</label>
              <textarea
                required
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe deliverables, tech stack, and goals..."
                className="w-full rounded-xl border border-stone-200 px-4 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/70 p-6 text-center hover:border-primary">
              <CloudUpload className="mb-2 h-8 w-8 text-primary" />
              <span className="text-sm font-bold text-text-main">Click to attach reference files</span>
              <span className="text-xs text-text-muted">Images, PDF, PPT/PPTX up to 10MB</span>
              <input
                type="file"
                multiple
                onChange={(e) => {
                  if (e.target.files) setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>

            {files.length > 0 && (
              <div className="space-y-2">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-2 text-sm"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <FileIcon className="h-4 w-4 text-stone-500" /> {file.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiles(files.filter((_, i) => i !== idx))}
                      className="cursor-pointer text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-heading text-lg font-extrabold text-primary">3. Budget &amp; Timeline</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold">Estimated Budget (LKR) *</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="50000"
                className="w-full rounded-xl border border-stone-200 px-4 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold">Project Duration</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-primary"
              >
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={uploading || postJobMutation.isPending}
            className="cursor-pointer rounded-full bg-primary px-8 py-3 font-heading text-sm font-bold text-white shadow-md hover:bg-primary-dark disabled:opacity-50"
          >
            {uploading ? 'Uploading files...' : postJobMutation.isPending ? 'Posting...' : 'Post Project Now'}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
