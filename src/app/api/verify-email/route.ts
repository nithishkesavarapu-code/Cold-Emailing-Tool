import { NextResponse } from "next/server";
import { INDIAN_FOUNDERS, INDIAN_STARTUPS } from "@/data/indianStartups";
import { verifyDomainAndPatterns } from "@/lib/email-verifier";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      founderId?: string;
      domain?: string;
      firstName?: string;
      lastName?: string;
    };

    const founder = INDIAN_FOUNDERS.find((f) => f.id === body.founderId);
    const startup = founder ? INDIAN_STARTUPS.find((s) => s.id === founder.startupId) : undefined;

    const targetDomain = body.domain || startup?.domain;
    if (!targetDomain) {
      return NextResponse.json({ error: "Startup domain is required" }, { status: 400 });
    }

    const person = founder || {
      firstName: body.firstName || "Founder",
      lastName: body.lastName || "Team",
      emailPatternType: "first" as const,
    };

    const result = await verifyDomainAndPatterns(person, targetDomain);
    return NextResponse.json({ verification: result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Verification failed" },
      { status: 500 }
    );
  }
}
