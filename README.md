# Permit Intake Agent: demo dashboard

A clickable demo of how one permit application moves through the Permit Intake Agent, and where people stay in charge. Built for the P4 team pitch.

**Live page:** https://rzrizaldy.github.io/city-permit-agent/

## What it shows

- **The flow:** New application → Read → Sort → Check → a fixed-rule gate ("Sure and low risk?") → Draft and email the applicant, or `route_to_staff()` → Staff review. Everything from Read to Draft runs inside the harness.
- **The models and tools at each step:** Claude Sonnet 5.5 reads, checks and drafts; Claude Haiku 5.5 sorts; the gate uses no model. Tools: `ocr_pdf()`, `zoning_lookup()`, `get_checklist()`, `search_code()`, `fill_template()`, `route_to_staff()`. There is no approve tool.
- **Higher risk, more human review:** three fictional applications, one per tier (EZ Permit, Residential, Commercial). The risk grid on the right shows who does each job for each tier, and highlights the row for the current step.
- **A run log** of every model call, tool call and rule check (timings are simulated).

## Presenting

- **Run agent** plays the selected application until a person needs to act.
- **Right arrow** or **Next step** moves one step. **Left arrow** goes back.
- **1, 2, 3** switch between the EZ, Residential and Commercial cases. **R** resets.
- **P** or **Present** opens a full-screen view with a caption bar for talking over each step. **Esc** leaves it.
- Link straight to a case: `#case=ez`, `#case=res`, `#case=com`, and add `&present=1` to open in present mode.

## Honest limits

- All cases, checklists, rule numbers and zoning values are fictional demo data, not City records.
- Nothing is sent and nothing is approved. Confidence numbers and timings are made up for the demo.
- The model choices are the team's proposal and should match the cost slide.

## Files

- `index.html`, `styles.css`, `app.js`, `data.js`: the static demo (no build step).
- `figma-make/`: the original Figma Make source (Next.js + Payload CMS), kept for reference.
