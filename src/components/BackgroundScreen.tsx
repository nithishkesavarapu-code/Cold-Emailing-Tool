"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  GraduationCap,
  MapPin,
  Sparkles,
  Upload,
  Wrench,
} from "lucide-react";
import { CandidateProfile } from "@/types/outreach";

interface BackgroundScreenProps {
  candidate: CandidateProfile;
  onSaveCandidate: (updated: CandidateProfile) => Promise<void>;
  onContinue: () => void;
  totalFounders: number;
  topMatchScore: number;
  hasBackground: boolean;
}

const SAMPLE_RESUME_TEXT = `Kesavarapu Nithish Reddy
Bengaluru, India | nithish.kesavarapu@gmail.com
Education: IIIT Ranchi — B.Tech Computer Science and Engineering (2023 - 2027)
Experience:
- Full-Stack Engineering Intern at Appsmith Open Source Community (Summer 2025): Built TypeScript/React widgets and automated Playwright tests.
- Built AI Agent PR Reviewer using TypeScript, Next.js, Python, FastAPI, Docker, and PostgreSQL.
Skills: TypeScript, React, Next.js, Python, Node.js, PostgreSQL, Docker, AI Agents, LLMs, Tailwind CSS, REST APIs
Interests: Open Source, AI Agents, Developer Tools, Hackathons, Building in Public`;

const SUGGESTED_SKILLS = [
  "TypeScript",
  "React",
  "Next.js",
  "Python",
  "Node.js",
  "Go",
  "PostgreSQL",
  "Docker",
  "Kubernetes",
  "AI Agents",
  "LLMs",
  "FastAPI",
  "GraphQL",
  "AWS",
];

const SUGGESTED_INTERESTS = [
  "Open Source",
  "AI Agents",
  "Developer Tools",
  "Hackathons",
  "Building in Public",
  "Distributed Systems",
  "Fintech",
  "Product Design",
];

