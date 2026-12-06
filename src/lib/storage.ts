import fs from "node:fs/promises";
import path from "node:path";
import type { CandidateProfile, WorkspaceState } from "../types/outreach.ts";

export const DEFAULT_CANDIDATE: CandidateProfile = {
  fullName: "",
  email: "",
  hometown: "",
  preferredCity: "Bengaluru",
  targetRole: "Founding Full-Stack Engineer Intern",
  college: "",
  degree: "B.Tech Computer Science",
  graduationYear: "",
  pastCompanies: [],
  skills: [],
  interests: [],
  projectsSummary: "",
  outsideWorkAnswer: "",
  hasBackground: false,
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_CUSTOM_TEMPLATE = {
  subject: "{{startup}} — {{college}}",
  body: `Hi {{firstName}},

{{hook}}

I'm at {{college}} working with {{skills}}. {{proofPoint}}

I'd love to contribute as a {{targetRole}} at {{startup}} in {{city}}. Would you be open to a quick 10–15 minute chat next week?

Best,
{{senderName}}`,
};

export function createDefaultWorkspace(): WorkspaceState {
  return {
    candidate: DEFAULT_CANDIDATE,
    drafts: {},
    outreach: {},
    customTemplate: DEFAULT_CUSTOM_TEMPLATE,
  };
}

const LOCAL_DATA_PATH = path.join(process.cwd(), "data", "workspace.json");
const TMP_DATA_PATH = path.join("/tmp", "cet-workspace.json");

let memoryFallback: WorkspaceState | null = null;

async function tryReadJson(filePath: string): Promise<WorkspaceState | null> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as WorkspaceState;
  } catch {
    return null;
  }
}

export async function readWorkspace(): Promise<WorkspaceState> {
  const local = await tryReadJson(LOCAL_DATA_PATH);
  if (local) return local;

  const tmp = await tryReadJson(TMP_DATA_PATH);
  if (tmp) return tmp;

  if (memoryFallback) return memoryFallback;

  const fresh = createDefaultWorkspace();
  memoryFallback = fresh;
  return fresh;
}

export async function writeWorkspace(state: WorkspaceState): Promise<WorkspaceState> {
  memoryFallback = state;
  const serialized = JSON.stringify(state, null, 2);

  try {
    await fs.mkdir(path.dirname(LOCAL_DATA_PATH), { recursive: true });
    await fs.writeFile(LOCAL_DATA_PATH, serialized, "utf8");
    return state;
  } catch {
    try {
      await fs.writeFile(TMP_DATA_PATH, serialized, "utf8");
    } catch {
      // Keep in-memory fallback on strictly read-only environments
    }
    return state;
  }
}
