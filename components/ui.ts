// Shared looks for the dark design, so every card and button matches.
const pill =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40";

export const btn = {
  // White pill: the main action (like "Get started" on vercel.com).
  primary: `${pill} bg-white px-6 py-3 text-base text-black hover:bg-slate-200`,
  // Dark pill with a thin border: the second action.
  secondary: `${pill} border border-white/15 bg-white/[0.06] px-6 py-3 text-base text-white backdrop-blur hover:bg-white/[0.12]`,
  // Small pills for the top bar.
  small: `${pill} bg-white px-4 py-2 text-sm text-black hover:bg-slate-200`,
  smallGhost: `${pill} border border-white/15 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10`,
  // Approve and Reject keep their colours: green = yes, red = no.
  ok: `${pill} bg-emerald-500 px-8 py-3.5 text-xl text-black hover:bg-emerald-400`,
  danger: `${pill} bg-red-600 px-8 py-3.5 text-xl text-white hover:bg-red-500`,
};

// Small uppercase mono label (like "HARGEISA / HORN OF AFRICA" on cassivelle.com).
export const monoLabel = "font-mono text-xs font-medium tracking-[0.2em] text-slate-500 uppercase";

// A text box.
export const field =
  "block w-full rounded-xl border border-white/10 bg-[#060606] px-4 py-3 text-lg text-white outline-none placeholder:text-slate-600 focus:border-white/40";
