import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export type NotifyType = 'success' | 'error' | 'info' | 'warning';

interface ModalState {
  mode: 'alert' | 'confirm' | 'prompt';
  message: string;
  type: NotifyType;
  defaultValue?: string;
  resolve: (value: unknown) => void;
}

interface ToastItem {
  id: number;
  message: string;
  type: NotifyType;
}

interface NotifyContextValue {
  alert: (message: string, type?: NotifyType) => Promise<void>;
  confirm: (message: string, type?: NotifyType) => Promise<boolean>;
  prompt: (message: string, defaultValue?: string, type?: NotifyType) => Promise<string | null>;
  toast: (message: string, type?: NotifyType) => void;
}

const NotifyContext = createContext<NotifyContextValue | null>(null);

function inferType(msg: string, explicit?: NotifyType): NotifyType {
  if (explicit) return explicit;
  const lower = msg.toLowerCase();
  if (lower.includes('success') || lower.includes('saved') || lower.includes('settled') || lower.includes('restored')) {
    return 'success';
  }
  if (lower.includes('fail') || lower.includes('error') || lower.includes('invalid') || lower.includes('cannot')) {
    return 'error';
  }
  if (lower.includes('sure') || lower.includes('confirm') || lower.includes('delete') || lower.includes('warning')) {
    return 'warning';
  }
  return 'info';
}

function TypeIcon({ type }: { type: NotifyType }) {
  if (type === 'success') return <CheckCircle2 className="h-7 w-7 text-on-brand" />;
  if (type === 'error') return <AlertCircle className="h-7 w-7 text-on-brand" />;
  if (type === 'warning') return <AlertTriangle className="h-7 w-7 text-on-brand" />;
  return <Info className="h-7 w-7 text-on-brand" />;
}

const ICON_BG: Record<NotifyType, string> = {
  success: 'bg-brand-tint-green',
  error: 'bg-brand-tint-coral',
  info: 'bg-brand-secondary',
  warning: 'bg-brand',
};

export function NotifyProvider({ children }: { children: React.ReactNode }) {
  const [modal, setModal] = useState<ModalState | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const alert = useCallback((message: string, type?: NotifyType) => {
    return new Promise<void>((resolve) => {
      setModal({ mode: 'alert', message, type: inferType(message, type), resolve: () => resolve() });
    });
  }, []);

  const confirm = useCallback((message: string, type?: NotifyType) => {
    return new Promise<boolean>((resolve) => {
      setModal({
        mode: 'confirm',
        message,
        type: inferType(message, type ?? 'warning'),
        resolve: (val) => resolve(Boolean(val)),
      });
    });
  }, []);

  const prompt = useCallback((message: string, defaultValue = '', type?: NotifyType) => {
    return new Promise<string | null>((resolve) => {
      setPromptValue(defaultValue);
      setModal({
        mode: 'prompt',
        message,
        defaultValue,
        type: inferType(message, type ?? 'info'),
        resolve: (val) => resolve(typeof val === 'string' ? val : null),
      });
    });
  }, []);

  const toast = useCallback((message: string, type?: NotifyType) => {
    const id = Date.now() + Math.random();
    const resolvedType = inferType(message, type);
    setToasts((prev) => [...prev, { id, message, type: resolvedType }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const closeModal = (result: unknown) => {
    const current = modal;
    setModal(null);
    current?.resolve(result);
  };

  return (
    <NotifyContext.Provider value={{ alert, confirm, prompt, toast }}>
      {children}

      {modal && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-scrim-warm/35 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeModal(modal.mode === 'confirm' ? false : modal.mode === 'prompt' ? null : undefined);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border-2 border-line-glass bg-surface-raised p-7 text-center shadow-2xl">
            <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${ICON_BG[modal.type]}`}>
              <TypeIcon type={modal.type} />
            </div>
            <p className="mb-5 whitespace-pre-wrap break-words text-base font-medium text-fg">
              {modal.message}
            </p>
            {modal.mode === 'prompt' && (
              <input
                type="text"
                autoFocus
                value={promptValue}
                onChange={(e) => setPromptValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') closeModal(promptValue);
                  if (e.key === 'Escape') closeModal(null);
                }}
                className="mb-5 w-full rounded-xl border-2 border-line px-3.5 py-2.5 text-sm outline-none focus:border-brand"
              />
            )}
            <div className="flex justify-center gap-3">
              {modal.mode !== 'alert' && (
                <button
                  type="button"
                  onClick={() => closeModal(modal.mode === 'confirm' ? false : null)}
                  className="cursor-pointer rounded-full border-2 border-line px-6 py-2.5 font-heading text-sm font-bold text-fg-muted transition hover:border-brand hover:text-brand"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={() => closeModal(modal.mode === 'confirm' ? true : modal.mode === 'prompt' ? promptValue : undefined)}
                className="cursor-pointer rounded-full bg-brand px-7 py-2.5 font-heading text-sm font-bold text-on-brand shadow-md transition hover:-translate-y-0.5 hover:bg-brand-strong"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[99998] flex flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-2.5 rounded-2xl border border-line-glass bg-surface-raised px-4 py-3 text-sm font-semibold text-fg shadow-lg"
            >
              <span className={`flex h-7 w-7 items-center justify-center rounded-full ${ICON_BG[t.type]}`}>
                <TypeIcon type={t.type} />
              </span>
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      )}
    </NotifyContext.Provider>
  );
}

export function useNotify(): NotifyContextValue {
  const ctx = useContext(NotifyContext);
  if (!ctx) throw new Error('useNotify must be used inside NotifyProvider');
  return ctx;
}
