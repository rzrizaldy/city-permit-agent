# Permit Intake Agent: demo dashboard

A clickable demo of how one permit application moves through the Permit Intake Agent, and where people stay in charge. Built for the P4 team pitch.

**Live page:** https://rzrizaldy.github.io/city-permit-agent/

## What it shows

The look follows the Figma Make workspace (navy sidebar, DM Sans and Manrope, quiet cards, cream findings panel).

- **Intake queue (home):** today's applications for staff, with the agent pre-check result, status and the next step. No diagrams on the home page.
- **Case review:** agent recommendation (the policy gate's three rules), what needs attention, the checklist with cited rules and confidence, the drafted email, and "Your next steps" for staff. Who decides for that tier sits in the side rail.
- **Agent run tab:** a sequence diagram of the multi-agent run for that application: OneStopPGH → Orchestrator → Reader (Claude Sonnet 5.5) → Sorter (Claude Haiku 5.5) → Checker (Claude Sonnet 5.5) → Policy gate (fixed rules) → Drafter (Claude Sonnet 5.5) or Intake staff. Every handoff and tool call is an arrow. Replay and Present buttons.
- **How the agents work:** the system view (orchestrator, agents, gate, tools, harness), the agent roster, and the full "Higher risk, more human review" grid.
- **Activity log** and **Documents** tabs, plus a demo **Requirements library**.

Three fictional cases, one per tier: EZ-0131 fence (agents finish alone, a person issues), DEMO-0248 deck (unreadable scan, goes to staff), COM-0377 office fit-out (fire and structure go to an examiner).

## Presenting

- Open a case, go to **Agent run**, press **Present**. Use the right and left arrow keys (or space) to step through the handoffs with captions. **Esc** leaves.
- Staff buttons on the case page ("Mark done", "Ask the agent", "Approve and send") add steps to the run. **Reset demo** on the home page clears them.
- Direct link: `#/case/DEMO-0248/run`, or add `?present=1` before the `#` to open straight into present mode.

## Honest limits

- All cases, checklists, rule numbers and zoning values are fictional demo data, not City records.
- Nothing is sent and nothing is approved. Confidence numbers and timings are made up for the demo.
- The model choices are the team's proposal and should match the cost slide.

## Files

- `index.html`, `styles.css`, `app.js`, `data.js`: the static demo (no build step).
- `figma-make/`: the original Figma Make source (Next.js + Payload CMS), kept for reference.
