// Fictional demo cases. Nothing here is a City record, and no email is ever sent.
// Model choices are the team's proposal (see the pitch deck), not a measured benchmark.

window.MODELS = {
  read: { model: 'Claude Sonnet 5.5', why: 'vision' },
  sort: { model: 'Claude Haiku 5.5', why: 'small, fast' },
  check: { model: 'Claude Sonnet 5.5', why: 'reasoning' },
  gate: { model: 'No model', why: 'fixed rules' },
  draft: { model: 'Claude Sonnet 5.5', why: 'writing' },
}

window.TOOLS = [
  { name: 'ocr_pdf()', step: 'Read', source: 'OneStopPGH files' },
  { name: 'zoning_lookup()', step: 'Sort', source: 'City zoning map' },
  { name: 'get_checklist()', step: 'Check', source: 'Code library' },
  { name: 'search_code()', step: 'Check', source: 'Code library' },
  { name: 'fill_template()', step: 'Draft', source: 'Approved templates' },
  { name: 'route_to_staff()', step: 'Gate', source: 'Staff queue' },
]

// The risk grid from the pitch: who does each job, by tier.
window.GRID_ROWS = [
  { key: 'read', label: 'Read and sort the file' },
  { key: 'check', label: 'Check what is missing' },
  { key: 'email', label: 'Email the applicant' },
  { key: 'risk', label: 'Structure, fire, zoning' },
  { key: 'issue', label: 'Approve or issue' },
]
window.TIERS = {
  ez: {
    name: 'EZ Permit',
    sub: 'Routine, low risk',
    grid: {
      read: ['agent', 'Agent'],
      check: ['agent', 'Agent'],
      email: ['agent', 'Agent sends'],
      risk: ['shared', 'Agent flags to staff'],
      issue: ['person', 'Always a person'],
    },
  },
  res: {
    name: 'Residential',
    sub: 'Homes and additions',
    grid: {
      read: ['agent', 'Agent'],
      check: ['agent', 'Agent'],
      email: ['shared', 'Staff approve first'],
      risk: ['shared', 'Agent flags to examiner'],
      issue: ['person', 'Always a person'],
    },
  },
  com: {
    name: 'Commercial',
    sub: 'Larger buildings',
    grid: {
      read: ['agent', 'Agent'],
      check: ['shared', 'Agent, person confirms'],
      email: ['shared', 'Staff approve first'],
      risk: ['person', 'Examiner only'],
      issue: ['person', 'Always a person'],
    },
  },
}

