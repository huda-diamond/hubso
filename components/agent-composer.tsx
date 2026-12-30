// The AI input. Closed, it is only the ✦ symbol: nothing else. A click on ✦ opens the panel with everything:
// attach the PDF, voice typing, the notary name, suggested prompts, the message to Hubso and Send.
// What you set stays when the panel closes (a green dot on ✦ shows that a PDF is attached). Everything is real:
// - the message is sent to the AI together with the PDF (empty = "Please check this contract."),
// - "Attach PDF" opens the file picker (or drop the PDF on the panel),
// - voice typing uses the browser's own speech-to-text (Web Speech API) and is disabled where the browser has none.
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HubsoMark } from "./hubso-mark";
import { ArrowUpIcon, CloseIcon, MicIcon, PaperclipIcon, SparkleIcon, UserIcon } from "./icons";

// Questions the agent can really answer about the attached contract. A click puts the text in the box; nothing is sent yet.
const PROMPTS = [
  "Check the sale chain and tell me what proof is missing.",
  "Is any detail missing in this contract?",
  "Explain the result in simple words.",
  "What should I ask the seller for before signing?",
];

// The browser's speech-to-text, if it has one (Chrome and Edge do; Firefox does not).
type SpeechResultList = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: { resultIndex: number; results: SpeechResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionClass = new () => Recognition;

function speechClass(): RecognitionClass | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
const noSubscribe = () => () => {};

const tool = "flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-white/[0.06] focus-within:border-white/40 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40";
const tile = "grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-200";

export function AgentComposer({
  open,
  onOpenChange,
  file,
  onFile,
  notary,
  onNotary,
  message,
  onMessage,
  office,
  canSend,
  onSend,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: File | null;
  onFile: (file: File | null) => void;
  notary: string;
  onNotary: (name: string) => void;
  message: string;
  onMessage: (text: string) => void;
  office: string;
  canSend: boolean;
  onSend: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const ask = useRef<HTMLTextAreaElement | null>(null);
  // Read on the client only, so the server and the browser render the same first page.
  const micSupported = useSyncExternalStore(noSubscribe, () => speechClass() !== undefined, () => false);

  // Escape closes the panel. When it opens, the message box gets the focus.
  useEffect(() => {
    if (!open) return;
    ask.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  function toggleMic() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Speech = speechClass();
    if (!Speech) return;
    const rec = new Speech();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    const before = message.trim() === "" ? "" : `${message.trim()} `;
    rec.onresult = (event) => {
      let heard = "";
      for (let i = 0; i < event.results.length; i++) heard += event.results[i][0].transcript;
      onMessage(before + heard);
    };
    rec.onerror = (event) => setMicNote(event.error === "not-allowed" ? "Microphone blocked: allow it in the browser to use voice typing." : "Voice typing stopped.");
    rec.onend = () => setListening(false);
    recognition.current = rec;
    setMicNote("");
    setListening(true);
    rec.start();
  }

  const dropHandlers = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const dropped = e.dataTransfer.files?.[0];
      if (dropped && dropped.type === "application/pdf") {
        onFile(dropped);
        onOpenChange(true);
      }
    },
  };

  // The real file picker: always in the page, hidden. "Attach PDF" opens it.
  const picker = <input id="pdf" type="file" accept="application/pdf" className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0] ?? null)} aria-label="Attach the contract PDF" />;

  // Closed: only the ✦ symbol.
  if (!open) {
    return (
      <div className="flex justify-center" {...dropHandlers}>
        {picker}
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-expanded={false}
          aria-label="Open Hubso AI: attach a contract, add the notary name and ask"
          title="Hubso AI"
          className={`relative grid place-items-center rounded-full transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none motion-reduce:hover:scale-100 ${dragging ? "scale-110" : ""}`}
        >
          <HubsoMark size={76} active={dragging} />
          {file && <span className="absolute top-1 right-1 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-black" aria-hidden />}
        </button>
      </div>
    );
  }

  // One honest status line: what is missing, or that everything is ready.
  const status = listening
    ? { dot: "bg-blue-400 animate-pulse motion-reduce:animate-none", text: "Listening… speak your question", tone: "text-blue-300" }
    : !file
      ? { dot: "bg-slate-500", text: "Attach a contract PDF to start", tone: "text-slate-400" }
      : notary.trim() === ""
        ? { dot: "bg-amber-400", text: "Add the notary name", tone: "text-amber-300" }
        : { dot: "bg-emerald-400", text: "Ready · press Enter to send", tone: "text-emerald-300" };

  return (
    <section
      data-active="true"
      aria-label="Hubso AI"
      className={`ai-composer animate-fade-up relative mx-auto w-full max-w-3xl rounded-[1.6rem] border p-3 shadow-2xl shadow-black/70 backdrop-blur-xl transition-colors duration-300 sm:p-4 ${
        dragging ? "border-blue-400 bg-blue-500/15" : "border-white/15 bg-black/60"
      }`}
      {...dropHandlers}
    >
      {picker}

      {/* ✦ and close */}
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => onOpenChange(false)} aria-label="Close Hubso AI" title="Close" className="rounded-full focus-visible:outline-2 focus-visible:outline-white">
          <HubsoMark size={40} active />
        </button>
        <span className="text-sm font-semibold text-white">
          Hubso <span className="text-slate-500">AI</span>
        </span>
        <span className="hidden items-center gap-1.5 text-xs text-slate-500 sm:inline-flex">
          <SparkleIcon className="h-3.5 w-3.5 text-lime-300" /> Agent · Claude · <span className="font-mono">Office {office}</span>
        </span>
        <button type="button" onClick={() => onOpenChange(false)} aria-label="Close" className="ml-auto grid h-9 w-9 place-items-center rounded-full border border-white/10 text-slate-400 transition hover:text-white">
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      {/* The tools: the PDF, voice typing, the notary name */}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <label htmlFor="pdf" className={`${tool} cursor-pointer ${file ? "border-emerald-500/40 bg-emerald-500/[0.07]" : ""}`}>
          <span className={`${tile} ${file ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300" : ""}`}>
            <PaperclipIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-white">{file ? "Change PDF" : "Attach PDF"}</span>
            <span className="block truncate text-xs text-slate-400">{file ? `${file.name} · ${Math.max(1, Math.round(file.size / 1024))} KB` : "Typed PDF, not a photo"}</span>
          </span>
        </label>

        <button type="button" onClick={toggleMic} disabled={!micSupported} aria-pressed={listening} className={`${tool} ${listening ? "border-blue-400/60 bg-blue-500/10" : ""}`}>
          <span className={`${tile} ${listening ? "border-blue-400/60 bg-blue-500/20 text-blue-200" : ""}`}>
            <MicIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-white">{listening ? "Stop voice typing" : "Voice typing"}</span>
            <span className="block truncate text-xs text-slate-400">{micSupported ? "Your browser's speech service" : "Not in this browser"}</span>
          </span>
        </button>

        <label className={tool}>
          <span className={tile}>
            <UserIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-white">Notary name</span>
            <input
              id="notary"
              value={notary}
              onChange={(e) => onNotary(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && canSend) onSend();
              }}
              placeholder="Needed for the audit log"
              className="block w-full min-w-0 bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
            />
          </span>
        </label>
      </div>

      {/* Suggested prompts (only while the message is empty) */}
      {message.trim() === "" && (
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Suggested prompts">
          {PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                onMessage(p);
                ask.current?.focus();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
            >
              <SparkleIcon className="h-3 w-3 text-lime-300" />
              {p}
            </button>
          ))}
        </div>
      )}

      {/* The message and Send */}
      <div className="mt-3 flex items-end gap-3 rounded-2xl border border-white/10 bg-black/40 py-1 pr-1.5 pl-4 focus-within:border-white/30">
        <label htmlFor="ask" className="sr-only">
          Message to Hubso AI
        </label>
        <textarea
          id="ask"
          ref={ask}
          rows={1}
          value={message}
          onChange={(e) => onMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (canSend) onSend();
            }
          }}
          placeholder="Ask Hubso AI about this contract…"
          className="field-sizing-content block max-h-40 min-h-12 w-full resize-none self-center bg-transparent py-3 text-lg text-white outline-none placeholder:text-slate-500"
        />
        <button
          type="button"
          onClick={onSend}
          disabled={!canSend}
          aria-label="Check contract"
          title="Check contract"
          className="my-1 grid h-11 w-11 shrink-0 place-items-center self-center rounded-full bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.18)] transition hover:scale-105 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:scale-100 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500 disabled:shadow-none motion-reduce:transition-none motion-reduce:hover:scale-100"
        >
          <ArrowUpIcon className="h-5 w-5" />
        </button>
      </div>

      {/* What is missing, or that it is ready */}
      <p className={`mt-3 flex flex-wrap items-center gap-2 px-1 text-xs ${status.tone}`} role="status">
        <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden />
        {status.text}
        {micNote && <span className="text-amber-300">· {micNote}</span>}
        <span className="ml-auto hidden text-slate-500 sm:inline">You can also drop the PDF here</span>
      </p>
    </section>
  );
}
