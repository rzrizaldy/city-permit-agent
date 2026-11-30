// Multi-agent view for the Ready-Check demo: who does what, and the message sequence
// for the fictional DEMO-0248 case. Model choices are the team's proposal, not a benchmark.

export type Kind = 'system' | 'harness' | 'agent' | 'person'
export type Agent = { name: string; sub: string; short?: string; kind: Kind; job?: string; tools?: string[] }

export const AGENTS: Record<string, Agent> = {
  portal: { name: 'OneStopPGH', sub: 'Permit portal', kind: 'system' },
  orch: {
    name: 'Orchestrator',
    sub: 'Harness code, no model',
    short: 'Code, no model',
    kind: 'harness',
    job: 'Hands the file from agent to agent, enforces each tool list, checks every answer against its format, and logs every call.',
    tools: ['route_to_staff()', 'send_email()'],
  },
  reader: {
    name: 'Reader agent',
    sub: 'Claude Sonnet 5.5',
    kind: 'agent',
    job: 'Reads every PDF and drawing. Sends scanned pages through OCR first and never guesses at an unreadable sheet.',
    tools: ['ocr_pdf()'],
  },
  sorter: {
    name: 'Sorter agent',
    sub: 'Claude Haiku 5.5',
    kind: 'agent',
    job: 'Sorts the permit type and risk tier. Looks up the zoning district.',
    tools: ['zoning_lookup()'],
  },
  checker: {
    name: 'Checker agent',
    sub: 'Claude Sonnet 5.5',
    kind: 'agent',
    job: 'Checks each item against the versioned checklist and cites the requirement and page it used.',
    tools: ['get_checklist()', 'cite_evidence()'],
  },
  gate: {
    name: 'Policy gate',
    sub: 'Fixed rules, no model',
    short: 'Rules, no model',
    kind: 'harness',
    job: 'Decides whether the agents may continue alone. Three fixed rules, no model.',
  },
  drafter: {
    name: 'Drafter agent',
    sub: 'Claude Sonnet 5.5',
    kind: 'agent',
    job: 'Fills an approved request template with the cited findings. Cannot write outside the template.',
    tools: ['fill_template()'],
  },
  staff: {
    name: 'Technician',
    sub: 'A person',
    kind: 'person',
    job: 'Reviews anything the gate stops, approves every applicant message for Residential and Commercial, and is the only one who can approve or issue.',
  },
}

export const GATE_RULES = [
  'Every page was read clearly (confidence 0.85 or higher)',
  'No structure, fire or zoning item in the file',
  'The permit tier lets the agent email the applicant',
]

export const GRID_ROWS = [
  { key: 'read', label: 'Read and sort the file' },
  { key: 'check', label: 'Check what is missing' },
  { key: 'email', label: 'Email the applicant' },
  { key: 'risk', label: 'Structure, fire, zoning' },
  { key: 'issue', label: 'Approve or issue' },
] as const

