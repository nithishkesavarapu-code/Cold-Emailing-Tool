# CET (Cold Emailing Tool) — Startups in India

A full-stack, zero-API-key cold-emailing tool inspired by [Mapped](https://mpped.com), built for discovering and reaching out to founders and engineering leaders at **high-signal startups in India**.

> **Assignment Safety Guarantee:** This tool never sends cold emails to real founders. Server-side guards block founder domains and route test deliveries exclusively to your own test inbox (or an instant zero-config Ethereal SMTP preview).

---

## Features (Mapped-Style 5-Screen Flow)

1. **Add Your Background (`Background`)**
   - Drag-and-drop **PDF / TXT / Markdown CV upload** (parsed locally via `unpdf` + deterministic entity extraction—zero paid API keys) or paste text / load the sample builder CV.
   - Guided context inputs (college, graduation year, preferred Indian startup hub, target role, proof-of-work project).
   - Live **"What CET read"** extraction panel showing structured facts and matched personal hooks.
2. **Find the Right People (`People`)**
   - Ranked directory of **10 founders across 10 curated Indian startups** (Bengaluru, Mumbai, Delhi NCR, Chennai).
   - Multi-signal scoring (0–99%) across **Alma Mater / Peer Engineering Network**, **Past Companies**, **Tech Stack Overlap**, **Hub Proximity**, and **Shared Interests**.
   - Search and filter by city and sector (`AI & Agents`, `DevTools & Infra`, `Fintech Infra`, `SaaS & Enterprise`).
3. **Profile View (Slide-Over Drawer)**
   - Founder experience timeline, education, startup "Why work here" summary, tech stack, and transparent **"Why they match you"** score breakdown.
4. **Review & Send Emails (`Review & Send`)**
   - Split-pane Mapped-style email composer paired with the founder's profile context.
   - Grounded templates (**Warm Cold Outreach**, **Builder / Proof-of-Work**, **Day 7 / 14 / 21 Follow-ups**, and an editable **Custom Template**).
   - **Assignment Safe Mode** test-send using zero-config Ethereal SMTP (with clickable web inbox preview URL) or optional custom SMTP in `.env.local`.
5. **Track Outreach (`Outreach`)**
   - Pipeline status management (`Drafted`, `Test Sent`, `Replied`, `Coffee Chat Booked`, `Archived`), per-contact notes, and one-click Day 7 / 14 / 21 follow-up drafting.
6. **Sourcing & Cost (`Sourcing & Cost`)**
   - Transparent view of the 10 self-sourced startups in India, email verification waterfall, and cost breakdown per 1,000 founders.

---

## Tech Stack (Zero API Keys Required)

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend API Routes:** Next.js Route Handlers (`/api/workspace`, `/api/parse-cv`, `/api/draft`, `/api/verify-email`, `/api/send-test`, `/api/outreach`)
- **PDF & Email Libraries:** `unpdf` (pure JS PDF text extraction), `node:dns/promises` (real DNS MX/TXT lookup), `nodemailer` (Ethereal test inbox & optional SMTP)
- **Persistence:** Local JSON store (`data/workspace.json`, auto-falls back to `/tmp` on read-only serverless hosts)

---

## Local Setup

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No `.env` file or API keys are required to run the full end-to-end flow.

### Optional Custom SMTP (for sending test emails to your real Gmail/inbox)
Copy `.env.example` to `.env.local` and add your own SMTP credentials (never commit `.env.local` or any API keys):

```bash
cp .env.example .env.local
```

### Run Tests & Production Build

```bash
npm test
npm run lint
npm run build
```

---

## Additional Documentation

- [METHODOLOGY.md](./METHODOLOGY.md) — Full write-up covering Approach, Data Sourcing, Email-Finding Method & Cost per 1,000 Founders, Matching/Personalisation, AI Tools Used, Architecture, Costs, Trade-offs, and Future Vision.
- [SUBMISSION_ANSWERS.md](./SUBMISSION_ANSWERS.md) — Structured answers mapped to the submission form.
