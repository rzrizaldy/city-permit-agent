# Original Figma Make source

This folder is a copy of the code in the Figma Make file "City Permit Agent", taken from Make version 20 on 2026-11-30.
It is a Next.js + Payload CMS + Tailwind project. It needs a server and a database to run, so it is kept here for reference.

Not included: the Figma-managed `.figma/` folder (site settings), which the Make file view did not expose as text.

The live demo in the root of this repository is built from `../web/`, which reuses these components
(`src/components/PermitWorkspace.tsx`, `PermitJourney.tsx`, `icon-size.ts`, `src/workflow.ts`, `styles.css`)
and adds the agent views on top.

Tests: `node --experimental-transform-types --test tests/*.test.mjs`
