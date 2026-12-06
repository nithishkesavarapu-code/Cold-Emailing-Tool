"use client";

import { useState } from "react";
import {
  Briefcase,
  Building2,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { EmailVerificationResult, RankedFounderMatch } from "@/types/outreach";

interface ProfileDrawerProps {
  match: RankedFounderMatch | null;
  onClose: () => void;
  onOpenComposer: (founderId: string) => void;
}

export function ProfileDrawer({ match, onClose, onOpenComposer }: ProfileDrawerProps) {
  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<EmailVerificationResult | null>(null);
  const [verifiedForId, setVerifiedForId] = useState<string | null>(null);

  if (!match) return null;

  const { founder, startup, signals, score, inferredEmail } = match;
  const activeVerification = verifiedForId === founder.id ? verification : null;

  const handleCheckMx = async () => {
    setVerifying(true);
    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founderId: founder.id, domain: startup.domain }),
      });
      const data = await res.json();
      if (res.ok && data.verification) {
        setVerification(data.verification);
        setVerifiedForId(founder.id);
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-[#14171c]/35 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#e6e9ee] bg-white px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e9edff] text-base font-bold text-[#0032ff]">
              {founder.firstName[0]}
              {founder.lastName[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-[#14171c]">{founder.name}</h2>
                <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-xs font-semibold text-[#0032ff]">
                  {score}% match
                </span>
              </div>
              <p className="text-xs text-[#5f6672]">
                {founder.role} at <strong className="text-[#14171c]">{startup.name}</strong> ·{" "}
                {startup.city}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8a909b] hover:bg-[#eef1f5] hover:text-[#14171c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 p-6">
          {/* Why They Match You */}
          <section className="rounded-2xl border border-[#dce3f5] bg-[#f5f8ff] p-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0032ff]">
              <Sparkles className="h-3.5 w-3.5" />
              Why {founder.firstName} ranks #{match.rank} for you
            </div>
            {signals.length > 0 ? (
              <div className="space-y-2">
                {signals.map((sig, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-3 rounded-xl bg-white px-3 py-2 text-xs ring-1 ring-[#e6e9ee]"
                  >
                    <div>
                      <span className="font-semibold text-[#14171c]">{sig.label}</span>
                      <p className="mt-0.5 text-[11px] text-[#5f6672]">
                        You: {sig.evidenceUser} · {founder.firstName}: {sig.evidenceFounder}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-[#e9edff] px-1.5 py-0.5 font-mono-code text-[11px] font-semibold text-[#0032ff]">
                      +{sig.points}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#5f6672]">
                Strong sector fit in {startup.sector} ({startup.city}).
              </p>
            )}
          </section>

          {/* Startup Card */}
          <section className="rounded-2xl border border-[#e6e9ee] p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#0032ff]" />
                <h3 className="text-sm font-semibold text-[#14171c]">{startup.name}</h3>
                <span className="rounded-full bg-[#eef1f5] px-2 py-0.5 text-[11px] font-medium text-[#5f6672]">
                  {startup.stage}
                </span>
              </div>
              <a
                href={startup.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0032ff] hover:underline"
              >
                {startup.domain} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="text-xs leading-relaxed text-[#14171c]">{startup.oneLiner}</p>
            <div className="mt-3 rounded-xl bg-[#f8fafc] p-3 text-xs text-[#434a54]">
              <strong className="font-semibold text-[#14171c]">Why work here:</strong>{" "}
              {startup.whyWorkHere}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {startup.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md bg-[#eef1f5] px-2 py-0.5 text-[11px] font-medium text-[#14171c]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </section>

          {/* Founder Experience & Education */}
          <section className="space-y-4">
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8a909b]">
                <Briefcase className="h-3.5 w-3.5" /> Experience
              </h3>
              <div className="space-y-2.5 border-l-2 border-[#e6e9ee] pl-3.5">
                {founder.experience.map((exp, idx) => (
                  <div key={idx}>
                    <p className="text-xs font-semibold text-[#14171c]">
                      {exp.role} · {exp.company}
                    </p>
                    <p className="text-[11px] text-[#8a909b]">{exp.period}</p>
                    {exp.highlight && (
                      <p className="mt-0.5 text-xs text-[#5f6672]">{exp.highlight}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8a909b]">
                <GraduationCap className="h-3.5 w-3.5" /> Education & Interests
              </h3>
              <div className="space-y-1.5 text-xs text-[#14171c]">
                {founder.education.map((edu, idx) => (
                  <p key={idx}>
                    <strong>{edu.institution}</strong> — {edu.degree}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </p>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {founder.interests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-full border border-[#e6e9ee] bg-white px-2.5 py-0.5 text-[11px] text-[#5f6672]"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>

            {/* Compact Email Pattern + Live MX Row */}
            <div className="rounded-2xl bg-[#f8fafd] px-4 py-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-code text-[#14171c]">
                  <Mail className="h-3.5 w-3.5 text-[#0032ff]" /> {inferredEmail}
                </span>
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleCheckMx}
                  className="text-[11px] font-semibold text-[#0032ff] hover:underline"
                >
                  {verifying ? "Checking MX..." : "Verify domain MX"}
                </button>
              </div>
              {activeVerification && (
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {activeVerification.mxValid
                    ? `MX active (${activeVerification.mailProvider}) · SPF: ${activeVerification.spfPresent ? "Yes" : "No"}`
                    : "MX unresolved"}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="sticky bottom-0 flex items-center justify-between border-t border-[#e6e9ee] bg-white px-6 py-3.5">
          <span className="flex items-center gap-1 text-xs text-[#5f6672]">
            <MapPin className="h-3.5 w-3.5" /> {startup.city}
          </span>
          <button
            type="button"
            onClick={() => onOpenComposer(founder.id)}
            className="mapped-primary-btn flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Draft Personalized Email</span>
          </button>
        </div>
      </div>
    </div>
  );
}
