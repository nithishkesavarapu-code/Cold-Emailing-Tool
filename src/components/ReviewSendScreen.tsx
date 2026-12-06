"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  GraduationCap,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  CandidateProfile,
  EmailDraft,
  EmailTemplateKey,
  EmailVerificationResult,
  OutreachRecord,
  RankedFounderMatch,
} from "@/types/outreach";

interface ReviewSendScreenProps {
  candidate: CandidateProfile;
  matches: RankedFounderMatch[];
  selectedFounderId: string;
  onSelectFounder: (founderId: string) => void;
  drafts: Record<string, EmailDraft>;
  outreach: Record<string, OutreachRecord>;
  customTemplate: { subject: string; body: string };
  onSaveCustomTemplate: (tmpl: { subject: string; body: string }) => Promise<void>;
  onDraftGenerated: (draft: EmailDraft, outreachRecord: OutreachRecord) => void;
  onTestSent: (outreachRecord: OutreachRecord, draft: EmailDraft) => void;
}

const TEMPLATE_OPTIONS: { key: EmailTemplateKey; label: string }[] = [
  { key: "cold-general", label: "Warm Intro" },
  { key: "cold-builder", label: "Builder Pitch" },
  { key: "followup-day7", label: "Day 7" },
  { key: "followup-day14", label: "Day 14" },
  { key: "followup-day21", label: "Day 21" },
  { key: "custom", label: "Custom" },
];