window.CASES = [
  {
    id: 'EZ-0131',
    tier: 'ez',
    title: 'Fence replacement',
    address: '2716 Brownsville Road',
    applicant: 'Homeowner',
    received: '9:12 AM',
    docs: [
      { file: 'EZ_application.pdf', pages: 2, kind: 'Typed form', ocr: false, conf: 0.99 },
      { file: 'Fence_sketch_scan.pdf', pages: 1, kind: 'Scanned sketch', ocr: true, conf: 0.93 },
      { file: 'Contractor_registration.pdf', pages: 1, kind: 'Typed form', ocr: false, conf: 0.98 },
    ],
    sort: { type: 'EZ Permit, fence', zoning: 'R1D-M (demo value)', conf: 0.98 },
    checklist: 'EZ fence checklist, v2026.10 (demo)',
    items: [
      { text: 'Signed application names the property and the work', status: 'Found', conf: 0.97, cite: 'EZ-F 1', where: 'EZ_application.pdf, page 2' },
      { text: 'Fence height is stated and is 6 feet or less', status: 'Found', conf: 0.95, cite: 'EZ-F 2', where: 'Fence_sketch_scan.pdf' },
      { text: 'Sketch shows the fence line and property lines', status: 'Found', conf: 0.92, cite: 'EZ-F 3', where: 'Fence_sketch_scan.pdf' },
      { text: 'Contractor registration number is included', status: 'Found', conf: 0.96, cite: 'EZ-F 4', where: 'Contractor_registration.pdf' },
    ],
    flags: [],
    template: 'packet_complete',
    email: {
      subject: 'EZ-0131: your fence permit packet is complete',
      body: 'Hello,\n\nThank you for your EZ Permit application for 2716 Brownsville Road. Your packet has every item on the fence checklist (EZ-F 1 to 4).\n\nA member of City staff will review it and issue the permit. You do not need to send anything else.\n\nPermit intake team (demo)',
    },
  },
  {
    id: 'DEMO-0248',
    tier: 'res',
    title: 'Rear deck, 12 by 16 feet',
    address: '1842 Beechview Avenue',
    applicant: 'Homeowner',
    received: '10:04 AM',
    docs: [
      { file: 'Deck_application_v1.pdf', pages: 3, kind: 'Typed form', ocr: false, conf: 0.99 },
      { file: 'Deck_plan_A1-A2.pdf', pages: 2, kind: 'Drawing set', ocr: false, conf: 0.96 },
      { file: 'Site_plan_v1.pdf', pages: 1, kind: 'Site plan', ocr: false, conf: 0.95 },
      { file: 'Ledger_detail_scan.pdf', pages: 1, kind: 'Scanned detail', ocr: true, conf: 0.41 },
    ],
    sort: { type: 'Residential, new deck', zoning: 'R1D-M (demo value)', conf: 0.96 },
    checklist: 'Residential deck checklist, v2026.10 (demo)',
    items: [
      { text: 'Signed application names the property and the work', status: 'Found', conf: 0.96, cite: 'T-01', where: 'Deck_application_v1.pdf, page 3' },
      { text: 'Plan shows the deck location and size', status: 'Found', conf: 0.94, cite: 'T-02', where: 'Deck_plan_A1-A2.pdf, sheet A1' },
      { text: 'Site plan shows the distance to the rear property line', status: 'Missing', conf: 0.91, cite: 'T-03', where: 'Site_plan_v1.pdf' },
      { text: 'Ledger attachment detail is readable', status: 'Not sure', conf: 0.41, cite: 'T-04', where: 'Ledger_detail_scan.pdf' },
    ],
    flags: [{ kind: 'Structure', text: 'Ledger attachment is structural. Agent flags it to the examiner.' }],
    template: 'correction_request',
    email: {
      subject: 'DEMO-0248: one item is missing from your deck application',
      body: 'Hello,\n\nThank you for your deck application for 1842 Beechview Avenue. Before intake can continue, please send:\n\n1. A site plan that shows the distance from the deck to the rear property line (checklist item T-03).\n2. A clearer copy of the ledger attachment detail. The uploaded scan could not be read at review size (T-04).\n\nThis is not a decision on your permit.\n\nPermit intake team (demo)',
    },
  },
  {
    id: 'COM-0377',
    tier: 'com',
    title: 'Office fit-out, second floor',
    address: '3100 Penn Avenue',
    applicant: 'Design professional',
    received: '11:37 AM',
    docs: [
      { file: 'Commercial_application.pdf', pages: 4, kind: 'Typed form', ocr: false, conf: 0.99 },
      { file: 'Code_analysis_G001.pdf', pages: 1, kind: 'Drawing set', ocr: false, conf: 0.95 },
      { file: 'Floor_plans_A101-A104.pdf', pages: 4, kind: 'Drawing set', ocr: false, conf: 0.94 },
      { file: 'Sprinkler_layout_FP1.pdf', pages: 2, kind: 'Drawing set', ocr: false, conf: 0.9 },
    ],
    sort: { type: 'Commercial, interior alteration', zoning: 'LNC (demo value)', conf: 0.93 },
    checklist: 'Commercial alteration checklist, v2026.10 (demo)',
    items: [
      { text: 'Signed application with design professional seal', status: 'Found', conf: 0.95, cite: 'C-01', where: 'Commercial_application.pdf, page 4' },
      { text: 'Code analysis sheet lists use group and occupant load', status: 'Found', conf: 0.88, cite: 'C-02', where: 'Code_analysis_G001.pdf' },
      { text: 'Accessible route is shown on the floor plan', status: 'Missing', conf: 0.86, cite: 'C-05', where: 'Floor_plans_A101-A104.pdf' },
      { text: 'Sprinkler layout is included', status: 'Found', conf: 0.9, cite: 'C-07', where: 'Sprinkler_layout_FP1.pdf' },
    ],
    flags: [
      { kind: 'Fire', text: 'Sprinkler layout changes. Examiner only.' },
      { kind: 'Structure', text: 'New openings in a bearing wall on A102. Examiner only.' },
    ],
    template: 'correction_request',
    email: {
      subject: 'COM-0377: one item is missing from your application',
      body: 'Hello,\n\nThank you for your application for 3100 Penn Avenue, second floor. Before plan review can start, please add the accessible route to the floor plans (checklist item C-05).\n\nThe fire and structural sheets have been sent to an examiner. This is not a decision on your permit.\n\nPermit intake team (demo)',
    },
  },
]
