import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, CheckCircle2, Copy, ExternalLink, FileSpreadsheet, Mail, Phone, X } from 'lucide-react';
import {
  buildMailtoUrl,
  buildWhatsappUrl,
  NUTZYCRAFT_CONTACT,
} from '../../data/contact';
import { submitProjectLead, type ProjectLead } from '../../utils/leadsStore';
import { useSmoothScroll } from '../../providers/SmoothScrollProvider';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot } from '../mascot/NutzyMascot';

export interface BriefPrefill {
  service?: string;
  estimate?: string;
  referenceProject?: string;
  budgetTag?: string;
}

interface ProjectBriefModalProps {
  open: boolean;
  prefill: BriefPrefill | null;
  onClose: () => void;
  onOpenLeadsViewer?: () => void;
}

const SERVICE_OPTIONS = [
  'Website',
  'Web App',
  'Mobile App',
  'Business ERP',
  'AI Agent',
  'Custom ML',
  'Automation',
];

const BUDGET_OPTIONS = [
  'Rs. 10k–35k (Website)',
  'Rs. 35k–150k (System / App)',
  'Rs. 150k–450k (Full + AI)',
  'Rs. 450k+ / $1,500+ (Global)',
];

export function ProjectBriefModal({
  open,
  prefill,
  onClose,
  onOpenLeadsViewer,
}: ProjectBriefModalProps) {
  const { lockScroll, unlockScroll } = useSmoothScroll();

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [selectedService, setSelectedService] = useState('Website');
  const [budget, setBudget] = useState('Rs. 10k–35k (Website)');
  const [brief, setBrief] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedLead, setSavedLead] = useState<ProjectLead | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync prefill whenever modal opens
  useEffect(() => {
    if (!open) return;
    lockScroll();
    setSaving(false);
    setSavedLead(null);
    setSubmitted(false);
    setCopied(false);

    if (prefill?.service) {
      const matched = SERVICE_OPTIONS.find((opt) =>
        prefill.service!.toLowerCase().includes(opt.toLowerCase().split(' ')[0]),
      );
      setSelectedService(matched ?? 'Web App');
    }

    if (prefill?.budgetTag && BUDGET_OPTIONS.includes(prefill.budgetTag)) {
      setBudget(prefill.budgetTag);
    }

    const lines: string[] = [];
    if (prefill?.referenceProject) {
      lines.push(`Reference project: ${prefill.referenceProject}`);
    }
    if (prefill?.estimate) {
      lines.push(`Scope estimate: ${prefill.estimate}`);
    }
    if (prefill?.service && !SERVICE_OPTIONS.includes(prefill.service)) {
      lines.push(`Focus area: ${prefill.service}`);
    }
    if (lines.length > 0) {
      setBrief(lines.join('\n') + '\n\nGoals & timeline: ');
    }

    return () => {
      unlockScroll();
    };
  }, [open, prefill, lockScroll, unlockScroll]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const formattedBriefText = [
    `NutzyCraft Sri Lanka — Project Brief`,
    `Name: ${name || 'N/A'}`,
    `Email / WhatsApp: ${contact || 'N/A'}`,
    `Service: ${selectedService}`,
    `Budget: ${budget}`,
    `Details:\n${brief || 'Looking to discuss a new software / AI project.'}`,
  ].join('\n');

  const whatsappUrl = buildWhatsappUrl(formattedBriefText);
  const mailtoUrl = buildMailtoUrl(
    `Project Brief — ${selectedService} (${name || 'New Client'})`,
    formattedBriefText,
  );

  const handleCopy = async () => {
    soundEngine.playClick();
    try {
      await navigator.clipboard.writeText(formattedBriefText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="brief-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            data-lenis-prevent
            className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-[28px] shadow-2xl border border-black/[0.06] p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label="Close project brief modal"
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[#F4F4F5] hover:bg-[#E5E5E7] flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            {!submitted ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (saving) return;
                  setSaving(true);
                  const created = await submitProjectLead({
                    name,
                    contact,
                    service: selectedService,
                    budget,
                    brief,
                  });
                  setSavedLead(created);
                  setSaving(false);
                  soundEngine.playPop();
                  setSubmitted(true);
                }}
                className="space-y-5"
              >
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-[#0066FF]">
                    Start a Project
                  </p>
                  <h3
                    id="brief-modal-title"
                    className="text-[24px] sm:text-[28px] font-medium tracking-[-0.025em] text-[#111111] mt-1"
                  >
                    Tell our engineers what you&apos;re building.
                  </h3>
                  <p className="text-[13.5px] text-[#6B7280] mt-1">
                    We reply within 1 business day ({NUTZYCRAFT_CONTACT.businessHours}). Or reach us directly at{' '}
                    <a
                      href={NUTZYCRAFT_CONTACT.phoneHref}
                      className="text-[#111111] font-medium hover:underline tabular-nums"
                    >
                      {NUTZYCRAFT_CONTACT.phoneDisplay}
                    </a>{' '}
                    ·{' '}
                    <a
                      href={NUTZYCRAFT_CONTACT.emailHref}
                      className="text-[#111111] font-medium hover:underline"
                    >
                      {NUTZYCRAFT_CONTACT.email}
                    </a>
                    .
                  </p>
                </div>

                {/* Name & Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[12.5px] font-medium text-[#111111] mb-1.5">
                      Your name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Kavinda Perera"
                      className="w-full rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#111111]/25 focus:bg-white px-3.5 py-2.5 text-[14px] text-[#111111] outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-medium text-[#111111] mb-1.5">
                      Email or WhatsApp
                    </label>
                    <input
                      type="text"
                      required
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder={NUTZYCRAFT_CONTACT.phoneDisplay}
                      className="w-full rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#111111]/25 focus:bg-white px-3.5 py-2.5 text-[14px] text-[#111111] outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Service Selector Pills */}
                <div>
                  <label className="block text-[12.5px] font-medium text-[#111111] mb-2">
                    What are we building?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SERVICE_OPTIONS.map((opt) => {
                      const active = selectedService === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setSelectedService(opt);
                          }}
                          className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all cursor-pointer ${
                            active
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#F4F4F5] text-[#4B5563] hover:bg-[#E7E7EA]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Budget Selector */}
                <div>
                  <label className="block text-[12.5px] font-medium text-[#111111] mb-2">
                    Estimated budget range
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {BUDGET_OPTIONS.map((opt) => {
                      const active = budget === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setBudget(opt);
                          }}
                          className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all cursor-pointer tabular-nums ${
                            active
                              ? 'bg-[#0066FF] text-white'
                              : 'bg-[#F4F4F5] text-[#4B5563] hover:bg-[#E7E7EA]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Project Brief Textarea */}
                <div>
                  <label className="block text-[12.5px] font-medium text-[#111111] mb-1.5">
                    Project brief
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={brief}
                    onChange={(e) => setBrief(e.target.value)}
                    placeholder="Share your target users, must-have features, or target launch date..."
                    className="w-full rounded-xl bg-[#F5F5F7] border border-transparent focus:border-[#111111]/25 focus:bg-white px-3.5 py-2.5 text-[14px] text-[#111111] outline-none transition-all resize-none"
                  />
                </div>

                <div className="pt-1 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-full text-[13.5px] font-medium text-[#6B7280] hover:text-[#111111] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-full bg-[#111111] hover:opacity-90 disabled:opacity-50 text-white text-[13.5px] font-medium transition-opacity cursor-pointer"
                  >
                    {saving ? 'Saving brief...' : 'Submit Project Brief'}
                  </button>
                </div>
              </form>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-4 text-center flex flex-col items-center"
              >
                <NutzyMascot size={92} mood="happy" />

                <h3 className="text-[24px] font-medium tracking-tight text-[#111111] mt-4">
                  Brief saved, {name.split(' ')[0] || 'friend'}!
                </h3>
                {savedLead && (
                  <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/70 text-[12px] font-medium text-emerald-700">
                    <CheckCircle2 size={13} />
                    <span>
                      Ref {savedLead.id}
                      {savedLead.syncedToSheet
                        ? ' · Saved to Google Sheet'
                        : savedLead.savedToCsv
                          ? ' · Saved to Excel CSV'
                          : ' · Saved to Leads Log'}
                    </span>
                  </div>
                )}
                <p className="text-[14px] text-[#6B7280] mt-2 max-w-sm leading-relaxed">
                  You can also send this brief straight to our Sri Lanka engineering desk on WhatsApp ({NUTZYCRAFT_CONTACT.phoneDisplay}) or via email ({NUTZYCRAFT_CONTACT.email}).
                </p>

                <pre className="w-full mt-5 p-4 rounded-2xl bg-[#F5F5F7] border border-black/[0.05] text-left text-[12px] font-mono-code text-[#111111]/85 whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {formattedBriefText}
                </pre>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F4F4F5] hover:bg-[#E7E7EA] text-[#111111] text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy Brief'}</span>
                  </button>

                  <a
                    href={mailtoUrl}
                    onClick={() => soundEngine.playClick()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F4F4F5] hover:bg-[#E7E7EA] text-[#111111] text-[13px] font-medium transition-colors"
                  >
                    <Mail size={14} />
                    <span>Email Brief</span>
                  </a>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => soundEngine.playClick()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] hover:opacity-90 text-white text-[13px] font-medium transition-opacity"
                  >
                    <Phone size={14} />
                    <span>Send via WhatsApp</span>
                    <ExternalLink size={13} />
                  </a>
                </div>

                {onOpenLeadsViewer && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenLeadsViewer();
                    }}
                    className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#6B7280] hover:text-[#111111] transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet size={13} />
                    <span>View saved briefs &amp; Excel export →</span>
                  </button>
                )}
              </motion.div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
