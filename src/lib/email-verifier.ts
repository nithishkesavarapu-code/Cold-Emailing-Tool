import dns from "node:dns/promises";
import type { EmailVerificationResult, FounderProfile } from "../types/outreach.ts";

function inferProviderFromMx(records: { exchange: string; priority: number }[]): string {
  const joined = records.map((r) => r.exchange.toLowerCase()).join(" ");
  if (joined.includes("google") || joined.includes("aspmx") || joined.includes("gmail")) {
    return "Google Workspace";
  }
  if (joined.includes("outlook") || joined.includes("protection.outlook.com")) {
    return "Microsoft 365";
  }
  if (joined.includes("zoho")) return "Zoho Mail";
  if (joined.includes("protonmail") || joined.includes("proton.ch")) return "Proton Mail";
  if (joined.includes("improvmx") || joined.includes("forwardemail")) return "Custom Forwarding";
  if (joined.includes("mimecast") || joined.includes("pphosted")) return "Enterprise Secure Gateway";
  return records.length > 0 ? records[0].exchange : "No MX Found";
}

export function buildCandidateAddresses(
  founder: Pick<FounderProfile, "firstName" | "lastName" | "emailPatternType">,
  domain: string
): EmailVerificationResult["candidates"] {
  const first = founder.firstName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const last = founder.lastName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const f = first.slice(0, 1);

  const list = [
    {
      address: `${first}@${domain}`,
      pattern: "first@domain",
      likelihood: (founder.emailPatternType === "first" ? "High" : "Medium") as "High" | "Medium" | "Low",
    },
    {
      address: `${first}.${last}@${domain}`,
      pattern: "first.last@domain",
      likelihood: (founder.emailPatternType === "first.last" ? "High" : "Medium") as "High" | "Medium" | "Low",
    },
    {
      address: `${f}.${last}@${domain}`,
      pattern: "f.last@domain",
      likelihood: (founder.emailPatternType === "f.last" ? "High" : "Low") as "High" | "Medium" | "Low",
    },
    {
      address: `${f}${last}@${domain}`,
      pattern: "flast@domain",
      likelihood: "Low" as const,
    },
  ];

  // Sort High -> Medium -> Low
  const rankOrder = { High: 0, Medium: 1, Low: 2 };
  return list.sort((a, b) => rankOrder[a.likelihood] - rankOrder[b.likelihood]);
}

export async function verifyDomainAndPatterns(
  founder: Pick<FounderProfile, "firstName" | "lastName" | "emailPatternType">,
  domain: string
): Promise<EmailVerificationResult> {
  const cleanDomain = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const candidates = buildCandidateAddresses(founder, cleanDomain);
  const notes: string[] = [];

  let mxRecords: { exchange: string; priority: number }[] = [];
  let mxValid = false;
  let spfPresent = false;
  let dmarcPresent = false;

  try {
    const mx = await dns.resolveMx(cleanDomain);
    mxRecords = mx
      .map((r) => ({ exchange: r.exchange, priority: r.priority }))
      .sort((a, b) => a.priority - b.priority);
    mxValid = mxRecords.length > 0;
  } catch {
    notes.push("MX lookup failed or timed out in current network environment.");
  }

  try {
    const txt = await dns.resolveTxt(cleanDomain);
    const flat = txt.map((chunks) => chunks.join("")).join("\n").toLowerCase();
    spfPresent = flat.includes("v=spf1");
  } catch {
    // Non-fatal
  }

  try {
    const dmarcTxt = await dns.resolveTxt(`_dmarc.${cleanDomain}`);
    const flatDmarc = dmarcTxt.map((chunks) => chunks.join("")).join("\n").toLowerCase();
    dmarcPresent = flatDmarc.includes("v=dmarc1");
  } catch {
    // Non-fatal
  }

  const mailProvider = inferProviderFromMx(mxRecords);
  if (mxValid) {
    notes.push(`Domain accepts mail via ${mailProvider} (${mxRecords.length} MX record${mxRecords.length > 1 ? "s" : ""}).`);
  }
  if (mailProvider === "Google Workspace" || mailProvider === "Microsoft 365") {
    notes.push(
      "Note: Google Workspace & M365 often enable catch-all or mask RCPT TO responses; verify mailbox existence via low-volume bounce check or dedicated verification API before bulk outreach."
    );
  }
  notes.push("Assignment safety guard: Never sends live cold emails to founders from this tool.");

  return {
    domain: cleanDomain,
    primaryCandidate: candidates[0].address,
    candidates,
    mxValid,
    mxRecords,
    mailProvider,
    spfPresent,
    dmarcPresent,
    checkedAt: new Date().toISOString(),
    notes,
  };
}