type Cell = [Kind | 'shared', string]
export const TIERS: Record<string, { name: string; sub: string; grid: Record<string, Cell> }> = {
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
    sub: 'Homes, decks, additions',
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

export type Msg = {
  from: string
  to: string
  label: string
  note?: string
  ret?: boolean
  bad?: boolean
  human?: boolean
  pending?: boolean
}
export type Step = { title: string; narr: string; msgs: Msg[] }
export type CaseState = { corrected: boolean; unreadableReviewed: boolean; requestDrafted: boolean }

/** The DEMO-0248 run, built from the same state the Intake Review tab uses. */
export function buildRun({ corrected, unreadableReviewed, requestDrafted }: CaseState): Step[] {
  const S: Step[] = []
  const step = (title: string, narr: string, msgs: Msg[]) => S.push({ title, narr, msgs })
  const reviewed = corrected || unreadableReviewed
  const drafted = corrected || requestDrafted

  step('Received', 'DEMO-0248 arrives from OneStopPGH with 4 files. The orchestrator opens a run and starts the log.', [
    { from: 'portal', to: 'orch', label: 'new_application("DEMO-0248")', note: '4 files, 7 pages' },
  ])
  step('Read', 'The Reader agent (Claude Sonnet 5.5) reads every file. The ledger scan goes through OCR and comes back unreadable, so the agent says so instead of guessing.', [
    { from: 'orch', to: 'reader', label: 'read(4 files)' },
    { from: 'reader', to: 'reader', label: 'ocr_pdf("Ledger_detail_scan.pdf")', note: 'confidence 0.41: labels not legible', bad: true },
    { from: 'reader', to: 'orch', ret: true, label: '7 pages read, 1 sheet unreadable', bad: true },
  ])
  step('Sort', 'The Sorter agent (Claude Haiku 5.5, smaller and cheaper) sets the permit type and risk tier, and looks up zoning.', [
    { from: 'orch', to: 'sorter', label: 'classify()' },
    { from: 'sorter', to: 'sorter', label: 'zoning_lookup("1842 Beechview Ave")', note: 'R1D-M (demo value)' },
    { from: 'sorter', to: 'orch', ret: true, label: 'Residential: new deck' },
  ])
  step('Check', 'The Checker agent (Claude Sonnet 5.5) checks T-01 to T-04 and cites the page for each finding.', [
    { from: 'orch', to: 'checker', label: 'check(T-01 to T-04)' },
    { from: 'checker', to: 'checker', label: 'get_checklist("deck, demo")', note: '4 requirements' },
    { from: 'checker', to: 'checker', label: 'cite_evidence("T-03")', note: 'Site_plan_v1.pdf p. 1: rear distance not shown' },
    { from: 'checker', to: 'orch', ret: true, label: '2 found, 1 missing, 1 needs staff; flag: structure', bad: true },
  ])
  step('Gate', 'A fixed rule, not a model, decides. All 3 rules fail: one sheet is unreadable, the ledger is structural, and Residential needs staff to approve any email.', [
    { from: 'orch', to: 'gate', label: 'evaluate(results)' },
    { from: 'gate', to: 'orch', ret: true, label: 'No: 3 of 3 rules fail', bad: true },
  ])
  step('Route', 'The orchestrator calls route_to_staff() with the reasons attached. A technician takes over, and the agents wait.', [
    { from: 'orch', to: 'staff', label: 'route_to_staff(reasons)', note: 'T-04 unreadable; structural detail; Residential' },
  ])
  if (reviewed)
    step('Staff review', 'The technician opens the unreadable original and decides a readable replacement is needed. That judgment stays with a person.', [
      { from: 'staff', to: 'staff', label: 'review("Ledger_detail_scan.pdf")', note: 'replacement required', human: true },
    ])
  if (drafted)
    step('Draft', 'The technician asks for an applicant request. The Drafter agent fills the approved template with T-03 and T-04, and the draft goes back to the technician. Nothing is sent.', [
      { from: 'staff', to: 'orch', label: 'request_draft()', human: true },
      { from: 'orch', to: 'drafter', label: 'fill_template("correction_request")' },
      { from: 'drafter', to: 'orch', ret: true, label: 'draft cites T-03, T-04' },
      { from: 'orch', to: 'staff', label: 'draft_for_review()', note: 'draft only, not sent' },
    ])
  if (corrected) {
    step('Send', 'The technician approves the request. Only then does the email go out.', [
      { from: 'staff', to: 'orch', label: 'approve(draft)', human: true },
      { from: 'orch', to: 'portal', label: 'send_email(draft)', note: 'demo: nothing is sent' },
    ])
    step('Resubmission', 'The applicant uploads a corrected site plan and a readable ledger detail. The Reader and Checker agents run again on the new files only.', [
      { from: 'portal', to: 'orch', label: 'resubmission("DEMO-0248")', note: 'Site_plan_v2.pdf, Ledger_detail_v2.pdf' },
      { from: 'orch', to: 'reader', label: 'read(2 new files)' },
      { from: 'reader', to: 'orch', ret: true, label: '2 pages read, all clear' },
      { from: 'orch', to: 'checker', label: 'check(T-03, T-04)' },
      { from: 'checker', to: 'orch', ret: true, label: '4 of 4 found; flag: structure' },
    ])
    step('Hand off', 'The gate still stops the file because the ledger is structural. The orchestrator sends a recommendation, not a decision, to the technician.', [
      { from: 'orch', to: 'gate', label: 'evaluate(results)' },
      { from: 'gate', to: 'orch', ret: true, label: 'No: structural detail, Residential', bad: true },
      { from: 'orch', to: 'staff', label: 'recommend("Ready for intake")', note: 'next: Residential plans examiner (demo)' },
    ])
  }
  const next = corrected
    ? 'Confirm intake and hand off to the plans examiner'
    : drafted
      ? 'Review and approve the draft request'
      : reviewed
        ? 'Prepare the applicant request'
        : 'Review the unreadable original'
  S.push({
    title: 'Waiting',
    narr: `Next, the technician: ${next.toLowerCase()}. Approving or issuing is always a person.`,
    msgs: [{ from: 'staff', to: 'staff', label: next, pending: true }],
  })
  return S
}

const esc = (s: string) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)

