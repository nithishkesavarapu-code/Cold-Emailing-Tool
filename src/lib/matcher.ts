import type {
  CandidateProfile,
  FounderProfile,
  MatchSignal,
  RankedFounderMatch,
  StartupProfile,
} from "../types/outreach.ts";

const TIER_1_INDIA_TOKENS = ["iit", "iiit", "nit", "bits", "iim", "anna", "pes", "dtu", "nsut", "jadavpur"];

const FULL_INSTITUTE_ALIASES: { pattern: RegExp; token: string }[] = [
  { pattern: /\bindian institute of information technology\b/i, token: "iiit" },
  { pattern: /\bindian institute of technology\b/i, token: "iit" },
  { pattern: /\bnational institute of technology\b/i, token: "nit" },
  { pattern: /\bbirla institute of technology\b/i, token: "bits" },
  { pattern: /\bindian institute of management\b/i, token: "iim" },
];

function extractCollegeBrand(normalizedCollege: string): string | undefined {
  const words = normalizedCollege.split(" ");
  const direct = TIER_1_INDIA_TOKENS.find((t) => words.includes(t));
  if (direct) return direct;
  return FULL_INSTITUTE_ALIASES.find((a) => a.pattern.test(normalizedCollege))?.token;
}

function normalize(val: string): string {
  return val.toLowerCase().replace(/[^a-z0-9\s+]/g, " ").replace(/\s+/g, " ").trim();
}

export function computeInferredEmail(founder: FounderProfile, domain: string): {
  primary: string;
  alternatives: string[];
} {
  const first = founder.firstName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const last = founder.lastName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const fInitial = first.slice(0, 1);

  const candidatesByType: Record<FounderProfile["emailPatternType"], string[]> = {
    first: [`${first}@${domain}`, `${first}.${last}@${domain}`, `${fInitial}.${last}@${domain}`],
    "first.last": [`${first}.${last}@${domain}`, `${first}@${domain}`, `${fInitial}${last}@${domain}`],
    "f.last": [`${fInitial}.${last}@${domain}`, `${first}@${domain}`, `${first}.${last}@${domain}`],
  };

  const ordered = candidatesByType[founder.emailPatternType] || candidatesByType.first;
  return {
    primary: ordered[0],
    alternatives: ordered.slice(1),
  };
}

function checkEducationMatch(
  candidate: CandidateProfile,
  founder: FounderProfile
): MatchSignal | null {
  const userCollege = normalize(candidate.college);
  if (!userCollege) return null;

  for (const edu of founder.education) {
    const founderInst = normalize(edu.institution);
    if (!founderInst) continue;

    // Direct institution match (e.g., IIT Bombay === IIT Bombay, IIIT Ranchi, BITS Pilani)
    const userWords = userCollege.split(" ").filter((w) => w.length > 2);
    const exactMatch =
      founderInst.includes(userCollege) ||
      userCollege.includes(founderInst) ||
      (userWords.length >= 2 && userWords.every((w) => founderInst.includes(w)));

    if (exactMatch) {
      return {
        category: "Education",
        label: `Same Alma Mater (${edu.institution})`,
        points: 28,
        evidenceUser: candidate.college,
        evidenceFounder: `${edu.institution} (${edu.degree})`,
      };
    }
  }

  // Same engineering ecosystem (e.g. both IITs, both IIITs, or IIT/IIIT/BITS peer network)
  const userBrand = extractCollegeBrand(userCollege);
  if (userBrand) {
    const sameSystem = founder.education.find(
      (e) => extractCollegeBrand(normalize(e.institution)) === userBrand
    );
    if (sameSystem) {
      return {
        category: "Education",
        label: `${userBrand.toUpperCase()} Engineering Alumni`,
        points: 18,
        evidenceUser: candidate.college,
        evidenceFounder: sameSystem.institution,
      };
    }

    const peerSystem = founder.education.find((e) =>
      Boolean(extractCollegeBrand(normalize(e.institution)))
    );
    if (peerSystem) {
      return {
        category: "Education",
        label: `Indian Tech Campus Peer (${peerSystem.institution})`,
        points: 11,
        evidenceUser: candidate.college,
        evidenceFounder: peerSystem.institution,
      };
    }
  }

  return null;
}

function checkPastWorkMatch(
  candidate: CandidateProfile,
  founder: FounderProfile,
  startup: StartupProfile
): MatchSignal | null {
  const userCos = candidate.pastCompanies.map(normalize).filter(Boolean);
  if (userCos.length === 0) return null;

  for (const uc of userCos) {
    const matchedFounderCo = founder.pastCompanies.find(
      (fc) => normalize(fc).includes(uc) || uc.includes(normalize(fc))
    );
    if (matchedFounderCo) {
      return {
        category: "Past Work",
        label: `Shared Past Company (${matchedFounderCo})`,
        points: 22,
        evidenceUser: candidate.pastCompanies.find((c) => normalize(c) === uc) || uc,
        evidenceFounder: matchedFounderCo,
      };
    }
    if (normalize(startup.name).includes(uc) || uc.includes(normalize(startup.name))) {
      return {
        category: "Past Work",
        label: `Built with ${startup.name} Ecosystem`,
        points: 18,
        evidenceUser: uc,
        evidenceFounder: startup.name,
      };
    }
  }

  return null;
}

