import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { buildWhatsappUrl, NUTZYCRAFT_CONTACT } from '../../data/contact';
import { useSmoothScroll } from '../../providers/SmoothScrollProvider';
import { soundEngine } from '../../utils/soundEngine';
import { NutzyMascot } from '../mascot/NutzyMascot';

interface ContactDrawerProps {
  open: boolean;
  onClose: () => void;
  onStartBrief: () => void;
}

export function ContactDrawer({
  open,
  onClose,
  onStartBrief,
}: ContactDrawerProps) {
  const { lockScroll, unlockScroll } = useSmoothScroll();
  const [copiedField, setCopiedField] = useState<'phone' | 'email' | null>(null);

  useEffect(() => {
    if (!open) return;
    lockScroll();
    setCopiedField(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, lockScroll, unlockScroll, onClose]);

  const copyValue = async (field: 'phone' | 'email', text: string) => {
    soundEngine.playClick();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((cur) => (cur === field ? null : cur));
      }, 1800);
    } catch {
      setCopiedField(null);
    }
  };

  const directWhatsappHref = buildWhatsappUrl(
    'Hi NutzyCraft team, I would like to discuss a project.',
  );

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[65] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-drawer-title"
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
            className="fixed inset-0 bg-black/35 backdrop-blur-xs"
          />

          {/* Right Slide-Over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            data-lenis-prevent
            className="relative z-10 max-w-md w-full bg-white shadow-2xl h-full p-6 sm:p-8 overflow-y-auto flex flex-col justify-between"
          >
            <div>
              {/* Top Bar */}
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-[#0066FF] bg-[#0066FF]/10 px-3 py-1 rounded-full">
                  Get Connected
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                  }}
                  aria-label="Close contact panel"
                  className="w-9 h-9 rounded-full bg-[#F4F4F5] hover:bg-[#E5E5E7] flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Greeting Header */}
              <div className="mt-6 flex items-center gap-3.5">
                <NutzyMascot size={64} mood="happy" trackCursor={false} />
                <div>
                  <h2
                    id="contact-drawer-title"
                    className="text-[24px] font-medium tracking-[-0.025em] text-[#111111] leading-tight"
                  >
                    Talk to NutzyCraft
                  </h2>
                  <p className="text-[13.5px] text-[#6B7280] mt-1">
                    Direct Sri Lanka &amp; Bhopal, India studio desk (UTC+5:30).
                  </p>
                </div>
              </div>

              {/* Direct Contact Cards */}
              <div className="mt-7 space-y-3">
                {/* Phone / WhatsApp */}
                <div className="rounded-2xl bg-[#F5F5F7] border border-black/[0.04] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-[#111111] shadow-2xs">
                        <Phone size={16} />
                      </span>
                      <div>
                        <p className="text-[12px] font-medium text-[#6B7280]">
                          Phone &amp; WhatsApp
                        </p>
                        <a
                          href={NUTZYCRAFT_CONTACT.phoneHref}
                          onClick={() => soundEngine.playClick()}
                          className="text-[15px] font-semibold text-[#111111] hover:text-[#0066FF] transition-colors tabular-nums"
                        >
                          {NUTZYCRAFT_CONTACT.phoneDisplay}
                        </a>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        copyValue('phone', NUTZYCRAFT_CONTACT.phoneDisplay)
                      }
                      aria-label="Copy phone number"
                      className="w-8 h-8 rounded-lg bg-white hover:bg-black/5 flex items-center justify-center text-[#6B7280] hover:text-[#111111] transition-colors cursor-pointer"
                    >
                      {copiedField === 'phone' ? (
                        <Check size={14} className="text-emerald-600" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <a
                      href={NUTZYCRAFT_CONTACT.phoneHref}
                      onClick={() => soundEngine.playClick()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-black/[0.03] border border-black/[0.06] py-2 text-[12.5px] font-medium text-[#111111] transition-colors"
                    >
                      <Phone size={13} />
                      <span>Call Now</span>
                    </a>
                    <a
                      href={directWhatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => soundEngine.playClick()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] hover:opacity-90 py-2 text-[12.5px] font-medium text-white transition-opacity"
                    >
                      <MessageCircle size={13} />
                      <span>WhatsApp Chat</span>
                    </a>
                  </div>
                </div>

                {/* Email */}
                <div className="rounded-2xl bg-[#F5F5F7] border border-black/[0.04] p-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-[#111111] shadow-2xs shrink-0">
                      <Mail size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-[#6B7280]">
                        Email Us
                      </p>
                      <a
                        href={NUTZYCRAFT_CONTACT.emailHref}
                        onClick={() => soundEngine.playClick()}
                        className="text-[15px] font-semibold text-[#111111] hover:text-[#0066FF] transition-colors truncate block"
                      >
                        {NUTZYCRAFT_CONTACT.email}
                      </a>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyValue('email', NUTZYCRAFT_CONTACT.email)}
                    aria-label="Copy email address"
                    className="w-8 h-8 rounded-lg bg-white hover:bg-black/5 flex items-center justify-center text-[#6B7280] hover:text-[#111111] transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedField === 'email' ? (
                      <Check size={14} className="text-emerald-600" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                </div>

                {/* Business Hours */}
                <div className="rounded-2xl bg-[#F5F5F7] border border-black/[0.04] p-4 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-[#111111] shadow-2xs shrink-0">
                    <Clock size={16} />
                  </span>
                  <div>
                    <p className="text-[12px] font-medium text-[#6B7280]">
                      Business Hours
                    </p>
                    <p className="text-[14px] font-semibold text-[#111111]">
                      {NUTZYCRAFT_CONTACT.businessHours}
                    </p>
                  </div>
                </div>

                {/* Location / Legal Entity */}
                <div className="rounded-2xl bg-[#F5F5F7] border border-black/[0.04] p-4 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-[#111111] shadow-2xs shrink-0">
                    <MapPin size={16} />
                  </span>
                  <div>
                    <p className="text-[12px] font-medium text-[#6B7280]">
                      Registered Studio
                    </p>
                    <p className="text-[14px] font-semibold text-[#111111]">
                      {NUTZYCRAFT_CONTACT.companyName} · {NUTZYCRAFT_CONTACT.location}
                    </p>
                  </div>
                </div>
              </div>

              {/* Official Social Channels */}
              <div className="mt-7 pt-6 border-t border-[#EEEEEE]">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF] mb-3">
                  Official Channels
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {NUTZYCRAFT_CONTACT.socials.map((social) => (
                    <a
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => soundEngine.playClick()}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] hover:bg-[#EAEAEF] text-[13.5px] font-medium text-[#111111] transition-colors"
                    >
                      <span>{social.label}</span>
                      <ExternalLink size={13} className="text-[#6B7280]" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom CTA */}
            <div className="mt-8 pt-5 border-t border-[#EEEEEE]">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onStartBrief();
                }}
                className="w-full bg-[#111111] hover:opacity-90 text-white rounded-full py-3.5 px-6 text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer"
              >
                <span>Start a Project Brief</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
