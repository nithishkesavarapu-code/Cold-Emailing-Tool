import type { CandidateProfile } from "../types/outreach.ts";

const SKILL_CATALOG = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "React",
  "Next.js",
  "Node.js",
  "FastAPI",
  "NestJS",
  "Vue.js",
  "React Native",
  "GraphQL",
  "REST APIs",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "ClickHouse",
  "Redis",
  "Kafka",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "AI Agents",
  "LLMs",
  "PyTorch",
  "TensorFlow",
  "MCP",
  "OAuth",
  "WebRTC",
  "OpenTelemetry",
  "Playwright",
  "Tailwind CSS",
  "Distributed Systems",
  "CI/CD",
  "Git",
  "Linux",
  "SQL",
  "Prisma",
  "Django",
  "Cloudflare Workers",
  "UPI",
  "Fintech",
];

const INTEREST_CATALOG = [
  "Open Source",
  "AI Agents",
  "Developer Tools",
  "Hackathons",
  "Distributed Systems",
  "Product Design",
  "Fintech",
  "Startups",
  "Building in Public",
  "Competitive Programming",
  "Writing",
  "Design Systems",
  "Running",
  "Music",
  "SpaceTech",
  "CleanTech",
  "LLMOps",
  "Security",
  "System Architecture",
  "Side Projects",
];

const INDIAN_HUBS = [
  "Bengaluru",
  "Bangalore",
  "Mumbai",
  "Delhi",
  "Gurugram",
  "Gurgaon",
  "Noida",
  "Chennai",
  "Hyderabad",
  "Pune",
  "Kochi",
  "Ranchi",
];

const INSTITUTION_PATTERNS: { regex: RegExp; canonical?: string }[] = [
  { regex: /\b(IIIT\s+[A-Z][A-Za-z]+|Indian Institute of Information Technology(?:\s+[A-Z][A-Za-z]+)?)/i },
  { regex: /\b(IIT\s+[A-Z][A-Za-z]+|Indian Institute of Technology(?:\s+[A-Z][A-Za-z]+)?)/i },
  { regex: /\b(NIT\s+[A-Z][A-Za-z]+|National Institute of Technology(?:\s+[A-Z][A-Za-z]+)?)/i },
  { regex: /\b(BITS\s+Pilani(?:\s+[A-Za-z]+)?)/i, canonical: "BITS Pilani" },
  { regex: /\b(IIM\s+[A-Z][A-Za-z]+)/i },
  { regex: /\b(PES\s+University|PESU)/i, canonical: "PES University Bengaluru" },
  { regex: /\b(DTU|NSUT|NSIT|VIT\s+Vellore|SRM|Anna University|Jadavpur University|Manipal|IIEST|COEP|VJTI|RVCE|BMSCE)/i },
  { regex: /([A-Z][A-Za-z\s]+(?:University|Institute of Technology|College of Engineering))/ },
];

const WELL_KNOWN_COMPANIES = [
  "Google",
  "Microsoft",
  "Amazon",
  "AWS",
  "Meta",
  "Flipkart",
  "Swiggy",
  "Zomato",
  "Razorpay",
  "Postman",
  "BrowserStack",
  "Freshworks",
  "Atlan",
  "Zerodha",
  "Cred",
  "CRED",
  "PhonePe",
  "Paytm",
  "Meesho",
  "Groww",
  "Juspay",
  "Setu",
  "Gojek",
  "Rubrik",
  "Nutanix",
  "Adobe",
  "Uber",
  "Dunzo",
  "Hasura",
  "Appsmith",
  "SigNoz",
  "Composio",
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCity(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("bangalore") || lower.includes("bengaluru")) return "Bengaluru";
  if (lower.includes("delhi") || lower.includes("gurugram") || lower.includes("gurgaon") || lower.includes("noida")) {
    return "Delhi NCR";
  }
  if (lower.includes("mumbai")) return "Mumbai";
  if (lower.includes("chennai")) return "Chennai";
  if (lower.includes("hyderabad")) return "Hyderabad";
  if (lower.includes("kochi")) return "Kochi";
  return raw;
}

