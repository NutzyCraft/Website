import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Link2,
  MessageCircle,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteLead,
  downloadLeadsAsExcelCsv,
  getGoogleSheetsWebhookUrl,
  GOOGLE_APPS_SCRIPT_SNIPPET,
  loadAllLeads,
  sendTestGoogleSheetRow,
  setGoogleSheetsWebhookUrl,
  subscribeLeadsChanged,
  updateLeadStatus,
  type LeadStatus,
  type ProjectLead,
} from '../../utils/leadsStore';
import { useSmoothScroll } from '../../providers/SmoothScrollProvider';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot } from '../mascot/NutzyMascot';

interface LeadsAdminDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenTestBrief: () => void;
}

const STATUS_CYCLE: LeadStatus[] = ['New', 'Contacted', 'Won'];

function buildClientWhatsappReply(lead: ProjectLead): string | null {
  const digits = lead.contact.replace(/[^\d]/g, '');
  if (digits.length < 9) return null;
  const intl = digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
  const msg = `Hi ${lead.name}, thanks for reaching out to NutzyCraft regarding ${lead.service} (${lead.budget}). Our engineers reviewed your brief (${lead.id}) — when is a good time for a quick chat?`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}

export function LeadsAdminDrawer({
  open,
  onClose,
  onOpenTestBrief,
}: LeadsAdminDrawerProps) {
  const { lockScroll, unlockScroll } = useSmoothScroll();

  const [tab, setTab] = useState<'leads' | 'sheets'>('leads');
  const [leads, setLeads] = useState<ProjectLead[]>([]);
  const [csvAvailable, setCsvAvailable] = useState(false);
  const [filter, setFilter] = useState<'All' | LeadStatus>('All');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Google Sheets setup state
  const [webhookInput, setWebhookInput] = useState('');
  const [savedWebhook, setSavedWebhook] = useState('');
  const [scriptCopied, setScriptCopied] = useState(false);
  const [sheetStatusMsg, setSheetStatusMsg] = useState<string | null>(null);
  const [testingSheet, setTestingSheet] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await loadAllLeads();
    setLeads(res.leads);
    setCsvAvailable(res.csvAvailable);
    const url = getGoogleSheetsWebhookUrl();
    setSavedWebhook(url);
    setWebhookInput(url);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    lockScroll();
    void refresh();
    const unsub = subscribeLeadsChanged(() => {
      void refresh();
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      unsub();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, lockScroll, unlockScroll, onClose, refresh]);

  const filteredLeads =
    filter === 'All' ? leads : leads.filter((lead) => lead.status === filter);

  const handleCycleStatus = async (lead: ProjectLead) => {
    soundEngine.playClick();
    const nextIdx = (STATUS_CYCLE.indexOf(lead.status) + 1) % STATUS_CYCLE.length;
    await updateLeadStatus(lead.id, STATUS_CYCLE[nextIdx]);
    void refresh();
  };

  const handleDelete = async (id: string) => {
    soundEngine.playClick();
    await deleteLead(id);
    void refresh();
  };

  const handleCopyLead = async (lead: ProjectLead) => {
    soundEngine.playClick();
    const text = `${lead.id} | ${lead.name} (${lead.contact}) | ${lead.service} | ${lead.budget}\n${lead.brief}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(lead.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === lead.id ? null : cur));
      }, 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const handleSaveWebhook = async (sendTest: boolean) => {
    soundEngine.playClick();
    const trimmed = webhookInput.trim();
    setGoogleSheetsWebhookUrl(trimmed);
    setSavedWebhook(trimmed);

    if (!trimmed) {
      setSheetStatusMsg('Google Sheets webhook cleared.');
      return;
    }

    if (sendTest) {
      setTestingSheet(true);
      setSheetStatusMsg(null);
      const ok = await sendTestGoogleSheetRow(trimmed);
      setTestingSheet(false);
      setSheetStatusMsg(
        ok
          ? 'Saved & sent a test row to your Google Sheet! Check your sheet now.'
          : 'Could not reach that URL. Make sure access is set to "Anyone" in Apps Script.',
      );
    } else {
      setSheetStatusMsg('Google Sheets Web App URL saved.');
    }
  };

  const handleCopyScript = async () => {
    soundEngine.playClick();
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_SNIPPET);
      setScriptCopied(true);
      window.setTimeout(() => setScriptCopied(false), 2000);
    } catch {
      setScriptCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[72] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leads-admin-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />

          {/* Slide-Over Leads & Excel Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            data-lenis-prevent
            className="relative z-10 max-w-2xl w-full bg-white shadow-2xl h-full flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 sm:p-7 pb-4 border-b border-[#EFEFEF] shrink-0">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#111111] bg-[#F4F4F5] px-2.5 py-1 rounded-full">
                    <FileSpreadsheet size={13} />
                    <span>Leads &amp; Excel Storage</span>
                  </span>
                  <h2
                    id="leads-admin-title"
                    className="text-[24px] font-medium tracking-[-0.025em] text-[#111111] mt-2 leading-tight"
                  >
                    Project Brief Submissions
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                  }}
                  aria-label="Close leads panel"
                  className="w-9 h-9 rounded-full bg-[#F4F4F5] hover:bg-[#E5E5E7] flex items-center justify-center text-[#111111] transition-colors cursor-pointer shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Active Storage Destinations Status Strip */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px]">
                {csvAvailable && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200/70">
                    <CheckCircle2 size={12} />
                    <span>Auto-saving to leads/project-briefs.csv</span>
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium border ${
                    savedWebhook
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                      : 'bg-[#F5F5F7] text-[#6B7280] border-black/[0.05]'
                  }`}
                >
                  <Link2 size={12} />
                  <span>
                    {savedWebhook
                      ? 'Google Sheet Live Sync: ON'
                      : 'Google Sheet Sync: Not linked yet'}
                  </span>
                </span>
              </div>

              {/* Tabs */}
              <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="bg-[#F4F4F5] p-1 rounded-full inline-flex text-[12.5px] font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setTab('leads');
                    }}
                    className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                      tab === 'leads'
                        ? 'bg-white text-[#111111] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111111]'
                    }`}
                  >
                    Saved Briefs ({leads.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setTab('sheets');
                    }}
                    className={`px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                      tab === 'sheets'
                        ? 'bg-white text-[#111111] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111111]'
                    }`}
                  >
                    Connect Google Sheet
                  </button>
                </div>

                {tab === 'leads' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        void refresh();
                      }}
                      aria-label="Refresh leads"
                      className="w-9 h-9 rounded-full bg-[#F4F4F5] hover:bg-[#E7E7EB] flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
                    >
                      <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                    </button>
                    <button
                      type="button"
                      disabled={leads.length === 0}
                      onClick={() => {
                        soundEngine.playClick();
                        downloadLeadsAsExcelCsv(leads);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-[#111111] hover:opacity-90 disabled:opacity-35 text-white px-4 py-2 text-[12.5px] font-medium transition-opacity cursor-pointer"
                    >
                      <Download size={14} />
                      <span>Download Excel (.csv)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-7">
              {tab === 'leads' ? (
                <div>
                  {/* Filter Pills */}
                  {leads.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-5">
                      {(['All', 'New', 'Contacted', 'Won'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setFilter(status);
                          }}
                          className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                            filter === status
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#F4F4F5] text-[#6B7280] hover:text-[#111111]'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  )}

                  {filteredLeads.length === 0 ? (
                    <div className="py-12 text-center flex flex-col items-center">
                      <NutzyMascot size={70} mood="curious" trackCursor={false} />
                      <p className="text-[16px] font-medium text-[#111111] mt-4">
                        {leads.length === 0
                          ? 'No project briefs submitted yet'
                          : `No leads marked "${filter}"`}
                      </p>
                      <p className="text-[13.5px] text-[#6B7280] mt-1 max-w-sm leading-relaxed">
                        Submit a brief from &ldquo;Start a project&rdquo; and it will appear right here and auto-save into your Excel CSV sheet.
                      </p>
                      {leads.length === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenTestBrief();
                          }}
                          className="mt-5 rounded-full bg-[#111111] hover:opacity-90 text-white px-5 py-2.5 text-[13px] font-medium cursor-pointer"
                        >
                          Try submitting a brief
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredLeads.map((lead) => {
                        const waReply = buildClientWhatsappReply(lead);
                        const statusStyle =
                          lead.status === 'Won'
                            ? 'bg-emerald-100 text-emerald-800'
                            : lead.status === 'Contacted'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-[#111111] text-white';

                        return (
                          <div
                            key={lead.id}
                            className="rounded-2xl bg-[#F5F5F7] border border-black/[0.05] p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-[15px] font-semibold text-[#111111]">
                                    {lead.name}
                                  </p>
                                  <span className="text-[11.5px] font-mono-code text-[#9CA3AF]">
                                    {lead.id}
                                  </span>
                                </div>
                                <p className="text-[13px] text-[#52525B] mt-0.5 tabular-nums">
                                  {lead.contact}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => void handleCycleStatus(lead)}
                                title="Click to change status (New → Contacted → Won)"
                                className={`px-3 py-1 rounded-full text-[11.5px] font-semibold transition-opacity hover:opacity-85 cursor-pointer shrink-0 ${statusStyle}`}
                              >
                                {lead.status}
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[12px]">
                              <span className="px-2.5 py-1 rounded-lg bg-white text-[#111111] font-medium border border-black/[0.04]">
                                {lead.service}
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-white text-[#52525B] font-medium border border-black/[0.04] tabular-nums">
                                {lead.budget}
                              </span>
                              <span className="text-[#9CA3AF] ml-auto tabular-nums">
                                {new Date(lead.submittedAt).toLocaleString()}
                              </span>
                            </div>

                            <p className="text-[13px] text-[#3F3F46] bg-white rounded-xl p-3 border border-black/[0.04] whitespace-pre-wrap leading-relaxed">
                              {lead.brief}
                            </p>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <div className="flex items-center gap-2 text-[11.5px] text-[#71717A]">
                                {lead.savedToCsv && <span>Saved to CSV</span>}
                                {lead.syncedToSheet && <span>· Synced to Sheet</span>}
                              </div>

                              <div className="flex items-center gap-1.5">
                                {waReply && (
                                  <a
                                    href={waReply}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => soundEngine.playClick()}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-[#111111] text-[#111111] hover:text-white border border-black/[0.06] text-[12px] font-medium transition-colors"
                                  >
                                    <MessageCircle size={12} />
                                    <span>WhatsApp</span>
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleCopyLead(lead)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-black/5 border border-black/[0.06] text-[12px] font-medium text-[#111111] cursor-pointer"
                                >
                                  {copiedId === lead.id ? (
                                    <Check size={12} className="text-emerald-600" />
                                  ) : (
                                    <Copy size={12} />
                                  )}
                                  <span>{copiedId === lead.id ? 'Copied' : 'Copy'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(lead.id)}
                                  aria-label={`Delete lead ${lead.id}`}
                                  className="w-8 h-8 rounded-full bg-white hover:bg-red-50 hover:text-red-600 border border-black/[0.06] flex items-center justify-center text-[#71717A] transition-colors cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-[17px] font-semibold text-[#111111]">
                      Auto-save every live website inquiry to Google Sheets
                    </h3>
                    <p className="text-[13.5px] text-[#6B7280] mt-1 leading-relaxed">
                      On your laptop, submissions already save automatically to{' '}
                      <code className="font-mono-code text-[12px] bg-[#F4F4F5] px-1.5 py-0.5 rounded">
                        nutzycraft-web/leads/project-briefs.csv
                      </code>
                      . To watch every real customer submission live from anywhere once deployed online, connect a free Google Sheet in 2 minutes:
                    </p>
                  </div>

                  {/* Webhook URL Input */}
                  <div className="rounded-2xl bg-[#F5F5F7] border border-black/[0.05] p-4 space-y-3">
                    <label className="block text-[12.5px] font-semibold text-[#111111]">
                      Google Apps Script Web App URL
                    </label>
                    <input
                      type="url"
                      value={webhookInput}
                      onChange={(e) => setWebhookInput(e.target.value)}
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="w-full rounded-xl bg-white border border-black/[0.08] focus:border-[#111111]/40 px-3.5 py-2.5 text-[13px] font-mono-code text-[#111111] outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={testingSheet}
                        onClick={() => void handleSaveWebhook(true)}
                        className="rounded-full bg-[#111111] hover:opacity-90 disabled:opacity-50 text-white px-4 py-2 text-[12.5px] font-medium cursor-pointer"
                      >
                        {testingSheet ? 'Sending test row...' : 'Save & Send Test Row'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveWebhook(false)}
                        className="rounded-full bg-white hover:bg-black/5 border border-black/[0.08] text-[#111111] px-4 py-2 text-[12.5px] font-medium cursor-pointer"
                      >
                        Save URL Only
                      </button>
                    </div>
                    {sheetStatusMsg && (
                      <p className="text-[12.5px] text-[#111111] font-medium">
                        {sheetStatusMsg}
                      </p>
                    )}
                  </div>

                  {/* 4-Step Guide */}
                  <ol className="space-y-2 text-[13.5px] text-[#52525B] list-decimal list-inside leading-relaxed">
                    <li>
                      Create a new spreadsheet at <strong className="text-[#111111]">sheets.new</strong> (name it <em>NutzyCraft Leads</em>).
                    </li>
                    <li>
                      Click <strong className="text-[#111111]">Extensions → Apps Script</strong> and paste the code below.
                    </li>
                    <li>
                      Click <strong className="text-[#111111]">Deploy → New deployment → Web app</strong>, set <em>Execute as: Me</em> and <em>Who has access: Anyone</em>.
                    </li>
                    <li>
                      Copy the <code className="font-mono-code text-[12px]">/exec</code> URL, paste it above (or into <code className="font-mono-code text-[12px]">.env</code> as <code className="font-mono-code text-[12px]">VITE_GOOGLE_SHEETS_WEBHOOK_URL</code> for all visitors in production).
                    </li>
                  </ol>

                  {/* Copyable Apps Script Code */}
                  <div className="rounded-2xl bg-[#0B0B0D] text-white/90 p-4 relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11.5px] font-mono-code text-white/50">
                        Code.gs (Google Apps Script)
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyScript()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 px-3 py-1 text-[11.5px] font-medium text-white cursor-pointer"
                      >
                        {scriptCopied ? <Check size={12} /> : <Copy size={12} />}
                        <span>{scriptCopied ? 'Copied' : 'Copy Code'}</span>
                      </button>
                    </div>
                    <pre className="text-[11.5px] font-mono-code leading-relaxed overflow-x-auto text-white/85">
                      {GOOGLE_APPS_SCRIPT_SNIPPET}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
