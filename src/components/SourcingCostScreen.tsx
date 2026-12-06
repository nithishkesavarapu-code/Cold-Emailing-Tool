"use client";

import { CheckCircle2, ExternalLink } from "lucide-react";
import { StartupProfile } from "@/types/outreach";

interface SourcingCostScreenProps {
  startups: StartupProfile[];
}

export function SourcingCostScreen({ startups }: SourcingCostScreenProps) {
  return (
    <div className="animate-soft-in space-y-8">
      {/* Spacious Header */}
      <div>
        <h1 className="font-serif-editorial text-4xl text-[#14171c]">Sourcing &amp; Email Cost</h1>
        <p className="mt-1.5 text-sm text-[#5f6672]">
          How the {startups.length}-startup Indian sample was curated, and how founder emails are
          found, checked, and priced per 1,000 founders.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Clean Startup Pool */}
        <div className="airy-card space-y-5 p-6 sm:p-7 lg:col-span-7">
          <div className="space-y-1.5 border-b border-[#eef1f5] pb-4">
            <h2 className="text-base font-semibold text-[#14171c]">
              1. Curated India Startups ({startups.length})
            </h2>
            <p className="text-xs leading-relaxed text-[#5f6672]">
              Manually sourced from public Y Combinator India directories, Peak XV Surge cohorts,
              open-source GitHub orgs, and official engineering pages (zero scraping). Filtered for
              Seed–Series B teams building core AI, DevTools, SaaS, and Fintech infrastructure.
            </p>
          </div>

          <div className="divide-y divide-[#eef1f5]">
            {startups.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#14171c]">{s.name}</span>
                    <span className="text-[#8a909b]">· {s.city}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[#5f6672]">{s.whyWorkHere}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="rounded-full bg-[#f1f4f9] px-2.5 py-0.5 text-[11px] text-[#5f6672]">
                    {s.stage}
                  </span>
                  <a
                    href={s.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono-code text-[11px] font-medium text-[#0032ff] hover:underline"
                  >
                    {s.domain} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Clean Email Finding + Cost per 1,000 */}
        <div className="space-y-5 lg:col-span-5">
          <div className="airy-card space-y-4 p-6 sm:p-7">
            <h2 className="text-base font-semibold text-[#14171c]">
              2. Finding &amp; Checking Founder Emails
            </h2>
            <ol className="space-y-2.5 text-xs leading-relaxed text-[#434a54]">
              <li>
                <strong className="text-[#14171c]">1. Pattern inference ($0):</strong> Generate
                ranked guesses (<span className="font-mono-code">first@domain</span>,{" "}
                <span className="font-mono-code">first.last@domain</span>).
              </li>
              <li>
                <strong className="text-[#14171c]">2. DNS MX &amp; SPF filter ($0):</strong>{" "}
                Verify active mail exchange records via Node DNS and detect Google Workspace / M365.
              </li>
              <li>
                <strong className="text-[#14171c]">3. Verification &amp; catch-all fallback:</strong>{" "}
                Run SMTP / bulk verification first and spend paid lookup credits only on unresolved
                catch-all domains (~15%).
              </li>
            </ol>
          </div>

          <div className="airy-card space-y-3 p-6 sm:p-7">
            <h2 className="text-base font-semibold text-[#14171c]">
              3. Cost per 1,000 Founders
            </h2>

            <div className="space-y-2.5 text-xs">
              <div className="rounded-2xl bg-[#f8fafd] p-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold text-[#14171c]">DIY Frugal</span>
                  <span className="font-mono-code text-sm font-bold text-[#0032ff]">
                    $0 – $2 / 1k
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#5f6672]">
                  Pattern gen + DNS MX + self-hosted SMTP verifier (~80% deliverable).
                </p>
              </div>

              <div className="rounded-2xl bg-[#f5f8ff] p-4 ring-1 ring-[#0032ff]/30">
                <div className="flex items-baseline justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0032ff]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Hybrid Waterfall (Recommended)
                  </span>
                  <span className="font-mono-code text-sm font-bold text-[#0032ff]">
                    $11 – $15 / 1k
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#434a54]">
                  Free MX + bulk verifier (~$4) + targeted lookup on ~15% catch-alls (~96%
                  deliverable, &lt;2% bounce).
                </p>
              </div>

              <div className="rounded-2xl bg-[#f8fafd] p-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-semibold text-[#14171c]">Commercial SaaS</span>
                  <span className="font-mono-code text-sm font-bold text-[#14171c]">
                    $50 – $100+ / 1k
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#5f6672]">
                  Full commercial enrichment credits (Apollo / Hunter / Clay).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
