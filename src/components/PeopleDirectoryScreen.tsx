"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, LayoutGrid, List, Search, Send } from "lucide-react";
import {
  OutreachRecord,
  RankedFounderMatch,
  StartupCity,
  StartupSector,
} from "@/types/outreach";

interface PeopleDirectoryScreenProps {
  matches: RankedFounderMatch[];
  outreach: Record<string, OutreachRecord>;
  onInspectProfile: (match: RankedFounderMatch) => void;
  onOpenComposer: (founderId: string) => void;
}

const CITIES: ("All" | StartupCity)[] = [
  "All",
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Chennai",
];

const SECTORS: ("All" | StartupSector)[] = [
  "All",
  "AI & Agents",
  "DevTools & Infra",
  "Fintech Infra",
  "SaaS & Enterprise",
];

export function PeopleDirectoryScreen({
  matches,
  outreach,
  onInspectProfile,
  onOpenComposer,
}: PeopleDirectoryScreenProps) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState<"All" | StartupCity>("All");
  const [sector, setSector] = useState<"All" | StartupSector>("All");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches.filter((m) => {
      if (city !== "All" && m.startup.city !== city) return false;
      if (sector !== "All" && m.startup.sector !== sector) return false;
      if (!q) return true;
      const haystack = [
        m.founder.name,
        m.founder.role,
        m.startup.name,
        m.startup.city,
        m.topConnection,
        ...m.startup.techStack,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [matches, query, city, sector]);

  return (
    <div className="animate-soft-in space-y-7">
      {/* Spacious Header + Interactive Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="font-serif-editorial text-4xl text-[#14171c]">People</h1>
            <span className="text-sm text-[#5f6672]">
              <strong className="font-semibold text-[#0032ff]">{filtered.length}</strong> ranked
              for you
            </span>
          </div>
          <p className="mt-1 text-xs text-[#5f6672]">
            Click any founder to explore their background, or draft a personalized outreach email.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8a909b]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search founder, startup, stack..."
              className="w-56 rounded-xl border border-[#e7ebf2] bg-white py-2 pr-3 pl-8.5 text-xs outline-none transition focus:border-[#0032ff]"
            />
          </div>

          <div className="flex items-center rounded-xl border border-[#e7ebf2] bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                viewMode === "cards"
                  ? "bg-[#e9edff] text-[#0032ff]"
                  : "text-[#5f6672] hover:text-[#14171c]"
              }`}
            >
              <LayoutGrid className="inline h-3.5 w-3.5 mr-1" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                viewMode === "table"
                  ? "bg-[#e9edff] text-[#0032ff]"
                  : "text-[#5f6672] hover:text-[#14171c]"
              }`}
            >
              <List className="inline h-3.5 w-3.5 mr-1" />
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Interactive City & Sector Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CITIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                city === c
                  ? "bg-[#0032ff] text-white shadow-xs"
                  : "bg-white text-[#5f6672] ring-1 ring-[#e7ebf2] hover:text-[#14171c]"
              }`}
            >
              {c === "All" ? "All cities" : c}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SECTORS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSector(s)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                sector === s
                  ? "bg-[#14171c] text-white"
                  : "bg-white text-[#5f6672] ring-1 ring-[#e7ebf2] hover:text-[#14171c]"
              }`}
            >
              {s === "All" ? "All sectors" : s}
            </button>
          ))}
        </div>
      </div>

      {/* Airy Cards View (Default) */}
      {viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const record = outreach[m.founder.id];
            return (
              <div
                key={m.founder.id}
                onClick={() => onInspectProfile(m)}
                className="airy-card airy-card-interactive flex cursor-pointer flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e9edff] text-xs font-bold text-[#0032ff]">
                        {m.founder.firstName[0]}
                        {m.founder.lastName[0]}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-[#14171c]">{m.founder.name}</h3>
                        <p className="text-xs text-[#5f6672]">
                          {m.founder.role} · <strong className="text-[#14171c]">{m.startup.name}</strong>
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#f1f4f9] px-2 py-0.5 font-mono-code text-[11px] font-semibold text-[#5f6672]">
                      #{m.rank}
                    </span>
                  </div>

                  <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-[#5f6672]">
                    {m.startup.oneLiner}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#e9edff] px-2.5 py-1 text-[11px] font-semibold text-[#0032ff]">
                      {m.topConnection} · {m.score}%
                    </span>
                    <span className="rounded-full bg-[#f6f8fb] px-2.5 py-1 text-[11px] text-[#5f6672]">
                      {m.startup.city}
                    </span>
                  </div>
                </div>

                <div
                  className="mt-5 flex items-center justify-between border-t border-[#eef1f5] pt-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onInspectProfile(m)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#5f6672] hover:text-[#14171c]"
                  >
                    View profile <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>

                  {record && record.status !== "Not Contacted" ? (
                    <button
                      type="button"
                      onClick={() => onOpenComposer(m.founder.id)}
                      className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      {record.status}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenComposer(m.founder.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0032ff] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0028cc]"
                    >
                      <Send className="h-3 w-3" /> Email
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Spacious Table View */
        <div className="airy-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#eef1f5] bg-[#f8fafd] text-[11px] font-semibold uppercase tracking-wider text-[#8a909b]">
                  <th className="px-5 py-3.5">Rank</th>
                  <th className="px-5 py-3.5">Person</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Startup</th>
                  <th className="px-5 py-3.5">Location</th>
                  <th className="px-5 py-3.5">Connection</th>
                  <th className="px-5 py-3.5 text-right">Outreach</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef1f5]">
                {filtered.map((m) => {
                  const record = outreach[m.founder.id];
                  return (
                    <tr
                      key={m.founder.id}
                      onClick={() => onInspectProfile(m)}
                      className="cursor-pointer transition hover:bg-[#f4f7ff]"
                    >
                      <td className="px-5 py-4 font-mono-code text-[#8a909b]">#{m.rank}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e9edff] text-[11px] font-bold text-[#0032ff]">
                            {m.founder.firstName[0]}
                            {m.founder.lastName[0]}
                          </span>
                          <span className="font-semibold text-[#0032ff] hover:underline">
                            {m.founder.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[#434a54]">{m.founder.role}</td>
                      <td className="px-5 py-4 font-medium text-[#14171c]">{m.startup.name}</td>
                      <td className="px-5 py-4 text-[#5f6672]">{m.startup.city}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center rounded-full bg-[#e9edff] px-2.5 py-1 text-[11px] font-medium text-[#0032ff]">
                          {m.topConnection} · {m.score}%
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => onOpenComposer(m.founder.id)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#0032ff] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0028cc]"
                        >
                          <Send className="h-3 w-3" />
                          {record && record.status !== "Not Contacted" ? record.status : "Email"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="airy-card p-12 text-center text-sm text-[#5f6672]">
          No founders matched those filters. Try clearing your city or sector selection.
        </div>
      )}
    </div>
  );
}
