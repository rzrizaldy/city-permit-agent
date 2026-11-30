# Permit Intake Agent: demo dashboard

A clickable demo of the Pittsburgh Ready-Check workspace for permit intake, and of the agent team behind it. Built for the P4 team pitch.

**Live page:** https://rzrizaldy.github.io/city-permit-agent/

## What it shows

The workspace is the team's latest Figma Make app (version 20), rebuilt as a static site. On top of it:

- **Agent run tab** (next to Intake Review): a sequence diagram of the multi-agent run for DEMO-0248. OneStopPGH → Orchestrator → Reader (Claude Sonnet 5.5) → Sorter (Claude Haiku 5.5) → Checker (Claude Sonnet 5.5) → Policy gate (fixed rules) → Drafter (Claude Sonnet 5.5) or the Technician. Every handoff and tool call is an arrow. It follows the case as you work it in Intake Review: confirming the unreadable original, preparing the request and loading the corrected submission each add steps.
- **How the agents work** (sidebar): the system map (orchestrator, agents, gate, tools, harness), who does what, the three gate rules, and the "Higher risk, more human review" tier grid (EZ Permit, Residential, Commercial).
- Everything else (Intake Review, Documents, Submission history, the five-stage permit process, Requirements library) is the Make app as the team built it.

## Presenting

- Go to **Agent run** and press **Present**, or open `?present=1`. Right and left arrow keys (or space) step through the handoffs with captions. **Esc** leaves.
- `?view=agents` opens the How the agents work page.

## Honest limits

- DEMO-0248 and all its documents, requirements (T-01 to T-04) and zoning values are fictional, not City records or City policy.
- No model is called, nothing is sent and nothing is approved. Confidence numbers are made up for the demo.
- The model choices are the team's proposal and should match the cost slide.

## Files

- `web/`: source (Vite + React + Tailwind). `npm install`, then `npm run build` writes `index.html` and `assets/` into the repository root, which GitHub Pages serves.
  - `web/src/components/PermitWorkspace.tsx`, `PermitJourney.tsx`, `web/src/workflow.ts`, `web/src/styles.css`: from Figma Make, with the agent tab and page wired in.
  - `web/src/agents.ts`, `web/src/components/AgentViews.tsx`, `web/src/agents.css`: the agent views.
- `figma-make/`: the original Figma Make source (Next.js + Payload CMS), kept for reference.
- `v2/`: the previous hand-built version (three cases, intake queue). Still works at `/v2/`.
