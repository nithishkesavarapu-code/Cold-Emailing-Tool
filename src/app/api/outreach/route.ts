import { NextResponse } from "next/server";
import { readWorkspace, writeWorkspace } from "@/lib/storage";
import { OutreachStatus } from "@/types/outreach";

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      founderId: string;
      status?: OutreachStatus;
      notes?: string;
      followUpDay?: 0 | 7 | 14 | 21;
    };

    const workspace = await readWorkspace();
    const existing = workspace.outreach[body.founderId];
    const now = new Date().toISOString();

    const nextStatus = body.status ?? existing?.status ?? "Drafted";
    const nextNotes = body.notes !== undefined ? body.notes : existing?.notes ?? "";
    const nextFollowUp = body.followUpDay ?? existing?.followUpDay ?? 0;

    const history = [...(existing?.history || [])];
    if (body.status && body.status !== existing?.status) {
      history.push({
        timestamp: now,
        action: `Status changed to ${body.status}`,
      });
    }

    const updatedRecord = {
      founderId: body.founderId,
      status: nextStatus,
      notes: nextNotes,
      lastActionAt: now,
      testSentTo: existing?.testSentTo,
      previewUrl: existing?.previewUrl,
      followUpDay: nextFollowUp,
      history,
    };

    await writeWorkspace({
      ...workspace,
      outreach: {
        ...workspace.outreach,
        [body.founderId]: updatedRecord,
      },
    });

    return NextResponse.json({ outreach: updatedRecord });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update outreach" },
      { status: 400 }
    );
  }
}
