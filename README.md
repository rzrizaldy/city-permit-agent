# Permit Intake Agent: demo dashboard

A clickable demo of the Pittsburgh Ready-Check workspace for permit intake, and of the agent team behind it. Built for the P4 team pitch.

**Live page:** https://rzrizaldy.github.io/city-permit-agent/

## What it shows

The workspace is the team's latest Figma Make app (version 20), rebuilt as a static site. On top of it:

- **Progress tab** (next to Intake Review): a simple task board for DEMO-0248 in plain words, made for non-technical staff. Each helper (Coordinator, Reader, Sorter, Checker, Safety check, Writer, and You) has its own box coloured by status: blue In progress, gold Waiting for you, green Completed, orange Issue found, grey Not started. Tasks move across To do, In progress, Waiting for you and Completed, with a short activity list on the right. It follows the case as you work it in Intake Review.
- **How it works** (sidebar): 8 numbered steps with arrows, from the application arriving to the applicant being told, plus when staff step in, "AI never approves a permit", and the risk tier grid.
- All wording is plain, everyday website language (no technical terms such as gate, routing or function names).
- Everything else (layout of Intake Review, Documents, Submission history, the five-stage permit process, Requirements library) is the Make app as the team built it.

## Presenting

- Go to **Progress** and press **Present**, or open `?present=1`. Right and left arrow keys (or space) step through the run one task at a time, with captions. **Esc** leaves.
- `?view=agents` opens the How it works page.

## Honest limits

- DEMO-0248 and all its documents, requirements (T-01 to T-04) and zoning values are fictional, not City records or City policy.
- No model is called, nothing is sent and nothing is approved. Confidence numbers are made up for the demo.
- The model choices are the team's proposal and should match the cost slide.

## Files

- `web/`: source (Vite + React + Tailwind). `npm install`, then `npm run build` writes `index.html` and `assets/` into the repository root, which GitHub Pages serves.
  - `web/src/components/PermitWorkspace.tsx`, `PermitJourney.tsx`, `web/src/workflow.ts`, `web/src/styles.css`: from Figma Make, with the agent tab and page wired in.
  - `web/src/agents.ts` (agents, tickets, status logic), `web/src/components/AgentViews.tsx`, `web/src/agents.css`: the agent views.
- `figma-make/`: the original Figma Make source (Next.js + Payload CMS), kept for reference.
- `v2/`: the previous hand-built version (three cases, intake queue). Still works at `/v2/`.
