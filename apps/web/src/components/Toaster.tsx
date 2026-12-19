"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { CircleCheck, CircleX, ExternalLink, LoaderCircle, X } from "lucide-react";

export type ToastKind = "pending" | "success" | "error";
export type Toast = {
  id: number;
  kind: ToastKind;
  title: string;
  body?: string;
  href?: string;
  hrefLabel?: string;
};
type ToastInput = Omit<Toast, "id">;

type Ctx = {
  show: (t: ToastInput) => number;
  update: (id: number, t: Partial<ToastInput>) => void;
  dismiss: (id: number) => void;
};

const ToastCtx = createContext<Ctx | null>(null);

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

const AUTO_HIDE_MS: Record<ToastKind, number | undefined> = { pending: undefined, success: 7000, error: 10000 };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((ts) => ts.filter((t) => t.id !== id));
  }, []);

  const schedule = useCallback(
    (id: number, kind: ToastKind) => {
      clearTimeout(timers.current.get(id));
      const ms = AUTO_HIDE_MS[kind];
      if (ms) timers.current.set(id, setTimeout(() => dismiss(id), ms));
    },
    [dismiss],
  );

  const show = useCallback(
    (t: ToastInput) => {
      const id = ++seq.current;
      setToasts((ts) => [...ts.slice(-3), { ...t, id }]);
      schedule(id, t.kind);
      return id;
    },
    [schedule],
  );

  const update = useCallback(
    (id: number, patch: Partial<ToastInput>) => {
      setToasts((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));
      if (patch.kind) schedule(id, patch.kind);
    },
    [schedule],
  );

  const value = useMemo(() => ({ show, update, dismiss }), [show, update, dismiss]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-[min(380px,calc(100vw-2.5rem))] flex-col gap-2.5"
      >
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function ToastCard({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  // Crossfade icons with blur as the tx moves pending → success | error
  const icon = (
    <span className="icon-swap">
      <LoaderCircle data-on={toast.kind === "pending"} className="size-5 animate-spin text-accent" strokeWidth={1.75} />
      <CircleCheck data-on={toast.kind === "success"} className="size-5 text-good" strokeWidth={1.75} />
      <CircleX data-on={toast.kind === "error"} className="size-5 text-bad" strokeWidth={1.75} />
    </span>
  );
  return (
    <div
      role="status"
      className="pointer-events-auto flex animate-toast-in gap-3 rounded-2xl border border-line-strong bg-raised/90 p-4 shadow-[var(--shadow-lift)] backdrop-blur-xl"
    >
      <div className="pt-0.5">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{toast.title}</p>
        {toast.body && <p className="mt-0.5 break-words text-[13px] leading-snug text-muted">{toast.body}</p>}
        {toast.href && (
          <a
            href={toast.href}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:text-accent-strong"
          >
            {toast.hrefLabel ?? "Explorer'da gör"}
            <ExternalLink className="size-3.5" strokeWidth={2} />
          </a>
        )}
      </div>
      <button
        onClick={onClose}
        aria-label="Kapat"
        className="hit -m-1 h-fit rounded-full p-1 text-faint transition-colors hover:bg-white/10 hover:text-ink"
      >
        <X className="size-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}
