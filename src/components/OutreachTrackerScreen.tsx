"use client";

import { useState } from "react";
import { CalendarClock, ExternalLink, MailCheck, Send } from "lucide-react";
import {
  EmailTemplateKey,
  OutreachRecord,
  OutreachStatus,
  RankedFounderMatch,
} from "@/types/outreach";

interface OutreachTrackerScreenProps {
  matches: RankedFounderMatch[];
  outreach: Record<string, OutreachRecord>;
  onUpdateOutreach: (
    founderId: string,
    patch: { status?: OutreachStatus; notes?: string; followUpDay?: 0 | 7 | 14 | 21 }
  ) => Promise<void>;
  onOpenFollowUpDraft: (founderId: string, templateKey: EmailTemplateKey) => Promise<void>;
}

const STATUS_OPTIONS: OutreachStatus[] = [
  "Drafted",
  "Test Sent",
  "Replied",
  "Coffee Chat Booked",
  "Archived",
];

export function OutreachTrackerScreen({
  matches,
  outreach,
  onUpdateOutreach,
  onOpenFollowUpDraft,
}: OutreachTrackerScreenProps) {
  const [filterStatus, setFilterStatus] = useState<"All" | OutreachStatus>("All");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const trackedRows = matches
    .filter((m) => {
      const rec = outreach[m.founder.id];
      if (!rec || rec.status === "Not Contacted") return false;
      if (filterStatus !== "All" && rec.status !== filterStatus) return false;
      return true;
    })
    .map((m) => ({ match: m, record: outreach[m.founder.id] }));

  const allRecords = Object.values(outreach);
  const counts = {
    total: allRecords.filter((r) => r.status !== "Not Contacted").length,
    sent: allRecords.filter((r) => r.status === "Test Sent").length,
    replied: allRecords.filter((r) => r.status === "Replied").length,
    chats: allRecords.filter((r) => r.status === "Coffee Chat Booked").length,
  };

  return (
    <div className="animate-soft-in space-y-7">
      {/* Spacious Header + Minimal KPIs */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif-editorial text-4xl text-[#14171c]">Track outreach</h1>
          <p className="mt-1 text-xs text-[#5f6672]">
            Click any stage pill to update progress or spin up a Day 7 / 14 / 21 follow-up.
          </p>
        </div>

        <div className="flex items-center gap-6 rounded-2xl bg-white px-5 py-3 ring-1 ring-[#e7ebf2]">
          {[
            { label: "Active", value: counts.total },
            { label: "Test Sent", value: counts.sent },
            { label: "Replied", value: counts.replied },
            { label: "Chats", value: counts.chats },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="font-mono-code text-lg font-semibold text-[#14171c]">{stat.value}</p>
              <p className="text-[11px] text-[#8a909b]">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {(["All", ...STATUS_OPTIONS] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              filterStatus === st
                ? "bg-[#0032ff] text-white shadow-xs"
                : "bg-white text-[#5f6672] ring-1 ring-[#e7ebf2] hover:text-[#14171c]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Pipeline Cards */}
      {trackedRows.length === 0 ? (
        <div className="airy-card p-14 text-center">
          <MailCheck className="mx-auto mb-3 h-8 w-8 text-[#8a909b]" />
          <p className="text-sm font-semibold text-[#14171c]">Your outreach pipeline is clear</p>
          <p className="mt-1 text-xs text-[#5f6672]">
            Draft an email or send a safe test message in Review &amp; Send to track it here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {trackedRows.map(({ match, record }) => {
            const noteVal = noteDrafts[match.founder.id] ?? record.notes;
            return (
              <div key={match.founder.id} className="airy-card space-y-4 p-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-semibold text-[#14171c]">{match.founder.name}</h3>
                      <span className="text-xs text-[#5f6672]">
                        {match.founder.role} · <strong>{match.startup.name}</strong>
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[#8a909b]">
                      <span>Hook: {match.topConnection}</span>
                      {record.previewUrl && (
                        <a
                          href={record.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#0032ff] hover:underline"
                        >
                          View Test Email <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Tactile Click-to-Set Status Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {STATUS_OPTIONS.map((opt) => {
                      const active = record.status === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            void onUpdateOutreach(match.founder.id, { status: opt })
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? "bg-[#0032ff] text-white"
                              : "bg-[#f1f4f9] text-[#5f6672] hover:bg-[#e4e9f2]"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 border-t border-[#eef1f5] pt-3.5 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [match.founder.id]: e.target.value }))
                      }
                      placeholder="Add notes or next steps..."
                      className="w-full rounded-xl border border-[#e7ebf2] bg-[#f8fafd] px-3 py-1.5 text-xs outline-none focus:border-[#0032ff] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => void onUpdateOutreach(match.founder.id, { notes: noteVal })}
                      className="shrink-0 rounded-xl bg-[#f1f4f9] px-3 py-1.5 text-xs font-medium text-[#14171c] hover:bg-[#e5eaf3]"
                    >
                      Save
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-[#8a909b]" />
                    {([7, 14, 21] as const).map((day) => {
                      const key =
                        day === 7
                          ? "followup-day7"
                          : day === 14
                            ? "followup-day14"
                            : "followup-day21";
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => void onOpenFollowUpDraft(match.founder.id, key)}
                          className="rounded-lg bg-[#f5f8ff] px-2.5 py-1 text-[11px] font-semibold text-[#0032ff] hover:bg-[#e9edff]"
                        >
                          D+{day}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => void onOpenFollowUpDraft(match.founder.id, "cold-general")}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#e7ebf2] px-2.5 py-1 text-[11px] font-medium text-[#434a54] hover:border-[#0032ff] hover:text-[#0032ff]"
                    >
                      <Send className="h-3 w-3" /> Open
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