export function extractProfileFromText(
  rawText: string,
  existing?: Partial<CandidateProfile>
): CandidateProfile {
  const text = rawText.replace(/\r\n/g, "\n").trim();
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Name (from existing or first clean header line)
  let fullName = existing?.fullName?.trim() || "";
  if (!fullName && lines.length > 0) {
    const firstLine = lines[0].replace(/[|•].*$/, "").trim();
    if (firstLine.length >= 3 && firstLine.length <= 45 && !firstLine.includes("@")) {
      fullName = firstLine;
    }
  }

  // 2. Email
  const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const email = existing?.email?.trim() || emailMatch?.[0] || "";

  // 3. College & Degree & Grad Year
  let college = existing?.college?.trim() || "";
  if (!college) {
    for (const pattern of INSTITUTION_PATTERNS) {
      const m = text.match(pattern.regex);
      if (m) {
        college = (pattern.canonical || m[1] || m[0]).replace(/\s+/g, " ").trim();
        break;
      }
    }
  }

  let degree = existing?.degree?.trim() || "";
  if (!degree) {
    const degreeMatch = text.match(
      /\b(B\.?Tech|B\.?E\.?|M\.?Tech|Dual Degree|B\.?Sc|M\.?Sc|BCA|MCA)[^,\n|]{0,45}/i
    );
    if (degreeMatch) {
      degree = degreeMatch[0].replace(/\s+/g, " ").trim();
    }
  }

  let graduationYear = existing?.graduationYear?.trim() || "";
  if (!graduationYear) {
    const gradMatch = text.match(/(?:class of|graduating|expected|batch|\b20\d{2}\s*[-–]\s*)\s*(202[4-9]|2030)\b/i);
    const anyYear = text.match(/\b(202[4-9])\b/);
    graduationYear = gradMatch?.[1] || anyYear?.[1] || "";
  }

  // 4. Skills (canonical + common CV aliases)
  const detectedSkills = new Set<string>(existing?.skills || []);
  for (const skill of SKILL_CATALOG) {
    const rx = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(skill)}(?:$|[^a-z0-9])`, "i");
    if (rx.test(text)) {
      detectedSkills.add(skill);
    }
  }
  const SKILL_ALIASES: [RegExp, string][] = [
    [/\bnode(?:\.js|js)\b/i, "Node.js"],
    [/\bnext(?:\.js|js)\b/i, "Next.js"],
    [/\bpostgres(?:ql)?\b/i, "PostgreSQL"],
    [/\btailwind(?:\s*css)?\b/i, "Tailwind CSS"],
    [/\brest(?:ful)?\s*apis?\b/i, "REST APIs"],
    [/\bk8s\b/i, "Kubernetes"],
    [/\b(?:gen\s*ai|generative\s*ai|llm|llms)\b/i, "LLMs"],
    [/\b(?:ai\s*agents?|agentic)\b/i, "AI Agents"],
    [/\breact(?:\.js|js)\b/i, "React"],
    [/\bvue(?:\.js|js)\b/i, "Vue.js"],
  ];
  for (const [rx, canonical] of SKILL_ALIASES) {
    if (rx.test(text)) detectedSkills.add(canonical);
  }

  // 5. Past Companies / Internships
  const detectedCompanies = new Set<string>(existing?.pastCompanies || []);
  for (const company of WELL_KNOWN_COMPANIES) {
    const rx = new RegExp(`\\b${escapeRegex(company)}\\b`, "i");
    if (rx.test(text)) {
      detectedCompanies.add(company);
    }
  }
  const internMatches = text.matchAll(
    /(?:intern(?:ship)?\s+(?:at|@)\s+|software\s+engineer\s+(?:at|@)\s+)([A-Z][A-Za-z0-9.& -]{2,28})/gi
  );
  for (const m of internMatches) {
    const candidateCo = m[1].split(/[,|\n(]/)[0].trim();
    if (candidateCo.length >= 2) detectedCompanies.add(candidateCo);
  }

  // 6. Interests / Activities
  const combinedForInterests = `${text}\n${existing?.outsideWorkAnswer || ""}`;
  const detectedInterests = new Set<string>(existing?.interests || []);
  for (const interest of INTEREST_CATALOG) {
    const rx = new RegExp(`\\b${escapeRegex(interest)}\\b`, "i");
    if (rx.test(combinedForInterests)) {
      detectedInterests.add(interest);
    }
  }
  if (/\bgithub\b|\bopen[- ]source\b|\bpr\b|\bcontributor\b/i.test(combinedForInterests)) {
    detectedInterests.add("Open Source");
  }
  if (/\bhackathon\b|\bwinner\b|\bfinalist\b/i.test(combinedForInterests)) {
    detectedInterests.add("Hackathons");
  }
  if (/\bagent\b|\bagentic\b|\bllm\b|\brag\b|\bmcp\b/i.test(combinedForInterests)) {
    detectedInterests.add("AI Agents");
  }
  if (/\bdeveloper\s*tools?\b|\bsdk\b|\bcli\b|\bapi\b/i.test(combinedForInterests)) {
    detectedInterests.add("Developer Tools");
  }
  if (/\bdistributed\b|\bmicroservices\b|\bsystem\s*design\b/i.test(combinedForInterests)) {
    detectedInterests.add("Distributed Systems");
  }
  if (/\bfintech\b|\bpayments?\b|\bupi\b|\bcredit\b/i.test(combinedForInterests)) {
    detectedInterests.add("Fintech");
  }

  // 7. Hometown / Preferred City
  let hometown = existing?.hometown?.trim() || "";
  if (!hometown) {
    for (const hub of INDIAN_HUBS) {
      if (new RegExp(`\\b${escapeRegex(hub)}\\b`, "i").test(text)) {
        hometown = hub;
        break;
      }
    }
  }
  const preferredCity = existing?.preferredCity?.trim() || (hometown ? normalizeCity(hometown) : "Bengaluru");

  // 8. Projects summary: leave blank unless manually entered by the user
  const projectsSummary = existing?.projectsSummary?.trim() || "";

  return {
    fullName: fullName || "",
    email,
    hometown: hometown || "",
    preferredCity,
    targetRole: existing?.targetRole?.trim() || "Founding Full-Stack Engineer / Intern",
    college: college || "",
    degree: degree || "B.Tech Computer Science",
    graduationYear: graduationYear || "",
    pastCompanies: Array.from(detectedCompanies),
    skills: Array.from(detectedSkills).slice(0, 14),
    interests: Array.from(detectedInterests).slice(0, 8),
    projectsSummary,
    resumeFileName: existing?.resumeFileName,
    rawResumeText: text.slice(0, 6000),
    outsideWorkAnswer: existing?.outsideWorkAnswer,
    hasBackground: true,
    updatedAt: new Date().toISOString(),
  };
}