function checkSkillOverlap(
  candidate: CandidateProfile,
  founder: FounderProfile,
  startup: StartupProfile
): MatchSignal | null {
  const userSkills = new Map(candidate.skills.map((s) => [normalize(s), s]));
  const targetSkills = Array.from(new Set([...founder.skills, ...startup.techStack]));

  const matched: string[] = [];
  for (const ts of targetSkills) {
    const key = normalize(ts);
    if (userSkills.has(key)) {
      matched.push(userSkills.get(key)!);
    } else {
      for (const [uk, orig] of userSkills.entries()) {
        if ((uk.length > 3 && key.includes(uk)) || (key.length > 3 && uk.includes(key))) {
          matched.push(orig);
          break;
        }
      }
    }
  }

  const uniqueMatched = Array.from(new Set(matched));
  if (uniqueMatched.length === 0) return null;

  const points = Math.min(28, 7 + uniqueMatched.length * 5);
  return {
    category: "Skills & Stack",
    label: `${uniqueMatched.slice(0, 3).join(" + ")} Stack`,
    points,
    evidenceUser: uniqueMatched.join(", "),
    evidenceFounder: `${startup.name} uses ${uniqueMatched.slice(0, 4).join(", ")}`,
  };
}

function checkLocationMatch(
  candidate: CandidateProfile,
  founder: FounderProfile,
  startup: StartupProfile
): MatchSignal | null {
  const pref = normalize(candidate.preferredCity);
  const home = normalize(candidate.hometown);
  const targetCity = normalize(founder.city || startup.city);

  if (pref === "remote") {
    return startup.stage === "Seed" || startup.stage === "Series A"
      ? {
          category: "Location",
          label: `Remote-Friendly (${startup.city})`,
          points: 8,
          evidenceUser: "Target hub: Remote",
          evidenceFounder: `${startup.name} (${startup.stage})`,
        }
      : null;
  }
  if (pref && (targetCity.includes(pref) || pref.includes(targetCity))) {
    return {
      category: "Location",
      label: `${startup.city} Hub Match`,
      points: 12,
      evidenceUser: `Target hub: ${candidate.preferredCity}`,
      evidenceFounder: `${founder.name} is based in ${startup.city}`,
    };
  }
  if (home && (targetCity.includes(home) || home.includes(targetCity))) {
    return {
      category: "Location",
      label: `${startup.city} Local`,
      points: 10,
      evidenceUser: `Hometown: ${candidate.hometown}`,
      evidenceFounder: `${startup.city} HQ`,
    };
  }
  return null;
}

function checkInterestOverlap(
  candidate: CandidateProfile,
  founder: FounderProfile
): MatchSignal | null {
  const userInterests = candidate.interests.map((i) => ({ norm: normalize(i), raw: i }));
  const overlap: string[] = [];

  for (const fi of founder.interests) {
    const nfi = normalize(fi);
    const hit = userInterests.find(
      (ui) => ui.norm === nfi || (ui.norm.length > 4 && nfi.includes(ui.norm)) || (nfi.length > 4 && ui.norm.includes(nfi))
    );
    if (hit) overlap.push(fi);
  }

  if (overlap.length === 0) return null;
  const points = Math.min(14, 5 + overlap.length * 4);
  return {
    category: "Interests",
    label: overlap[0],
    points,
    evidenceUser: overlap.join(", "),
    evidenceFounder: `${founder.firstName}'s focus: ${overlap.join(", ")}`,
  };
}

export function rankFoundersForCandidate(
  candidate: CandidateProfile,
  startups: StartupProfile[],
  founders: FounderProfile[]
): RankedFounderMatch[] {
  const startupMap = new Map(startups.map((s) => [s.id, s]));

  const scored = founders
    .map((founder) => {
      const startup = startupMap.get(founder.startupId);
      if (!startup) return null;

      const signals: MatchSignal[] = [];
      const edu = checkEducationMatch(candidate, founder);
      if (edu) signals.push(edu);

      const work = checkPastWorkMatch(candidate, founder, startup);
      if (work) signals.push(work);

      const skill = checkSkillOverlap(candidate, founder, startup);
      if (skill) signals.push(skill);

      const loc = checkLocationMatch(candidate, founder, startup);
      if (loc) signals.push(loc);

      const interest = checkInterestOverlap(candidate, founder);
      if (interest) signals.push(interest);

      // Early-stage bonus for candidates explicitly targeting founding / early roles
      const isFoundingTarget = /founding|early|intern|0-to-1/i.test(candidate.targetRole);
      const stageBoost =
        isFoundingTarget && (startup.stage === "Seed" || startup.stage === "Series A") ? 6 : 2;

      const rawTotal = signals.reduce((sum, s) => sum + s.points, 0) + stageBoost;
      const score = Math.max(18, Math.min(99, rawTotal));

      signals.sort((a, b) => b.points - a.points);
      const topConnection = signals[0]?.label || `${startup.sector} in ${startup.city}`;
      const emails = computeInferredEmail(founder, startup.domain);

      return {
        rank: 0,
        score,
        founder,
        startup,
        topConnection,
        signals,
        inferredEmail: emails.primary,
        alternativeEmails: emails.alternatives,
      } satisfies RankedFounderMatch;
    })
    .filter((item): item is RankedFounderMatch => item !== null)
    .sort((a, b) => b.score - a.score || a.startup.name.localeCompare(b.startup.name));

  return scored.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
