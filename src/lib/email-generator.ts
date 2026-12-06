import type {
  CandidateProfile,
  EmailDraft,
  EmailTemplateKey,
  RankedFounderMatch,
} from "../types/outreach.ts";

function shortenCollege(college: string): string {
  const c = college.trim();
  if (!c) return "Engineering";
  const iiit = c.match(/Indian Institute of Information Technology\s+([A-Za-z]+)/i);
  if (iiit) return `IIIT ${iiit[1]}`;
  const iit = c.match(/Indian Institute of Technology\s+([A-Za-z]+)/i);
  if (iit) return `IIT ${iit[1]}`;
  const nit = c.match(/National Institute of Technology\s+([A-Za-z]+)/i);
  if (nit) return `NIT ${nit[1]}`;
  return c.length > 28 ? c.split(/[,–-]/)[0].trim().slice(0, 28) : c;
}

function shortenDegree(degree: string): string {
  const d = degree.trim();
  if (!d) return "CS";
  if (/computer science/i.test(d)) return "Computer Science";
  return d.length > 24 ? d.split(/[,–-]/)[0].trim() : d;
}

function formatProofSentence(rawSummary: string): string {
  const clean = rawSummary.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const clipped = clean.length > 180 ? `${clean.slice(0, 177).replace(/\s+\S*$/, "")}...` : clean;
  if (/^(recently|i\s|built|shipped|created|developed|designed|led|worked)/i.test(clipped)) {
    const normalized =
      /^(recently|i\s)/i.test(clipped)
        ? clipped
        : `Recently, I ${clipped.charAt(0).toLowerCase()}${clipped.slice(1)}`;
    return normalized.endsWith(".") ? normalized : `${normalized}.`;
  }
  return `Recently, I worked on ${clipped}${clipped.endsWith(".") ? "" : "."}`;
}

function pickNaturalHook(
  candidate: CandidateProfile,
  match: RankedFounderMatch
): { hookParagraph: string; hooks: string[]; subjectLine: string } {
  const { founder, startup, signals } = match;
  const hooks: string[] = [];
  const collegeShort = shortenCollege(candidate.college);
  const gradSuffix = candidate.graduationYear ? ` '${candidate.graduationYear.slice(-2)}` : "";

  const eduSignal = signals.find((s) => s.category === "Education");
  const workSignal = signals.find((s) => s.category === "Past Work");
  const interestSignal = signals.find((s) => s.category === "Interests");
  const skillSignal = signals.find((s) => s.category === "Skills & Stack");

  let hookParagraph = `I've been following ${startup.name}'s work in ${startup.city} and wanted to reach out directly.`;
  let subjectLine = `${startup.name} — ${collegeShort}${gradSuffix}`;

  if (workSignal) {
    hookParagraph = `I noticed you were at ${workSignal.evidenceFounder} before starting ${startup.name}. Having worked at ${workSignal.evidenceUser}, your background really caught my eye.`;
    subjectLine = `Ex-${workSignal.evidenceUser.split(" ")[0]} engineer — ${startup.name}`;
    hooks.push(workSignal.evidenceFounder);
  } else if (eduSignal && eduSignal.points >= 18) {
    hookParagraph = `I'm currently studying at ${collegeShort} and came across ${startup.name} while looking at founders from ${eduSignal.evidenceFounder}.`;
    subjectLine = `${collegeShort}${gradSuffix} — ${startup.name}`;
    hooks.push(eduSignal.evidenceFounder);
  } else if (interestSignal && skillSignal) {
    const sharedSkill = skillSignal.evidenceUser.split(",")[0].trim();
    hookParagraph = `I spend most of my time building in ${interestSignal.label.toLowerCase()} with ${sharedSkill}, which is how I came across ${startup.name}.`;
    subjectLine = `${sharedSkill} engineer interested in ${startup.name}`;
    hooks.push(interestSignal.label, sharedSkill);
  } else if (skillSignal) {
    const topTwo = skillSignal.evidenceUser
      .split(",")
      .slice(0, 2)
      .map((s) => s.trim())
      .join(" and ");
    hookParagraph = `I've been building projects with ${topTwo} and noticed ${startup.name} works with a very similar stack in ${startup.city}.`;
    subjectLine = `${topTwo} developer — ${startup.name}`;
    hooks.push(topTwo);
  } else {
    subjectLine = `Quick note on ${startup.name} — ${founder.firstName}`;
  }

  return { hookParagraph, hooks, subjectLine };
}

