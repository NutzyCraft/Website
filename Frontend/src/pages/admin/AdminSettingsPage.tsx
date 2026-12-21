import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save, SlidersHorizontal } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useNotify } from '@/context/NotifyContext';
import { apiFetch } from '@/lib/api';
import type { SystemSettingsDTO } from '@/types/api';

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { alert, toast } = useNotify();

  const { data: settings, isLoading } = useQuery<SystemSettingsDTO>({
    queryKey: ['admin', 'settings'],
    queryFn: () => apiFetch<SystemSettingsDTO>('/api/admin/settings'),
  });

  const [siteName, setSiteName] = useState('Nutzy Craft');
  const [supportEmail, setSupportEmail] = useState('support@nutzycraft.com');
  const [platformFee, setPlatformFee] = useState('10');
  const [maintenanceMode, setMaintenanceMode] = useState('false');

  useEffect(() => {
    if (!settings) return;
    setSiteName(settings.siteName || 'Nutzy Craft');
    setSupportEmail(settings.supportEmail || 'support@nutzycraft.com');
    setPlatformFee(settings.platformFee || '10');
    setMaintenanceMode(settings.maintenanceMode || 'false');
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch<SystemSettingsDTO>('/api/admin/settings', {
        method: 'POST',
        body: JSON.stringify({
          siteName,
          supportEmail,
          platformFee,
          maintenanceMode,
        }),
      }),
    onSuccess: async () => {
      toast('Platform settings updated!', 'success');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
    },
    onError: async (err: unknown) => {
      await alert(err instanceof Error ? err.message : 'Failed to update settings.', 'error');
    },
  });

  return (
    <DashboardLayout
      role="ADMIN"
      title="Platform Settings"
      subtitle="Configure marketplace commission rate, support contact, and maintenance mode"
    >
      {isLoading ? (
        <div className="glass-panel p-12 flex items-center justify-center gap-2 text-fg/70 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-brand-strong" /> Loading system configuration...
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="glass-panel p-6 sm:p-8 max-w-2xl space-y-5"
        >
          <h2 className="text-base font-extrabold text-fg-strong flex items-center gap-2 border-b border-line-warm/10 pb-3">
            <SlidersHorizontal className="w-4 h-4 text-brand-strong" /> Global Configuration
          </h2>

          <div>
            <label className="block text-sm font-bold text-fg-strong mb-1.5">Site Name</label>
            <input
              type="text"
              required
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-fg-strong mb-1.5">Support Email</label>
            <input
              type="email"
              required
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-fg-strong mb-1.5">Platform Commission Fee (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.5"
              required
              value={platformFee}
              onChange={(e) => setPlatformFee(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface/85 text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-fg-strong mb-1.5">Maintenance Mode</label>
            <select
              value={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-line-warm/20 bg-surface text-sm text-fg-strong focus:outline-none focus:border-brand-strong"
            >
              <option value="false">Disabled (Platform Live)</option>
              <option value="true">Enabled (Maintenance Banner)</option>
            </select>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-ink text-on-brand text-sm font-bold hover:bg-brand-ink-hover disabled:opacity-60 cursor-pointer"
            >
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Settings
            </button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
