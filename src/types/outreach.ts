export type StartupCity =
  | "Bengaluru"
  | "Mumbai"
  | "Delhi NCR"
  | "Chennai"
  | "Hyderabad"
  | "Kochi";

export type StartupSector =
  | "AI & Agents"
  | "DevTools & Infra"
  | "Fintech Infra"
  | "SaaS & Enterprise"
  | "Consumer Tech"
  | "DeepTech & EV";

export type StartupStage =
  | "Seed"
  | "Series A"
  | "Series B"
  | "Growth / Series C+"
  | "Bootstrapped / Profitable";

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  highlight?: string;
}

export interface EducationItem {
  institution: string;
  degree: string;
  year?: string;
}

export interface StartupProfile {
  id: string;
  name: string;
  domain: string;
  city: StartupCity;
  sector: StartupSector;
  stage: StartupStage;
  backing: string;
  oneLiner: string;
  whyWorkHere: string;
  techStack: string[];
  teamSizeNote: string;
  sourceLabel: string;
  sourceUrl: string;
}

export interface FounderProfile {
  id: string;
  startupId: string;
  name: string;
  firstName: string;
  lastName: string;
  role: string;
  city: StartupCity;
  linkedinHandle: string;
  emailPatternType: "first" | "first.last" | "f.last";
  education: EducationItem[];
  pastCompanies: string[];
  experience: ExperienceItem[];
  skills: string[];
  interests: string[];
  bioSummary: string;
}

export interface CandidateProfile {
  fullName: string;
  email: string;
  hometown: string;
  preferredCity: string;
  targetRole: string;
  college: string;
  degree: string;
  graduationYear: string;
  pastCompanies: string[];
  skills: string[];
  interests: string[];
  projectsSummary: string;
  resumeFileName?: string;
  rawResumeText?: string;
  outsideWorkAnswer?: string;
  hasBackground?: boolean;
  updatedAt: string;
}

export interface MatchSignal {
  category: "Education" | "Past Work" | "Skills & Stack" | "Location" | "Interests";
  label: string;
  points: number;
  evidenceUser: string;
  evidenceFounder: string;
}

export interface RankedFounderMatch {
  rank: number;
  score: number;
  founder: FounderProfile;
  startup: StartupProfile;
  topConnection: string;
  signals: MatchSignal[];
  inferredEmail: string;
  alternativeEmails: string[];
}

export type OutreachStatus =
  | "Not Contacted"
  | "Drafted"
  | "Test Sent"
  | "Replied"
  | "Coffee Chat Booked"
  | "Archived";

export type EmailTemplateKey =
  | "cold-general"
  | "cold-builder"
  | "followup-day7"
  | "followup-day14"
  | "followup-day21"
  | "custom";

export interface EmailDraft {
  founderId: string;
  templateKey: EmailTemplateKey;
  subject: string;
  body: string;
  groundingHooks: string[];
  updatedAt: string;
}

export interface OutreachRecord {
  founderId: string;
  status: OutreachStatus;
  notes: string;
  lastActionAt: string;
  testSentTo?: string;
  previewUrl?: string;
  followUpDay: 0 | 7 | 14 | 21;
  history: {
    timestamp: string;
    action: string;
    detail?: string;
  }[];
}

export interface EmailVerificationResult {
  domain: string;
  primaryCandidate: string;
  candidates: {
    address: string;
    pattern: string;
    likelihood: "High" | "Medium" | "Low";
  }[];
  mxValid: boolean;
  mxRecords: { exchange: string; priority: number }[];
  mailProvider: string;
  spfPresent: boolean;
  dmarcPresent: boolean;
  checkedAt: string;
  notes: string[];
}

export interface WorkspaceState {
  candidate: CandidateProfile;
  drafts: Record<string, EmailDraft>;
  outreach: Record<string, OutreachRecord>;
  customTemplate: {
    subject: string;
    body: string;
  };
}
