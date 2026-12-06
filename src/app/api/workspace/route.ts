import { NextResponse } from "next/server";
import { INDIAN_FOUNDERS, INDIAN_STARTUPS } from "@/data/indianStartups";
import { rankFoundersForCandidate } from "@/lib/matcher";
import { createDefaultWorkspace, readWorkspace, writeWorkspace } from "@/lib/storage";
import { WorkspaceState } from "@/types/outreach";

export async function GET() {
  const workspace = await readWorkspace();
  const rankedMatches = rankFoundersForCandidate(
    workspace.candidate,
    INDIAN_STARTUPS,
    INDIAN_FOUNDERS
  );

  return NextResponse.json({
    workspace,
    startups: INDIAN_STARTUPS,
    founders: INDIAN_FOUNDERS,
    rankedMatches,
  });
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<WorkspaceState> & { reset?: boolean };
    if (body.reset) {
      const fresh = createDefaultWorkspace();
      await writeWorkspace(fresh);
      const rankedMatches = rankFoundersForCandidate(
        fresh.candidate,
        INDIAN_STARTUPS,
        INDIAN_FOUNDERS
      );
      return NextResponse.json({
        workspace: fresh,
        startups: INDIAN_STARTUPS,
        founders: INDIAN_FOUNDERS,
        rankedMatches,
      });
    }

    const current = await readWorkspace();
    let nextDrafts = body.drafts ?? current.drafts;
    let nextOutreach = body.outreach ?? current.outreach;

    // When the candidate background changes, clear un-sent cached drafts so Review & Send
    // immediately regenerates fresh emails matching the updated resume/profile.
    if (body.candidate && !body.drafts) {
      const preservedDrafts: WorkspaceState["drafts"] = {};
      const preservedOutreach: WorkspaceState["outreach"] = {};
      for (const [fid, rec] of Object.entries(current.outreach)) {
        if (rec.status !== "Not Contacted" && rec.status !== "Drafted") {
          preservedOutreach[fid] = rec;
          if (current.drafts[fid]) preservedDrafts[fid] = current.drafts[fid];
        }
      }
      nextDrafts = preservedDrafts;
      nextOutreach = preservedOutreach;
    }

    const updated: WorkspaceState = {
      ...current,
      ...body,
      candidate: body.candidate
        ? {
            ...current.candidate,
            ...body.candidate,
            hasBackground: true,
            updatedAt: new Date().toISOString(),
          }
        : current.candidate,
      drafts: nextDrafts,
      outreach: nextOutreach,
      customTemplate: body.customTemplate ?? current.customTemplate,
    };

    await writeWorkspace(updated);
    const rankedMatches = rankFoundersForCandidate(
      updated.candidate,
      INDIAN_STARTUPS,
      INDIAN_FOUNDERS
    );

    return NextResponse.json({
      workspace: updated,
      startups: INDIAN_STARTUPS,
      founders: INDIAN_FOUNDERS,
      rankedMatches,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update workspace" },
      { status: 400 }
    );
  }
}
