// Fictional demo data. Nothing here is a City record, and nothing is ever sent.
// Model choices are the team's proposal, not a measured benchmark.

window.AGENTS = {
  portal: { name: 'OneStopPGH', sub: 'Permit portal', kind: 'system' },
  orch: { name: 'Orchestrator', sub: 'Harness code, no model', short: 'Code, no model', kind: 'harness', job: 'Hands the file from agent to agent, enforces the tool list, checks every answer against its format, and logs every call.' },
  reader: { name: 'Reader agent', sub: 'Claude Sonnet 5.5', kind: 'agent', job: 'Reads every PDF and drawing. Sends scanned pages through OCR first.', tools: ['ocr_pdf()'] },
  sorter: { name: 'Sorter agent', sub: 'Claude Haiku 5.5', kind: 'agent', job: 'Sorts the permit type and risk tier. Looks up the zoning district.', tools: ['zoning_lookup()'] },
  checker: { name: 'Checker agent', sub: 'Claude Sonnet 5.5', kind: 'agent', job: 'Checks each item against the versioned checklist. Can only cite rules it pulled from the code library.', tools: ['get_checklist()', 'search_code()'] },
  gate: { name: 'Policy gate', sub: 'Fixed rules, no model', short: 'Rules, no model', kind: 'harness', job: 'Decides if the agents may continue alone: every item sure, no structure, fire or zoning item, and the tier lets the agent email.' },
  drafter: { name: 'Drafter agent', sub: 'Claude Sonnet 5.5', kind: 'agent', job: 'Fills an approved email template. Cannot write outside the template.', tools: ['fill_template()'] },
  staff: { name: 'Intake staff', sub: 'A person', kind: 'person', job: 'Reviews anything the gate stops, approves emails for Residential and Commercial, and is the only one who can approve or issue.' },
}

window.GRID_ROWS = [
  { key: 'read', label: 'Read and sort the file' },
  { key: 'check', label: 'Check what is missing' },
  { key: 'email', label: 'Email the applicant' },
  { key: 'risk', label: 'Structure, fire, zoning' },
  { key: 'issue', label: 'Approve or issue' },
]
window.TIERS = {
  ez: {
    name: 'EZ Permit', sub: 'Routine, low risk',
    grid: { read: ['agent', 'Agent'], check: ['agent', 'Agent'], email: ['agent', 'Agent sends'], risk: ['shared', 'Agent flags to staff'], issue: ['person', 'Always a person'] },
  },
  res: {
    name: 'Residential', sub: 'Homes and additions',
    grid: { read: ['agent', 'Agent'], check: ['agent', 'Agent'], email: ['shared', 'Staff approve first'], risk: ['shared', 'Agent flags to examiner'], issue: ['person', 'Always a person'] },
  },
  com: {
    name: 'Commercial', sub: 'Larger buildings',
    grid: { read: ['agent', 'Agent'], check: ['shared', 'Agent, person confirms'], email: ['shared', 'Staff approve first'], risk: ['person', 'Examiner only'], issue: ['person', 'Always a person'] },
  },
}

