import assert from "node:assert/strict";
import test from "node:test";
import { INDIAN_FOUNDERS, INDIAN_STARTUPS } from "../src/data/indianStartups.ts";
import { extractProfileFromText } from "../src/lib/cv-parser.ts";
import { generatePersonalizedDraft } from "../src/lib/email-generator.ts";
import { buildCandidateAddresses } from "../src/lib/email-verifier.ts";
import { rankFoundersForCandidate } from "../src/lib/matcher.ts";

test("extractProfileFromText parses Indian institute, skills, companies, and interests", () => {
  const sample = `Rohan Verma
Bengaluru, India | rohan.verma@iiitranchi.ac.in
Education: IIIT Ranchi - B.Tech in Computer Science (2023 - 2027)
Experience:
Software Engineering Intern at BrowserStack
Built AI Agents with TypeScript, Next.js, Python, and PostgreSQL.
Interests: Open Source, Hackathons, Developer Tools`;

  const parsed = extractProfileFromText(sample);
  assert.equal(parsed.fullName, "Rohan Verma");
  assert.equal(parsed.email, "rohan.verma@iiitranchi.ac.in");
  assert.match(parsed.college, /IIIT Ranchi/i);
  assert.equal(parsed.graduationYear, "2027");
  assert.ok(parsed.skills.includes("TypeScript"));
  assert.ok(parsed.skills.includes("Next.js"));
  assert.ok(parsed.skills.includes("Python"));
  assert.ok(parsed.pastCompanies.includes("BrowserStack"));
  assert.ok(parsed.interests.includes("Open Source"));
  assert.equal(parsed.projectsSummary, "");
});

test("extractProfileFromText and matcher recognize full IIIT/IIT names and skill aliases", () => {
  const parsed = extractProfileFromText(`Kesavarapu Nithish Reddy
Indian Institute of Information Technology Ranchi (2027)
Skills: Java, Python, TypeScript, ReactJS, NodeJS, REST API, Tailwind`);

  assert.ok(parsed.skills.includes("React"));
  assert.ok(parsed.skills.includes("Node.js"));
  assert.ok(parsed.skills.includes("REST APIs"));
  assert.ok(parsed.skills.includes("Tailwind CSS"));

  const ranked = rankFoundersForCandidate(parsed, INDIAN_STARTUPS, INDIAN_FOUNDERS);
  const cashfree = ranked.find((m) => m.startup.id === "cashfree");
  assert.ok(cashfree);
  assert.ok(
    cashfree.signals.some((s) => s.category === "Education" && s.points >= 18),
    "Expected IIIT Engineering Alumni match for full IIIT name"
  );
  assert.ok(ranked[0].score >= 48, `Expected strong top score, got ${ranked[0].score}`);
});

test("rankFoundersForCandidate prioritizes alma mater, past company, and stack overlaps", () => {
  const candidate = extractProfileFromText(`Ananya Iyer
Bengaluru | ananya@example.com
Education: IIT Bombay B.Tech Computer Science 2026
Skills: Python, TypeScript, FastAPI, React, OAuth, MCP, AI Agents
Interests: Open Source, AI Agents, Developer Tools`);

  const ranked = rankFoundersForCandidate(candidate, INDIAN_STARTUPS, INDIAN_FOUNDERS);
  assert.equal(ranked.length, INDIAN_FOUNDERS.length);
  assert.equal(ranked[0].rank, 1);
  assert.ok(ranked[0].score >= ranked[1].score);
  // Composio founders are IIT Bombay CS + Bengaluru + Python/TypeScript/MCP/AI Agents
  const top5Startups = ranked.slice(0, 5).map((m) => m.startup.name);
  assert.ok(top5Startups.includes("Composio"), `Expected Composio in top 5, got ${top5Startups.join(", ")}`);
});

test("generatePersonalizedDraft grounds draft in shared signals without unreplaced tokens", () => {
  const candidate = extractProfileFromText(`Aarav Sharma
Bengaluru | aarav@example.com
Education: BITS Pilani B.E. Computer Science 2026
Skills: TypeScript, React, Node.js, Open Source
Interests: Open Source, Developer Tools`);

  const ranked = rankFoundersForCandidate(candidate, INDIAN_STARTUPS, INDIAN_FOUNDERS);
  const top = ranked[0];

  const cold = generatePersonalizedDraft(candidate, top, "cold-general");
  assert.ok(cold.subject.length > 10);
  assert.ok(cold.body.includes(top.founder.firstName));
  assert.ok(cold.body.includes(top.startup.name));
  assert.ok(!cold.body.includes("{{"));

  const day7 = generatePersonalizedDraft(candidate, top, "followup-day7");
  assert.match(day7.subject, /^Re:/);
  assert.ok(day7.body.includes(top.founder.firstName));

  const custom = generatePersonalizedDraft(candidate, top, "custom", {
    subject: "Hi {{startup}}",
    body: "Hello {{firstName}} from {{senderName}}",
  });
  assert.equal(custom.subject, `Hi ${top.startup.name}`);
  assert.equal(custom.body, `Hello ${top.founder.firstName} from Aarav Sharma`);
});

test("buildCandidateAddresses generates ordered domain patterns", () => {
  const candidates = buildCandidateAddresses(
    { firstName: "Soham", lastName: "Ganatra", emailPatternType: "first" },
    "composio.dev"
  );
  assert.equal(candidates[0].address, "soham@composio.dev");
  assert.equal(candidates[0].likelihood, "High");
  assert.ok(candidates.some((c) => c.address === "soham.ganatra@composio.dev"));
});
