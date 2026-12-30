// History: every decision of this office from the audit log, with search and filters.
// Only this office's decisions are shown; other offices' names and prices are never shown.
"use client";

import { useState } from "react";
import { AuditLog, type AuditRow } from "./audit-log";
import { SearchIcon } from "./icons";
import { StatCards } from "./stat-cards";
import { Kicker } from "./kicker";
import { field } from "./ui";

type Filter = "all" | "approved" | "rejected" | "messages" | "blocked";

const FILTERS: { id: Filter; label: string; match: (r: AuditRow) => boolean }[] = [
  { id: "all", label: "All", match: () => true },
  { id: "approved", label: "Approved", match: (r) => r.action === "approved" },
  { id: "rejected", label: "Rejected", match: (r) => r.action === "rejected" },
  { id: "messages", label: "Messages", match: (r) => r.action.startsWith("message") },
  { id: "blocked", label: "Blocked", match: (r) => r.action === "blocked" },
];

export function HistoryView({ office, rows, query, onQuery }: { office: string; rows: AuditRow[]; query: string; onQuery: (q: string) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const q = query.trim().toLowerCase();
  const rule = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
  const shown = rows.filter((r) => rule.match(r) && (q === "" || [r.file, r.notary, r.reason, r.chain, ...r.warnings].join(" ").toLowerCase().includes(q)));

  return (
    <div className="animate-fade-up flex flex-col gap-6">
      <header>
        <Kicker>History · Office {office}</Kicker>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Decisions and records</h1>
        <p className="mt-2 max-w-2xl text-slate-400">Every Approve, Reject, message and block of this office, newest first. Other offices&apos; names and prices are never shown.</p>
      </header>

      <StatCards rows={rows} />

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search the history</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search a file number, notary or reason…" className={`${field} pl-11 text-base`} />
        </label>
        <div role="group" aria-label="Filter by decision" className="flex flex-wrap gap-1 rounded-lg bg-white/5 p-1">
          {FILTERS.map((f) => {
            const count = rows.filter(f.match).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={`rounded-md px-3 py-1.5 font-mono text-sm transition focus-visible:outline-2 focus-visible:outline-white ${
                  filter === f.id ? "bg-white/10 text-white ring-1 ring-white/20" : "text-slate-400 hover:text-white"
                }`}
              >
                {f.label} <span className="text-slate-500">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AuditLog office={office} rows={shown} emptyText={rows.length === 0 ? "No decisions recorded yet." : "Nothing matches this search or filter."} />
      <p className="text-sm text-slate-500">
        Showing {shown.length} of {rows.length} decision{rows.length === 1 ? "" : "s"}.
      </p>
    </div>
  );
}