export function ReviewSendScreen({
  candidate,
  matches,
  selectedFounderId,
  onSelectFounder,
  drafts,
  outreach,
  customTemplate,
  onSaveCustomTemplate,
  onDraftGenerated,
  onTestSent,
}: ReviewSendScreenProps) {
  const currentIndex = Math.max(
    0,
    matches.findIndex((m) => m.founder.id === selectedFounderId)
  );
  const currentMatch = matches[currentIndex] || matches[0];

  const existingDraft = currentMatch ? drafts[currentMatch.founder.id] : undefined;
  const [templateKey, setTemplateKey] = useState<EmailTemplateKey>(
    existingDraft?.templateKey || "cold-general"
  );
  const [subject, setSubject] = useState(existingDraft?.subject || "");
  const [body, setBody] = useState(existingDraft?.body || "");
  const [hooks, setHooks] = useState<string[]>(existingDraft?.groundingHooks || []);
  const [testEmail, setTestEmail] = useState(candidate.email || "");
  const [showCustomEditor, setShowCustomEditor] = useState(false);
  const [customSubj, setCustomSubj] = useState(customTemplate.subject);
  const [customBody, setCustomBody] = useState(customTemplate.body);
  const [contextTab, setContextTab] = useState<"match" | "bio">("match");

  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<EmailVerificationResult | null>(null);
  const [sendResult, setSendResult] = useState<{
    message: string;
    previewUrl?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const triggerGenerate = async (founderId: string, tmpl: EmailTemplateKey) => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId,
          templateKey: tmpl,
          candidateOverride: candidate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate draft");
      setSubject(data.draft.subject);
      setBody(data.draft.body);
      setHooks(data.draft.groundingHooks || []);
      onDraftGenerated(data.draft, data.outreach);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate draft");
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (!currentMatch || drafts[currentMatch.founder.id]) return;

    let cancelled = false;
    const loadInitialDraft = async () => {
      setGenerating(true);
      setError(null);
      try {
        const res = await fetch("/api/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            founderId: currentMatch.founder.id,
            templateKey: "cold-general",
            candidateOverride: candidate,
          }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Failed to generate draft");
        setSubject(data.draft.subject);
        setBody(data.draft.body);
        setHooks(data.draft.groundingHooks || []);
        onDraftGenerated(data.draft, data.outreach);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not generate draft");
        }
      } finally {
        if (!cancelled) setGenerating(false);
      }
    };

    void loadInitialDraft();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMatch?.founder.id]);

  if (!currentMatch) {
    return (
      <div className="airy-card p-10 text-center text-sm text-[#5f6672]">
        No founders available to review.
      </div>
    );
  }

  const { founder, startup, signals, inferredEmail } = currentMatch;
  const currentRecord = outreach[founder.id];

  const handleCheckMx = async () => {
    setVerifying(true);
    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founderId: founder.id, domain: startup.domain }),
      });
      const data = await res.json();
      if (res.ok && data.verification) setVerification(data.verification);
    } finally {
      setVerifying(false);
    }
  };

  const handleSendTest = async () => {
    setSending(true);
    setError(null);
    setSendResult(null);
    try {
      const res = await fetch("/api/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId: founder.id,
          recipientTestEmail: testEmail,
          subject,
          emailBody: body,
          senderName: candidate.fullName,
          attachmentName:
            candidate.resumeFileName || `${candidate.fullName.replace(/\s+/g, "_")}_Resume.pdf`,
          mode: "ethereal",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Test send failed");

      setSendResult({
        message: `Test email sent to ${testEmail}.`,
        previewUrl: data.previewUrl,
      });

      onTestSent(data.outreach, {
        founderId: founder.id,
        templateKey,
        subject,
        body,
        groundingHooks: hooks,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test send failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="animate-soft-in space-y-6">
      {/* Calm Queue Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="font-serif-editorial text-3xl text-[#14171c]">{founder.name}</h1>
          <span className="rounded-full bg-[#e9edff] px-3 py-1 text-xs font-semibold text-[#0032ff]">
            #{currentMatch.rank} · {currentMatch.score}% match
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-white px-2.5 py-1.5 ring-1 ring-[#e7ebf2]">
          <button
            type="button"
            disabled={currentIndex <= 0}
            onClick={() => onSelectFounder(matches[currentIndex - 1].founder.id)}
            className="rounded-lg p-1 text-[#5f6672] hover:bg-[#f1f4f9] disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-1 font-mono-code text-xs text-[#5f6672]">
            {currentIndex + 1} / {matches.length}
          </span>
          <button
            type="button"
            disabled={currentIndex >= matches.length - 1}
            onClick={() => onSelectFounder(matches[currentIndex + 1].founder.id)}
            className="rounded-lg p-1 text-[#5f6672] hover:bg-[#f1f4f9] disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Spacious Split Pane */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Minimal Email Composer */}
        <div className="airy-card space-y-5 p-6 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#f1f4f9] p-1">
              {TEMPLATE_OPTIONS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setTemplateKey(t.key);
                    void triggerGenerate(founder.id, t.key);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    templateKey === t.key
                      ? "bg-white text-[#14171c] shadow-xs"
                      : "text-[#5f6672] hover:text-[#14171c]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCustomEditor((v) => !v)}
                className="text-xs font-medium text-[#5f6672] hover:text-[#0032ff]"
              >
                {showCustomEditor ? "Close custom" : "Edit custom"}
              </button>
              <button
                type="button"
                disabled={generating}
                onClick={() => void triggerGenerate(founder.id, templateKey)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0032ff] hover:underline"
              >
                <RefreshCw className={`h-3 w-3 ${generating ? "animate-spin" : ""}`} />
                Regenerate
              </button>
            </div>
          </div>

          {showCustomEditor && (
            <div className="animate-soft-in space-y-2.5 rounded-2xl bg-[#f8fafd] p-4 ring-1 ring-[#e7ebf2]">
              <p className="text-[11px] text-[#5f6672]">
                Tokens: {"{{firstName}}, {{startup}}, {{city}}, {{hook}}, {{skills}}, {{proofPoint}}"}
              </p>
              <input
                type="text"
                value={customSubj}
                onChange={(e) => setCustomSubj(e.target.value)}
                className="w-full rounded-lg border border-[#cfd5dd] bg-white px-3 py-1.5 text-xs"
              />
              <textarea
                rows={4}
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                className="w-full rounded-lg border border-[#cfd5dd] bg-white px-3 py-2 font-mono-code text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  await onSaveCustomTemplate({ subject: customSubj, body: customBody });
                  setTemplateKey("custom");
                  await triggerGenerate(founder.id, "custom");
                  setShowCustomEditor(false);
                }}
                className="rounded-lg bg-[#0032ff] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save &amp; Apply
              </button>
            </div>
          )}

          {/* Subject & Body */}
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5f6672]">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={generating ? "Generating subject from your background..." : ""}
                className="w-full rounded-xl border border-[#e7ebf2] px-4 py-2.5 text-sm font-medium text-[#14171c] outline-none transition focus:border-[#0032ff]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-[#5f6672]">Message</label>
                {hooks.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0032ff]">
                    <Sparkles className="h-3 w-3" /> Grounded in {hooks[0]}
                  </span>
                )}
              </div>
              <textarea
                rows={9}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={generating ? "Drafting personalized email from your background..." : ""}
                className="w-full rounded-xl border border-[#e7ebf2] px-4 py-3 text-sm leading-relaxed text-[#14171c] outline-none transition focus:border-[#0032ff]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5f6672]">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-[#0032ff]" />
                {candidate.resumeFileName || `${candidate.fullName.replace(/\s+/g, "_")}_Resume.pdf`}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono-code text-[11px]">{inferredEmail}</span>
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleCheckMx}
                  className="text-[11px] font-semibold text-[#0032ff] hover:underline"
                >
                  {verifying ? "Checking..." : verification ? "" : "Verify MX"}
                </button>
                {verification && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <ShieldCheck className="h-3 w-3" />
                    {verification.mxValid ? verification.mailProvider : "Unresolved"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Sleek Test-Send Footer */}
          <div className="rounded-2xl bg-[#f5f8ff] p-4 ring-1 ring-[#dce3f5]">
            <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#434a54]">
              <Lock className="h-3.5 w-3.5 text-[#0032ff]" />
              <span>Safe Test Mode — sends only to your own inbox (never real founders)</span>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="your.email@gmail.com"
                className="flex-1 rounded-xl border border-[#cfd5dd] bg-white px-3.5 py-2 text-xs outline-none focus:border-[#0032ff]"
              />
              <button
                type="button"
                disabled={sending || !subject.trim() || !body.trim()}
                onClick={handleSendTest}
                className="mapped-primary-btn inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sending ? "Sending..." : "Send Test to Myself"}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {sendResult && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {sendResult.message}
              </span>
              {sendResult.previewUrl && (
                <a
                  href={sendResult.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0032ff] hover:underline"
                >
                  Open Inbox Preview <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right: Clean 2-Tab Founder Context */}
        <div className="airy-card space-y-5 p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e9edff] text-sm font-bold text-[#0032ff]">
                {founder.firstName[0]}
                {founder.lastName[0]}
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[#14171c]">{founder.name}</h2>
                <p className="text-xs text-[#5f6672]">
                  {founder.role} at <strong className="text-[#14171c]">{startup.name}</strong>
                </p>
                <p className="text-[11px] text-[#8a909b]">
                  {startup.city} · {startup.stage}
                </p>
              </div>
            </div>
            {currentRecord && (
              <span className="rounded-full bg-[#f1f4f9] px-2.5 py-1 text-[11px] font-semibold text-[#14171c]">
                {currentRecord.status}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#f1f4f9] p-1">
            {(
              [
                { id: "match", label: "Why You Match" },
                { id: "bio", label: "Background" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setContextTab(tab.id)}
                className={`rounded-lg py-1.5 text-xs font-medium transition ${
                  contextTab === tab.id
                    ? "bg-white text-[#14171c] shadow-xs"
                    : "text-[#5f6672] hover:text-[#14171c]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {contextTab === "match" && (
            <div className="animate-soft-in space-y-3 text-xs">
              <div className="rounded-2xl bg-[#f8fafd] p-4">
                <p className="font-semibold text-[#14171c]">{startup.name}</p>
                <p className="mt-1 leading-relaxed text-[#5f6672]">{startup.whyWorkHere}</p>
              </div>

              <div className="space-y-2">
                {signals.map((sig, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-3 rounded-xl bg-[#f5f8ff] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[#0032ff]">{sig.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#5f6672]">
                        {sig.evidenceUser} ↔ {sig.evidenceFounder}
                      </p>
                    </div>
                    <span className="font-mono-code font-semibold text-[#0032ff]">+{sig.points}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contextTab === "bio" && (
            <div className="animate-soft-in space-y-4 text-xs">
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8a909b]">
                  <Briefcase className="h-3.5 w-3.5" /> Experience
                </h3>
                <div className="space-y-2.5 border-l-2 border-[#e7ebf2] pl-3.5">
                  {founder.experience.map((exp, idx) => (
                    <div key={idx}>
                      <p className="font-semibold text-[#14171c]">
                        {exp.role} · {exp.company}
                      </p>
                      <p className="text-[11px] text-[#8a909b]">{exp.period}</p>
                      {exp.highlight && <p className="mt-0.5 text-[#5f6672]">{exp.highlight}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8a909b]">
                  <GraduationCap className="h-3.5 w-3.5" /> Education
                </h3>
                {founder.education.map((edu, idx) => (
                  <p key={idx} className="text-[#14171c]">
                    <strong>{edu.institution}</strong> — {edu.degree}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