const LANES = ['portal', 'orch', 'reader', 'sorter', 'checker', 'gate', 'drafter', 'staff']

/** Sequence diagram as SVG markup: a sticky lane header plus the message body. */
export function seqSVG(steps: Step[], upto: number) {
  const LX = (i: number) => 150 + i * 112
  const x: Record<string, number> = Object.fromEntries(LANES.map((l, i) => [l, LX(i)]))
  const W = LX(LANES.length - 1) + 70
  let y = 22
  const parts: { si: number; y0: number; title: string }[] = []
  const rows: { m: Msg; y: number; si: number }[] = []
  steps.forEach((s, si) => {
    const y0 = y
    s.msgs.forEach((m) => {
      const self = m.from === m.to
      rows.push({ m, y: y + (self ? 12 : 24), si })
      y += self ? 46 : 40
    })
    parts.push({ si, y0, title: s.title })
    y += 10
  })
  const H = y + 30
  let head = `<svg class="seq" viewBox="0 0 ${W} 70" width="${W}" height="70" aria-hidden="true"><rect class="sq-harness top" x="${x.orch - 56}" y="6" width="${x.drafter - x.orch + 112}" height="80" rx="12"/>`
  LANES.forEach((l) => {
    const A = AGENTS[l]
    head += `<line class="sq-life k-${A.kind}" x1="${x[l]}" x2="${x[l]}" y1="62" y2="70"/><g class="sq-head k-${A.kind}"><rect x="${x[l] - 52}" y="12" width="104" height="50" rx="8"/><text x="${x[l]}" y="33" text-anchor="middle" class="sq-hn">${esc(A.name)}</text><text x="${x[l]}" y="51" text-anchor="middle" class="sq-hs">${esc(A.short || A.sub)}</text></g>`
  })
  head += '</svg>'
  let svg = `<svg class="seq" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Sequence of messages between the orchestrator, the agents, the policy gate and the technician for DEMO-0248">`
  svg += `<defs>${['n', 'p', 'r', 'b'].map((k) => `<marker id="sq-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="mk-${k}"/></marker>`).join('')}</defs>`
  svg += `<rect class="sq-harness" x="${x.orch - 56}" y="-20" width="${x.drafter - x.orch + 112}" height="${H + 8}" rx="12"/>`
  svg += `<text class="sq-harness-l" x="${x.orch - 48}" y="${H - 16}">HARNESS · only these tools · every call logged</text>`
  parts.forEach((p) => {
    svg += `<g class="sq-step${p.si < upto ? '' : ' sq-hidden'}" data-step="${p.si}"><line x1="8" x2="${W - 8}" y1="${p.y0 - 4}" y2="${p.y0 - 4}" class="sq-sep"/><text x="12" y="${p.y0 + 18}" class="sq-stepn">${p.si + 1}</text><text x="32" y="${p.y0 + 18}" class="sq-stept">${esc(p.title)}</text></g>`
  })
  LANES.forEach((l) => {
    svg += `<line class="sq-life k-${AGENTS[l].kind}" x1="${x[l]}" x2="${x[l]}" y1="0" y2="${H - 30}"/>`
  })
  rows.forEach(({ m, y: my, si }) => {
    const cls = m.pending ? 'pend' : m.human ? 'human' : m.ret ? 'ret' : 'call'
    const mk = m.pending || m.human ? 'p' : m.bad ? 'b' : m.ret ? 'r' : 'n'
    let g = `<g class="sq-msg ${cls}${m.bad ? ' bad' : ''}${si < upto ? '' : ' sq-hidden'}" data-step="${si}">`
    if (m.from === m.to) {
      const X = x[m.from]
      const left = m.from === 'staff'
      const d = left ? -1 : 1
      g += `<path d="M${X} ${my} h${30 * d} v18 h${-26 * d}" marker-end="url(#sq-${mk})"/>`
      const tx = X + 38 * d
      const anchor = left ? ' text-anchor="end"' : ''
      g += `<text x="${tx}" y="${my + 8}"${anchor} class="sq-l">${esc(m.label)}</text>`
      if (m.note) g += `<text x="${tx}" y="${my + 24}"${anchor} class="sq-n">${esc(m.note)}</text>`
      if (m.pending) g += `<rect x="${X - 7}" y="${my - 2}" width="14" height="24" rx="3" class="sq-pend-box"/>`
    } else {
      const x1 = x[m.from]
      const x2 = x[m.to]
      const dir = x2 > x1 ? 1 : -1
      g += `<path d="M${x1 + dir * 6} ${my} H${x2 - dir * 8}" marker-end="url(#sq-${mk})"/>`
      const mid = (x1 + x2) / 2
      g += `<text x="${mid}" y="${my - 8}" text-anchor="middle" class="sq-l">${esc(m.label)}</text>`
      if (m.note) g += `<text x="${mid}" y="${my + 15}" text-anchor="middle" class="sq-n">${esc(m.note)}</text>`
    }
    svg += g + '</g>'
  })
  svg += '</svg>'
  return { W, html: `<div class="seq-head">${head}</div>${svg}` }
}

