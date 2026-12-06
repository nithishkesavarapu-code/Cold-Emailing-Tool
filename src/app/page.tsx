"use client";

import { useCallback, useEffect, useState } from "react";
import { BackgroundScreen } from "@/components/BackgroundScreen";
import { AppTab, Navbar } from "@/components/Navbar";
import { OutreachTrackerScreen } from "@/components/OutreachTrackerScreen";
import { PeopleDirectoryScreen } from "@/components/PeopleDirectoryScreen";
import { ProfileDrawer } from "@/components/ProfileDrawer";
import { ReviewSendScreen } from "@/components/ReviewSendScreen";
import { SourcingCostScreen } from "@/components/SourcingCostScreen";
import {
  CandidateProfile,
  EmailDraft,
  EmailTemplateKey,
  OutreachRecord,
  OutreachStatus,
  RankedFounderMatch,
  StartupProfile,
  WorkspaceState,
} from "@/types/outreach";

interface WorkspacePayload {
  workspace: WorkspaceState;
  startups: StartupProfile[];
  rankedMatches: RankedFounderMatch[];
}

const STORAGE_KEY = "cet_workspace_v1";

function saveClientWorkspace(workspace: WorkspaceState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // ignore storage quota errors
  }
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<AppTab>("background");
  const [data, setData] = useState<WorkspacePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [inspectedMatch, setInspectedMatch] = useState<RankedFounderMatch | null>(null);
  const [selectedFounderId, setSelectedFounderId] = useState<string>("");
  const [resetCount, setResetCount] = useState(0);

  const fetchWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace", { cache: "no-store" });
      let json = (await res.json()) as WorkspacePayload;

      // On stateless serverless hosts (e.g. Vercel), rehydrate from browser storage if container is cold
      try {
        const savedRaw = localStorage.getItem(STORAGE_KEY);
        const serverIsFresh =
          !json.workspace.candidate.hasBackground &&
          Object.keys(json.workspace.outreach).length === 0;
        if (savedRaw && serverIsFresh) {
          const saved = JSON.parse(savedRaw) as WorkspaceState;
          if (saved.candidate?.hasBackground || Object.keys(saved.outreach || {}).length > 0) {
            const syncRes = await fetch("/api/workspace", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(saved),
            });
            if (syncRes.ok) {
              json = (await syncRes.json()) as WorkspacePayload;
            }
          }
        }
      } catch {
        // ignore invalid localStorage data
      }

      setData(json);
      setSelectedFounderId((prev) => prev || json.rankedMatches[0]?.founder.id || "");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  const handleSaveCandidate = async (updatedCandidate: CandidateProfile) => {
    const res = await fetch("/api/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidate: updatedCandidate }),
    });
    const json = (await res.json()) as WorkspacePayload;
    if (!res.ok) throw new Error("Could not save candidate");
    setData(json);
    saveClientWorkspace(json.workspace);
    if (json.rankedMatches[0]) {
      setSelectedFounderId(json.rankedMatches[0].founder.id);
    }
  };

  const handleSaveCustomTemplate = async (customTemplate: { subject: string; body: string }) => {
    const res = await fetch("/api/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customTemplate }),
    });
    const json = (await res.json()) as WorkspacePayload;
    if (res.ok) {
      setData(json);
      saveClientWorkspace(json.workspace);
    }
  };

  const handleResetDemo = async () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const res = await fetch("/api/workspace", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reset: true }),
    });
    const json = (await res.json()) as WorkspacePayload;
    if (res.ok) {
      setData(json);
      setInspectedMatch(null);
      setSelectedFounderId(json.rankedMatches[0]?.founder.id || "");
      setResetCount((c) => c + 1);
      setActiveTab("background");
    }
  };

  const handleOpenComposer = (founderId: string) => {
    setSelectedFounderId(founderId);
    setInspectedMatch(null);
    setActiveTab("review");
  };

  const handleDraftGenerated = (draft: EmailDraft, outreachRecord: OutreachRecord) => {
    setData((prev) => {
      if (!prev) return prev;
      const nextWorkspace = {
        ...prev.workspace,
        drafts: { ...prev.workspace.drafts, [draft.founderId]: draft },
        outreach: { ...prev.workspace.outreach, [draft.founderId]: outreachRecord },
      };
      saveClientWorkspace(nextWorkspace);
      return { ...prev, workspace: nextWorkspace };
    });
  };

  const handleTestSent = (outreachRecord: OutreachRecord, draft: EmailDraft) => {
    setData((prev) => {
      if (!prev) return prev;
      const nextWorkspace = {
        ...prev.workspace,
        drafts: { ...prev.workspace.drafts, [draft.founderId]: draft },
        outreach: { ...prev.workspace.outreach, [draft.founderId]: outreachRecord },
      };
      saveClientWorkspace(nextWorkspace);
      return { ...prev, workspace: nextWorkspace };
    });
  };

  const handleUpdateOutreach = async (
    founderId: string,
    patch: { status?: OutreachStatus; notes?: string; followUpDay?: 0 | 7 | 14 | 21 }
  ) => {
    const res = await fetch("/api/outreach", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ founderId, ...patch }),
    });
    const json = await res.json();
    if (res.ok && json.outreach) {
      setData((prev) => {
        if (!prev) return prev;
        const nextWorkspace = {
          ...prev.workspace,
          outreach: { ...prev.workspace.outreach, [founderId]: json.outreach },
        };
        saveClientWorkspace(nextWorkspace);
        return { ...prev, workspace: nextWorkspace };
      });
    }
  };

  const handleOpenFollowUpDraft = async (founderId: string, templateKey: EmailTemplateKey) => {
    const res = await fetch("/api/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        founderId,
        templateKey,
        candidateOverride: data?.workspace.candidate,
      }),
    });
    const json = await res.json();
    if (res.ok && json.draft) {
      handleDraftGenerated(json.draft, json.outreach);
      setSelectedFounderId(founderId);
      setActiveTab("review");
    }
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f5f8]">
        <div className="rounded-2xl border border-[#e6e9ee] bg-white px-6 py-4 text-sm font-medium text-[#5f6672] shadow-xs">
          Loading CET...
        </div>
      </div>
    );
  }

  const { workspace, startups, rankedMatches } = data;
  const draftsCount = Object.keys(workspace.drafts).length;
  const sentCount = Object.values(workspace.outreach).filter(
    (r) => r.status === "Test Sent" || r.status === "Replied" || r.status === "Coffee Chat Booked"
  ).length;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        totalFounders={rankedMatches.length}
        draftsCount={draftsCount}
        sentCount={sentCount}
        onResetDemo={handleResetDemo}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-10">
        {activeTab === "background" && (
          <BackgroundScreen
            key={resetCount}
            candidate={workspace.candidate}
            onSaveCandidate={handleSaveCandidate}
            onContinue={() => setActiveTab("people")}
            totalFounders={rankedMatches.length}
            topMatchScore={rankedMatches[0]?.score || 85}
            hasBackground={Boolean(workspace.candidate.hasBackground)}
          />
        )}

        {activeTab === "people" && (
          <PeopleDirectoryScreen
            matches={rankedMatches}
            outreach={workspace.outreach}
            onInspectProfile={(match) => setInspectedMatch(match)}
            onOpenComposer={handleOpenComposer}
          />
        )}

        {activeTab === "review" && (
          <ReviewSendScreen
            key={`${selectedFounderId || rankedMatches[0]?.founder.id || "default"}-${workspace.candidate.updatedAt}`}
            candidate={workspace.candidate}
            matches={rankedMatches}
            selectedFounderId={selectedFounderId || rankedMatches[0]?.founder.id || ""}
            onSelectFounder={setSelectedFounderId}
            drafts={workspace.drafts}
            outreach={workspace.outreach}
            customTemplate={workspace.customTemplate}
            onSaveCustomTemplate={handleSaveCustomTemplate}
            onDraftGenerated={handleDraftGenerated}
            onTestSent={handleTestSent}
          />
        )}

        {activeTab === "track" && (
          <OutreachTrackerScreen
            matches={rankedMatches}
            outreach={workspace.outreach}
            onUpdateOutreach={handleUpdateOutreach}
            onOpenFollowUpDraft={handleOpenFollowUpDraft}
          />
        )}

        {activeTab === "sourcing" && <SourcingCostScreen startups={startups} />}
      </main>

      <ProfileDrawer
        match={inspectedMatch}
        onClose={() => setInspectedMatch(null)}
        onOpenComposer={handleOpenComposer}
      />

      <footer className="border-t border-[#e6e9ee] bg-[#0b1330] px-6 py-5 text-xs text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-white">CET (Cold Emailing Tool)</strong> · Built for the Proofr Founding
            Full-Stack Tech Internship assignment
          </span>
          <span className="text-slate-400">
            Zero API keys · Assignment Safe Mode active (never emails real founders)
          </span>
        </div>
      </footer>
    </div>
  );
}