export function generatePersonalizedDraft(
  candidate: CandidateProfile,
  match: RankedFounderMatch,
  templateKey: EmailTemplateKey,
  customTemplate?: { subject: string; body: string }
): EmailDraft {
  const { founder, startup } = match;
  const { hookParagraph, hooks, subjectLine } = pickNaturalHook(candidate, match);
  const collegeShort = candidate.college.trim() ? shortenCollege(candidate.college) : "";
  const degreeShort = shortenDegree(candidate.degree);
  const gradLabel = candidate.graduationYear ? ` (Class of ${candidate.graduationYear})` : "";
  const schoolPhrase = collegeShort ? ` at ${collegeShort}` : "";
  const senderName = candidate.fullName.trim() || "[Your Name]";
  const topSkills = candidate.skills.slice(0, 3).join(", ") || "TypeScript, React, and Python";
  const proofSentence = formatProofSentence(candidate.projectsSummary);
  const shortRole =
    candidate.targetRole.replace(/\s*\/\s*Intern/i, "").trim() || "Engineering Intern";

  if (templateKey === "custom" && customTemplate) {
    const replacements: Record<string, string> = {
      "{{firstName}}": founder.firstName,
      "{{founderName}}": founder.name,
      "{{startup}}": startup.name,
      "{{city}}": startup.city,
      "{{hook}}": hookParagraph,
      "{{skills}}": topSkills,
      "{{proofPoint}}": proofSentence,
      "{{college}}": collegeShort || "Engineering",
      "{{senderName}}": senderName,
      "{{targetRole}}": shortRole,
    };
    let subject = customTemplate.subject;
    let body = customTemplate.body;
    for (const [token, value] of Object.entries(replacements)) {
      subject = subject.split(token).join(value);
      body = body.split(token).join(value);
    }
    return {
      founderId: founder.id,
      templateKey,
      subject,
      body: body.replace(/\n{3,}/g, "\n\n").trim(),
      groundingHooks: hooks,
      updatedAt: new Date().toISOString(),
    };
  }

  if (templateKey === "followup-day7") {
    return {
      founderId: founder.id,
      templateKey,
      subject: `Re: ${subjectLine}`,
      body: `Hi ${founder.firstName},

Just following up on my note from last week in case it got buried. I'm still very interested in contributing to ${startup.name} on the engineering side.

If you're open to a quick 10–15 minute call, I'd love to learn what the team is prioritizing right now.

Best,
${senderName}`,
      groundingHooks: hooks,
      updatedAt: new Date().toISOString(),
    };
  }

  if (templateKey === "followup-day14") {
    return {
      founderId: founder.id,
      templateKey,
      subject: `Re: ${subjectLine}`,
      body: `Hi ${founder.firstName},

Circling back briefly — I know things move quickly at ${startup.name}. If there's room for an extra pair of hands working with ${topSkills}, I'd be happy to start with a small trial project.

Best,
${senderName}`,
      groundingHooks: hooks,
      updatedAt: new Date().toISOString(),
    };
  }

  if (templateKey === "followup-day21") {
    return {
      founderId: founder.id,
      templateKey,
      subject: `Re: ${subjectLine}`,
      body: `Hi ${founder.firstName},

Final follow-up so I don't crowd your inbox. Wishing you and the team at ${startup.name} all the best this quarter!

Best,
${senderName}`,
      groundingHooks: hooks,
      updatedAt: new Date().toISOString(),
    };
  }

  if (templateKey === "cold-builder") {
    const stackPair = startup.techStack.slice(0, 2).join(" and ");
    const proofBlock = proofSentence ? `\n\n${proofSentence}` : "";
    return {
      founderId: founder.id,
      templateKey,
      subject: `Engineering at ${startup.name} — ${senderName}`,
      body: `Hi ${founder.firstName},

I've been looking closely at ${startup.name} and really admire the ${stackPair} engineering work your team is doing in ${startup.city}.

I'm a ${degreeShort} student${schoolPhrase}${gradLabel} working primarily with ${topSkills}.${proofBlock}

I'd love to contribute as a ${shortRole} and am happy to take on a short technical task or trial project first. Would you be open to a quick chat next week?

Best,
${senderName}`,
      groundingHooks: hooks,
      updatedAt: new Date().toISOString(),
    };
  }

  // Default: "cold-general" — natural, warm, clean English (like Mapped)
  const proofBlock = proofSentence ? ` ${proofSentence}` : "";
  return {
    founderId: founder.id,
    templateKey: "cold-general",
    subject: subjectLine,
    body: `Hi ${founder.firstName},

${hookParagraph}

I'm a ${degreeShort} student${schoolPhrase}${gradLabel} focused on ${topSkills}.${proofBlock}

I'd love to learn more about what you're building at ${startup.name} and explore how I could help as a ${shortRole}. Do you have 10–15 minutes for a quick chat next week?

Best,
${senderName}`,
    groundingHooks: hooks,
    updatedAt: new Date().toISOString(),
  };
}