/** System map for the "How the agents work" page. */
export function systemSVG() {
  const W = 1080
  const H = 430
  const box = (x: number, y: number, w: number, h: number, A: Agent, cls: string, extra = '') =>
    `<g class="sys-node ${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/><text x="${x + w / 2}" y="${y + 26}" text-anchor="middle" class="sys-n">${esc(A.name)}</text><text x="${x + w / 2}" y="${y + 45}" text-anchor="middle" class="sys-s">${esc(A.sub)}</text>${extra}</g>`
  const tools = (x: number, y: number, w: number, list: string[]) =>
    list.map((t, i) => `<text x="${x + w / 2}" y="${y + 74 + i * 17}" text-anchor="middle" class="sys-t">${t}</text>`).join('')
  let s = `<svg class="sys" viewBox="0 0 ${W} ${H}" role="img" aria-label="The orchestrator inside the harness hands work to four agents and a policy gate. OneStopPGH sends applications in. The technician receives anything the gate stops and approves every applicant message.">`
  s += `<defs><marker id="sy" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#1b344e"/></marker><marker id="syg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#b98a1c"/></marker></defs>`
  s += `<rect class="sq-harness" x="170" y="14" width="740" height="400" rx="14"/><text class="sys-hl" x="190" y="40">HARNESS</text><text class="sys-hr" x="890" y="40" text-anchor="end">only these tools · no approve tool · every answer fits a format · every call logged</text>`
  s += box(440, 64, 200, 62, AGENTS.orch, 'harness')
  const xs = [190, 336, 482, 628, 774]
  ;['reader', 'sorter', 'checker', 'gate', 'drafter'].forEach((k, i) => {
    const A = AGENTS[k]
    s += `<path d="M540 126 V176 H${xs[i] + 63} V226" class="sys-e" marker-end="url(#sy)" marker-start="url(#sy)"/>`
    s += box(
      xs[i],
      228,
      126,
      126,
      A,
      A.kind === 'agent' ? 'agent' : 'harness',
      A.tools ? tools(xs[i], 228, 126, A.tools) : `<text x="${xs[i] + 63}" y="302" text-anchor="middle" class="sys-t">3 fixed rules</text>`,
    )
  })
  s += box(16, 70, 130, 52, AGENTS.portal, 'system')
  s += `<path d="M146 96 H438" class="sys-e" marker-end="url(#sy)"/><text x="292" y="88" text-anchor="middle" class="sys-el">new application</text>`
  s += box(934, 64, 130, 62, AGENTS.staff, 'person')
  s += `<path d="M640 95 H932" class="sys-e g" marker-end="url(#syg)" marker-start="url(#syg)"/><text x="786" y="86" text-anchor="middle" class="sys-el g">route_to_staff() · approve</text>`
  s += `<g class="sys-node system"><rect x="934" y="250" width="130" height="52" rx="10"/><text x="999" y="276" text-anchor="middle" class="sys-n">Applicant</text><text x="999" y="294" text-anchor="middle" class="sys-s">by email</text></g>`
  s += `<path d="M999 128 V248" class="sys-e g" marker-end="url(#syg)"/><text x="1006" y="196" class="sys-el g">staff approve</text>`
  s += `<text x="540" y="392" text-anchor="middle" class="sys-el">EZ Permit only: after the gate says yes, the orchestrator may send the Drafter's email without staff.</text>`
  s += '</svg>'
  return s
}