export function BackgroundScreen({
  candidate,
  onSaveCandidate,
  onContinue,
  totalFounders,
  topMatchScore,
  hasBackground,
}: BackgroundScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<CandidateProfile>(candidate);
  const [showPaste, setShowPaste] = useState(false);
  const [rawPaste, setRawPaste] = useState("");
  const [customSkill, setCustomSkill] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFileUpload = async (file: File) => {
    setParsing(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append(
        "existing",
        JSON.stringify({
          outsideWorkAnswer: form.outsideWorkAnswer,
          preferredCity: form.preferredCity,
          targetRole: form.targetRole,
          projectsSummary: form.projectsSummary,
        })
      );

      const res = await fetch("/api/parse-cv", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse CV");

      setForm(data.candidate);
      await onSaveCandidate(data.candidate);
      setStatusMessage(`Parsed ${file.name} — ranked ${totalFounders} founders.`);
      setStep(2);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not parse uploaded file");
    } finally {
      setParsing(false);
    }
  };

  const handleParseText = async (textToParse: string, label = "pasted text") => {
    if (!textToParse.trim()) return;
    setParsing(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/parse-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToParse,
          fileName: label,
          existing: { projectsSummary: form.projectsSummary },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to parse text");
      setForm(data.candidate);
      await onSaveCandidate(data.candidate);
      setStatusMessage(`Loaded ${label} and updated your rankings.`);
      setShowPaste(false);
      setStep(2);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to parse text");
    } finally {
      setParsing(false);
    }
  };

  const toggleChip = (field: "skills" | "interests", value: string) => {
    setForm((prev) => {
      const exists = prev[field].some((item) => item.toLowerCase() === value.toLowerCase());
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((item) => item.toLowerCase() !== value.toLowerCase())
          : [...prev[field], value],
      };
    });
  };

  const handleFinish = async () => {
    setSaving(true);
    setErrorMessage(null);
    try {
      await onSaveCandidate(form);
      onContinue();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-soft-in space-y-8">
      {/* Spacious Pastel Hero */}
      <section className="mapped-pastel-frame rounded-3xl border border-[#dce3f5] px-7 py-8 sm:px-10 sm:py-9">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#0032ff]">
              <Sparkles className="h-3 w-3" /> Indian Startup Outreach
            </span>
            <h1 className="font-serif-editorial text-4xl leading-[1.08] tracking-tight text-[#14171c] sm:text-5xl">
              Upload your CV and see your map.
            </h1>
            <p className="text-sm leading-relaxed text-[#434a54]">
              Tell us a little about what you build. We&apos;ll rank{" "}
              <strong className="font-semibold text-[#14171c]">{totalFounders} founders</strong> at
              startups across India by what you genuinely share.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleParseText(SAMPLE_RESUME_TEXT, "sample-builder-cv.txt")}
              className="rounded-xl border border-[#cfd5dd] bg-white px-4 py-2.5 text-xs font-semibold text-[#14171c] transition hover:border-[#0032ff] hover:text-[#0032ff]"
            >
              Try Sample CV
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="mapped-primary-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold sm:text-sm"
            >
              <span>
                {hasBackground
                  ? `Explore ${totalFounders} Founders (${topMatchScore}% top)`
                  : `Explore ${totalFounders} Founders`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs font-medium text-rose-800">
          {errorMessage}
        </div>
      )}

      {/* Main Spacious 2-Column Wizard */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Calm Guided Stepper */}
        <div className="airy-card p-6 sm:p-8 lg:col-span-7">
          {/* Interactive Stepper Header */}
          <div className="mb-7 flex items-center justify-between border-b border-[#eef1f5] pb-4">
            <div className="flex items-center gap-2">
              {([
                { num: 1, label: "Resume" },
                { num: 2, label: "Context" },
                { num: 3, label: "Stack & Hooks" },
              ] as const).map((item) => (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => setStep(item.num)}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                    step === item.num
                      ? "bg-[#0032ff] text-white shadow-xs"
                      : step > item.num
                        ? "bg-[#e9edff] text-[#0032ff]"
                        : "bg-[#f1f4f9] text-[#5f6672] hover:text-[#14171c]"
                  }`}
                >
                  <span>{item.num}.</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <span className="text-xs text-[#8a909b]">Step {step} of 3</span>
          </div>

          {/* Step 1: Spacious CV Dropzone */}
          {step === 1 && (
            <div className="animate-soft-in space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#14171c]">Hey, upload your resume.</h2>
                <p className="mt-1 text-xs text-[#5f6672]">
                  Parsed locally in Node with zero external API keys.
                </p>
              </div>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (dropped) void handleFileUpload(dropped);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
                  dragActive
                    ? "border-[#0032ff] bg-[#e9edff]/40"
                    : "border-[#cfd5dd] bg-[#f8fafd] hover:border-[#0032ff]/60 hover:bg-[#f4f7ff]"
                }`}
              >
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e9edff] text-[#0032ff]">
                  <Upload className="h-5 w-5" />
                </span>
                <p className="text-sm font-semibold text-[#14171c]">
                  {parsing ? "Reading your CV..." : "Drag & drop your PDF or TXT resume"}
                </p>
                <p className="mt-1 text-xs text-[#5f6672]">
                  {form.resumeFileName
                    ? `Active file: ${form.resumeFileName}`
                    : "Click anywhere here to browse files"}
                </p>
                <input
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFileUpload(f);
                  }}
                />
              </label>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaste((v) => !v)}
                  className="text-xs font-medium text-[#0032ff] hover:underline"
                >
                  {showPaste ? "Hide text paste" : "Or paste resume text instead"}
                </button>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="mapped-primary-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {showPaste && (
                <div className="animate-soft-in flex gap-2.5 pt-2">
                  <textarea
                    rows={4}
                    value={rawPaste}
                    onChange={(e) => setRawPaste(e.target.value)}
                    placeholder="Paste your resume bullets or bio..."
                    className="w-full rounded-xl border border-[#e7ebf2] bg-[#f8fafd] px-3.5 py-2.5 text-xs outline-none focus:border-[#0032ff] focus:bg-white"
                  />
                  <button
                    type="button"
                    disabled={parsing || !rawPaste.trim()}
                    onClick={() => handleParseText(rawPaste, "pasted resume")}
                    className="shrink-0 self-end rounded-xl bg-[#0032ff] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    Extract
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Calm Guided Context */}
          {step === 2 && (
            <div className="animate-soft-in space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-[#14171c]">
                  Where are you studying &amp; looking?
                </h2>
                <p className="mt-1 text-xs text-[#5f6672]">
                  Used to match alma mater alumni and startup hubs across India.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5f6672]">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Nithish"
                    className="w-full rounded-xl border border-[#e7ebf2] px-3.5 py-2.5 text-sm outline-none focus:border-[#0032ff]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5f6672]">
                    Your email (for safe test sends)
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#e7ebf2] px-3.5 py-2.5 text-sm outline-none focus:border-[#0032ff]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5f6672]">
                    College / University
                  </label>
                  <input
                    type="text"
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    placeholder="e.g. IIIT Ranchi"
                    className="w-full rounded-xl border border-[#e7ebf2] px-3.5 py-2.5 text-sm outline-none focus:border-[#0032ff]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5f6672]">
                    Passout year
                  </label>
                  <input
                    type="text"
                    value={form.graduationYear}
                    onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                    placeholder="e.g. 2027"
                    className="w-full rounded-xl border border-[#e7ebf2] px-3.5 py-2.5 text-sm outline-none focus:border-[#0032ff]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[#5f6672]">
                    Preferred startup hub
                  </label>
                  <select
                    value={form.preferredCity || "Bengaluru"}
                    onChange={(e) => setForm({ ...form, preferredCity: e.target.value })}
                    className="w-full rounded-xl border border-[#e7ebf2] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0032ff]"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Kochi">Kochi</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#5f6672]">
                  One standout project you&apos;ve shipped (optional — enter manually)
                </label>
                <textarea
                  rows={4}
                  value={form.projectsSummary}
                  onChange={(e) => setForm({ ...form, projectsSummary: e.target.value })}
                  placeholder="Optional: Briefly describe a standout project or internship you built..."
                  className="w-full rounded-xl border border-[#e7ebf2] px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-[#0032ff]"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5f6672] hover:text-[#14171c]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void onSaveCandidate(form);
                    setStep(3);
                  }}
                  className="mapped-primary-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
                >
                  <span>Pick Stack &amp; Hooks</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Interactive Toggle Chips */}
          {step === 3 && (
            <div className="animate-soft-in space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-[#14171c]">
                  Click to select your stack &amp; personal hooks
                </h2>
                <p className="mt-1 text-xs text-[#5f6672]">
                  We use these exact signals to rank founders and ground your cold emails.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-[#5f6672]">
                  Technical Stack
                </label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...SUGGESTED_SKILLS, ...form.skills])).map((skill) => {
                    const active = form.skills.some(
                      (s) => s.toLowerCase() === skill.toLowerCase()
                    );
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleChip("skills", skill)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? "bg-[#0032ff] text-white shadow-xs"
                            : "bg-[#f1f4f9] text-[#434a54] hover:bg-[#e5eaf3]"
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        <span>{skill}</span>
                      </button>
                    );
                  })}
                  <input
                    type="text"
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && customSkill.trim()) {
                        e.preventDefault();
                        toggleChip("skills", customSkill.trim());
                        setCustomSkill("");
                      }
                    }}
                    placeholder="+ Custom & Enter"
                    className="w-32 rounded-full border border-[#cfd5dd] px-3 py-1 text-xs outline-none focus:border-[#0032ff]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-[#5f6672]">
                  Interests &amp; Communities
                </label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...SUGGESTED_INTERESTS, ...form.interests])).map(
                    (interest) => {
                      const active = form.interests.some(
                        (i) => i.toLowerCase() === interest.toLowerCase()
                      );
                      return (
                        <button
                          key={interest}
                          type="button"
                          onClick={() => toggleChip("interests", interest)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                            active
                              ? "bg-[#14171c] text-white shadow-xs"
                              : "bg-[#f1f4f9] text-[#434a54] hover:bg-[#e5eaf3]"
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          <span>{interest}</span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#eef1f5] pt-4">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5f6672] hover:text-[#14171c]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleFinish}
                  className="mapped-primary-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold sm:text-sm"
                >
                  <span>{saving ? "Ranking..." : "Save & See Ranked Founders"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Spacious Live "What CET read" Preview */}
        <div className="lg:col-span-5">
          <div className="airy-card sticky top-24 p-6 sm:p-7">
            <div className="mb-5 flex items-center justify-between border-b border-[#eef1f5] pb-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0032ff]">
                  Live Preview
                </p>
                <h3 className="text-base font-semibold text-[#14171c]">What CET read</h3>
              </div>
              <FileText className="h-4 w-4 text-[#8a909b]" />
            </div>

            <div className="space-y-4 text-xs">
              <div className="rounded-2xl bg-[#f8fafd] px-4 py-3">
                <span className="mb-1 flex items-center gap-2 text-[#5f6672]">
                  <GraduationCap className="h-4 w-4 shrink-0 text-[#0032ff]" /> Education
                </span>
                {form.college ? (
                  <p className="break-words font-semibold leading-relaxed text-[#14171c] underline decoration-[#0032ff]/50 decoration-2 underline-offset-4">
                    {form.college} {form.graduationYear ? `'${form.graduationYear.slice(-2)}` : ""}
                  </p>
                ) : (
                  <p className="text-[#8a909b]">Upload resume or enter college</p>
                )}
              </div>

              <div className="rounded-2xl bg-[#f8fafd] px-4 py-3">
                <span className="mb-1 flex items-center gap-2 text-[#5f6672]">
                  <MapPin className="h-4 w-4 shrink-0 text-[#0032ff]" /> Target Hub
                </span>
                <p className="break-words font-semibold text-[#14171c]">
                  {form.preferredCity || "Bengaluru"}
                </p>
              </div>

              <div className="rounded-2xl bg-[#f8fafd] px-4 py-3.5">
                <span className="mb-2 flex items-center gap-2 text-[#5f6672]">
                  <Wrench className="h-4 w-4 text-[#0032ff]" /> Selected Signals
                </span>
                {form.skills.length === 0 && form.interests.length === 0 ? (
                  <p className="text-[#8a909b]">
                    Selected automatically after resume upload or in Step 3
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {form.skills.slice(0, 6).map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#14171c] ring-1 ring-[#e7ebf2]"
                      >
                        {s}
                      </span>
                    ))}
                    {form.interests.slice(0, 3).map((i) => (
                      <span
                        key={i}
                        className="rounded-full bg-[#e9edff] px-2.5 py-1 text-[11px] font-medium text-[#0032ff]"
                      >
                        {i}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
