import { NextResponse } from "next/server";
import { INDIAN_FOUNDERS, INDIAN_STARTUPS } from "@/data/indianStartups";
import { generatePersonalizedDraft } from "@/lib/email-generator";
import { rankFoundersForCandidate } from "@/lib/matcher";
import { readWorkspace, writeWorkspace } from "@/lib/storage";
import { CandidateProfile, EmailTemplateKey } from "@/types/outreach";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      founderId: string;
      templateKey?: EmailTemplateKey;
      candidateOverride?: CandidateProfile;
      customTemplateOverride?: { subject: string; body: string };
    };

    const workspace = await readWorkspace();
    const candidate = body.candidateOverride || workspace.candidate;
    const ranked = rankFoundersForCandidate(candidate, INDIAN_STARTUPS, INDIAN_FOUNDERS);
    const match = ranked.find((m) => m.founder.id === body.founderId);

    if (!match) {
      return NextResponse.json({ error: "Founder not found" }, { status: 404 });
    }

    const templateKey = body.templateKey || "cold-general";
    const draft = generatePersonalizedDraft(
      candidate,
      match,
      templateKey,
      body.customTemplateOverride || workspace.customTemplate
    );

    const existingOutreach = workspace.outreach[body.founderId];
    const nextOutreach =
      existingOutreach && existingOutreach.status !== "Not Contacted"
        ? existingOutreach
        : {
            founderId: body.founderId,
            status: "Drafted" as const,
            notes: existingOutreach?.notes || "",
            lastActionAt: new Date().toISOString(),
            followUpDay: 0 as const,
            history: [
              ...(existingOutreach?.history || []),
              {
                timestamp: new Date().toISOString(),
                action: "Draft generated",
                detail: `Template: ${templateKey}`,
              },
            ],
          };

    const updated = {
      ...workspace,
      drafts: {
        ...workspace.drafts,
        [body.founderId]: draft,
      },
      outreach: {
        ...workspace.outreach,
        [body.founderId]: nextOutreach,
      },
    };
    await writeWorkspace(updated);

    return NextResponse.json({
      draft,
      outreach: nextOutreach,
      match,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate draft" },
      { status: 400 }
    );
  }
}
