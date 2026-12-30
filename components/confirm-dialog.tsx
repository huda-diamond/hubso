// A confirmation window for important decisions (record a sale, reject it, ask for more proof).
// Escape or a click outside closes it; nothing happens until the notary confirms.
"use client";

import { useEffect } from "react";
import { btn } from "./ui";

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  tone,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  tone: "ok" | "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;
  const confirmClass = tone === "ok" ? btn.ok : tone === "danger" ? btn.danger : btn.primary;

  return (
    <div className="animate-fade-up fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0d0d0d] p-6 shadow-2xl shadow-black/70"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-2xl font-semibold tracking-tight text-white">
          {title}
        </h2>
        <div className="mt-3 flex flex-col gap-2 text-base leading-relaxed text-slate-300">{children}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onCancel} className={btn.secondary} autoFocus>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className={confirmClass}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