window.CASES = [
  {
    id: 'EZ-0131', tier: 'ez', type: 'Fence replacement', use: 'One-family dwelling', permit: 'EZ Permit',
    address: '2716 Brownsville Road', applicant: 'Homeowner', received: '9:12 AM', agentSecs: 38,
    docs: [
      { file: 'EZ_application.pdf', pages: 2, kind: 'Application form', ocr: false, conf: 0.99 },
      { file: 'Fence_sketch_scan.pdf', pages: 1, kind: 'Scanned sketch', ocr: true, conf: 0.93 },
      { file: 'Contractor_registration.pdf', pages: 1, kind: 'Registration', ocr: false, conf: 0.98 },
    ],
    sort: { type: 'EZ Permit, fence', zoning: 'R1D-M (demo value)', conf: 0.98 },
    checklist: 'EZ fence checklist v2026.10',
    items: [
      { text: 'Signed application names the property and the work', status: 'Found', conf: 0.97, cite: 'EZ-F 1', where: 'EZ_application.pdf, p. 2' },
      { text: 'Fence height is stated and is 6 feet or less', status: 'Found', conf: 0.95, cite: 'EZ-F 2', where: 'Fence_sketch_scan.pdf, p. 1' },
      { text: 'Sketch shows the fence line and property lines', status: 'Found', conf: 0.92, cite: 'EZ-F 3', where: 'Fence_sketch_scan.pdf, p. 1' },
      { text: 'Contractor registration number is included', status: 'Found', conf: 0.96, cite: 'EZ-F 4', where: 'Contractor_registration.pdf, p. 1' },
    ],
    flags: [],
    template: 'packet_complete',
    email: {
      subject: 'EZ-0131: your fence permit packet is complete',
      body: 'Hello,\n\nThank you for your EZ Permit application for 2716 Brownsville Road. Your packet has every item on the fence checklist (EZ-F 1 to 4).\n\nA member of City staff will review it and issue the permit. You do not need to send anything else.\n\nPermit intake team (demo)',
    },
    tasks: [{ key: 'issue', label: 'Issue the permit', done: 'Permit issued by staff' }],
  },
  {
    id: 'DEMO-0248', tier: 'res', type: 'Rear deck, 12 by 16 feet', use: 'One-family dwelling', permit: 'Residential building permit',
    address: '1842 Beechview Avenue', applicant: 'Homeowner', received: '10:04 AM', agentSecs: 46,
    docs: [
      { file: 'Deck_application_v1.pdf', pages: 3, kind: 'Application form', ocr: false, conf: 0.99 },
      { file: 'Deck_plan_A1-A2.pdf', pages: 2, kind: 'Plan and elevation', ocr: false, conf: 0.96 },
      { file: 'Site_plan_v1.pdf', pages: 1, kind: 'Site plan', ocr: false, conf: 0.95 },
      { file: 'Ledger_detail_scan.pdf', pages: 1, kind: 'Attachment detail', ocr: true, conf: 0.41 },
    ],
    sort: { type: 'Residential, new deck', zoning: 'R1D-M (demo value)', conf: 0.96 },
    checklist: 'Residential deck checklist v2026.10',
    items: [
      { text: 'Signed application names the property and the work', status: 'Found', conf: 0.96, cite: 'T-01', where: 'Deck_application_v1.pdf, p. 3' },
      { text: 'Plan shows the deck location and size', status: 'Found', conf: 0.94, cite: 'T-02', where: 'Deck_plan_A1-A2.pdf, sheet A1' },
      { text: 'Site plan shows the distance to the rear property line', status: 'Missing', conf: 0.91, cite: 'T-03', title: 'Missing rear property-line distance', where: 'Site_plan_v1.pdf, p. 1', finding: 'The site plan does not show the distance from the deck to the rear property line.' },
      { text: 'Ledger attachment detail is readable', status: 'Unreadable', conf: 0.41, cite: 'T-04', title: 'Unreadable ledger attachment', where: 'Ledger_detail_scan.pdf, sheet D1', finding: 'The sheet is present, but its labels and dimensions cannot be read. The agent does not guess what it says.' },
    ],
    flags: [{ kind: 'Structure', title: 'Structural detail for the examiner', text: 'The ledger attachment is structural. The agent flags it to the examiner and does not review it.' }],
    template: 'correction_request',
    email: {
      subject: 'DEMO-0248: items needed for your deck application',
      body: 'Hello,\n\nThank you for your deck application for 1842 Beechview Avenue. Before intake can continue, please send:\n\n1. A site plan that shows the distance from the deck to the rear property line (checklist item T-03).\n2. A clearer copy of the ledger attachment detail. The uploaded scan could not be read at review size (T-04).\n\nThis is not a decision on your permit.\n\nPermit intake team (demo)',
    },
    tasks: [
      { key: 'review', label: 'Open the ledger scan and confirm it is unreadable', done: 'Ledger scan reviewed: ask for a new copy' },
      { key: 'draft', label: 'Ask the Drafter agent for a correction request', done: 'Correction request drafted', agent: true },
      { key: 'send', label: 'Approve and send the email', done: 'Email approved and sent by staff' },
    ],
  },
  {
    id: 'COM-0377', tier: 'com', type: 'Office fit-out, second floor', use: 'Business occupancy', permit: 'Commercial building permit',
    address: '3100 Penn Avenue', applicant: 'Design professional', received: '11:37 AM', agentSecs: 71,
    docs: [
      { file: 'Commercial_application.pdf', pages: 4, kind: 'Application form', ocr: false, conf: 0.99 },
      { file: 'Code_analysis_G001.pdf', pages: 1, kind: 'Code analysis', ocr: false, conf: 0.95 },
      { file: 'Floor_plans_A101-A104.pdf', pages: 4, kind: 'Floor plans', ocr: false, conf: 0.94 },
      { file: 'Sprinkler_layout_FP1.pdf', pages: 2, kind: 'Fire protection', ocr: false, conf: 0.9 },
    ],
    sort: { type: 'Commercial, interior alteration', zoning: 'LNC (demo value)', conf: 0.93 },
    checklist: 'Commercial alteration checklist v2026.10',
    items: [
      { text: 'Signed application with design professional seal', status: 'Found', conf: 0.95, cite: 'C-01', where: 'Commercial_application.pdf, p. 4' },
      { text: 'Code analysis lists use group and occupant load', status: 'Found', conf: 0.88, cite: 'C-02', where: 'Code_analysis_G001.pdf, p. 1' },
      { text: 'Accessible route is shown on the floor plan', status: 'Missing', conf: 0.86, cite: 'C-05', title: 'Accessible route not shown', where: 'Floor_plans_A101-A104.pdf', finding: 'No accessible route is marked on sheets A101 to A104.' },
      { text: 'Sprinkler layout is included', status: 'Found', conf: 0.9, cite: 'C-07', where: 'Sprinkler_layout_FP1.pdf' },
    ],
    flags: [
      { kind: 'Fire', title: 'Sprinkler changes: examiner only', text: 'The sprinkler layout changes. Fire review is examiner only.' },
      { kind: 'Structure', title: 'Bearing wall openings: examiner only', text: 'New openings in a bearing wall on sheet A102. Structural review is examiner only.' },
    ],
    template: 'correction_request',
    email: {
      subject: 'COM-0377: one item needed before plan review',
      body: 'Hello,\n\nThank you for your application for 3100 Penn Avenue, second floor. Before plan review can start, please add the accessible route to the floor plans (checklist item C-05).\n\nThe fire and structural sheets have been sent to an examiner. This is not a decision on your permit.\n\nPermit intake team (demo)',
    },
    tasks: [
      { key: 'confirm', label: 'Confirm the checklist results', done: 'Checklist confirmed by staff' },
      { key: 'examiner', label: 'Send fire and structure sheets to an examiner', done: 'Assigned to an examiner' },
      { key: 'draft', label: 'Ask the Drafter agent for a correction request', done: 'Correction request drafted', agent: true },
      { key: 'send', label: 'Approve and send the email', done: 'Email approved and sent by staff' },
    ],
  },
]
