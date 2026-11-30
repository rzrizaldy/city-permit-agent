// Agent team for the Ready-Check demo, shown as a Jira-style board: each agent has its own card,
// and the work for DEMO-0248 is a set of tickets the agents and the technician pick up.
// Fictional case. Model choices are the team's proposal, not a measured benchmark.

export type Kind = 'harness' | 'agent' | 'person'
export type Agent = {
  name: string
  sub: string
  kind: Kind
  initials: string
  color: string
  job: string
  tools: string[]
  cannot?: string
}

export const AGENT_ORDER = ['orch', 'reader', 'sorter', 'checker', 'gate', 'drafter', 'staff'] as const
export type AgentKey = (typeof AGENT_ORDER)[number]

export const AGENTS: Record<AgentKey, Agent> = {
  orch: {
    name: 'Orchestrator',
    sub: 'Harness code, no model',
    kind: 'harness',
    initials: 'OR',
    color: '#4f5d70',
    job: 'Opens the run, hands each ticket to the right agent, checks every answer against its format and logs every call.',
    tools: ['route_to_staff()', 'send_email()'],
    cannot: 'Cannot send an email for Residential or Commercial without staff approval.',
  },
  reader: {
    name: 'Reader',
    sub: 'Claude Sonnet 5.5',
    kind: 'agent',
    initials: 'RE',
    color: '#2f6fbf',
    job: 'Reads every PDF and drawing. Sends scanned pages through OCR and never guesses at an unreadable sheet.',
    tools: ['ocr_pdf()'],
  },
  sorter: {
    name: 'Sorter',
    sub: 'Claude Haiku 5.5',
    kind: 'agent',
    initials: 'SO',
    color: '#2b8a7e',
    job: 'Sets the permit type and risk tier. Looks up the zoning district.',
    tools: ['zoning_lookup()'],
  },
  checker: {
    name: 'Checker',
    sub: 'Claude Sonnet 5.5',
    kind: 'agent',
    initials: 'CH',
    color: '#6b52b5',
    job: 'Checks each requirement on the versioned checklist and cites the page it used.',
    tools: ['get_checklist()', 'cite_evidence()'],
  },
  gate: {
    name: 'Policy gate',
    sub: 'Fixed rules, no model',
    kind: 'harness',
    initials: 'PG',
    color: '#7a8595',
    job: 'Decides whether the agents may continue alone. Three fixed rules, no model.',
    tools: [],
  },
  drafter: {
    name: 'Drafter',
    sub: 'Claude Sonnet 5.5',
    kind: 'agent',
    initials: 'DR',
    color: '#3d5a99',
    job: 'Fills an approved request template with the cited findings. Cannot write outside the template.',
    tools: ['fill_template()'],
  },
  staff: {
    name: 'Technician',
    sub: 'A person',
    kind: 'person',
    initials: 'AT',
    color: '#b98a1c',
    job: 'Reviews anything the gate stops, approves every applicant message for Residential and Commercial, and is the only one who can approve or issue.',
    tools: [],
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

/** One line in the activity feed: a tool call or a result. */
export type Log = { call?: string; text: string; tone?: 'ok' | 'warn' | 'stop' }
export type Outcome = 'ok' | 'flag' | 'stop'
export type Ticket = {
  key: string
  title: string
  agent: AgentKey
  type: 'task' | 'check' | 'gate' | 'review'
  /** What the agent is doing while the ticket is in progress. */
  doing: string
  /** Result once done. */
  result: string
  outcome: Outcome
  logs: Log[]
  /** Short narration for present mode. */
  narr: string
}

export type CaseState = { corrected: boolean; unreadableReviewed: boolean; requestDrafted: boolean }

const T = (t: Ticket) => t

/** All tickets for DEMO-0248 in run order, plus how many are done in the current case state. */
export function buildTickets({ corrected, unreadableReviewed, requestDrafted }: CaseState) {
  const tickets: Ticket[] = [
    T({
      key: 'PI-101',
      title: 'Open run for DEMO-0248',
      agent: 'orch',
      type: 'task',
      doing: 'Receiving 4 files from OneStopPGH',
      result: '4 files, 7 pages logged',
      outcome: 'ok',
      logs: [
        { call: 'new_application("DEMO-0248")', text: '4 files, 7 pages received from OneStopPGH' },
      ],
      narr: 'DEMO-0248 arrives from OneStopPGH. The orchestrator, plain code with no model, opens a run and starts the log.',
    }),
    T({
      key: 'PI-102',
      title: 'Read 4 files and drawings',
      agent: 'reader',
      type: 'task',
      doing: 'ocr_pdf("Ledger_detail_scan.pdf")',
      result: '1 sheet unreadable (0.41)',
      outcome: 'flag',
      logs: [
        { call: 'read(4 files)', text: 'Application, deck plan and site plan read' },
        { call: 'ocr_pdf("Ledger_detail_scan.pdf")', text: 'Confidence 0.41: labels not legible. Not guessing.', tone: 'warn' },
      ],
      narr: 'The Reader agent reads every file. The ledger scan comes back unreadable, so it says so instead of guessing.',
    }),
    T({
      key: 'PI-103',
      title: 'Sort permit type and zoning',
      agent: 'sorter',
      type: 'task',
      doing: 'zoning_lookup("1842 Beechview Ave")',
      result: 'Residential, new deck',
      outcome: 'ok',
      logs: [
        { call: 'classify()', text: 'Residential building permit, new deck' },
        { call: 'zoning_lookup("1842 Beechview Ave")', text: 'R1D-M (demo value)' },
      ],
      narr: 'The Sorter agent, a smaller and cheaper model, sets the permit type and risk tier and looks up zoning.',
    }),
    T({
      key: 'PI-104',
      title: 'Check requirements T-01 to T-04',
      agent: 'checker',
      type: 'check',
      doing: 'cite_evidence("T-03")',
      result: '2 found, 1 missing, 1 needs staff',
      outcome: 'flag',
      logs: [
        { call: 'get_checklist("Residential deck, demo")', text: '4 requirements loaded' },
        { call: 'cite_evidence("T-03")', text: 'Site_plan_v1.pdf p. 1: rear distance not shown', tone: 'warn' },
        { text: '2 found, 1 missing (T-03), 1 needs staff (T-04). Ledger is structural.', tone: 'warn' },
      ],
      narr: 'The Checker agent checks T-01 to T-04 and cites the page for each finding. One item is missing and one needs a person.',
    }),
    T({
      key: 'PI-105',
      title: 'Policy gate: may agents continue alone?',
      agent: 'gate',
      type: 'gate',
      doing: 'Evaluating 3 fixed rules',
      result: 'No: 3 of 3 rules fail',
      outcome: 'stop',
      logs: [
        { call: 'evaluate(results)', text: 'No: unreadable sheet, structural detail, Residential tier', tone: 'stop' },
        { call: 'route_to_staff(reasons)', text: 'Run paused. Technician assigned.', tone: 'stop' },
      ],
      narr: 'A fixed rule, not a model, decides. All three rules fail, so the agents stop and a technician takes over.',
    }),
    T({
      key: 'PI-106',
      title: 'Review the unreadable ledger original',
      agent: 'staff',
      type: 'review',
      doing: 'Waiting for the technician',
      result: 'Replacement required',
      outcome: 'ok',
      logs: [{ text: 'Technician reviewed Ledger_detail_scan.pdf: ask for a readable copy' }],
      narr: 'The technician opens the unreadable original and decides a replacement is needed. That judgment stays with a person.',
    }),
    T({
      key: 'PI-107',
      title: 'Draft applicant request (T-03, T-04)',
      agent: 'drafter',
      type: 'task',
      doing: 'fill_template("correction_request")',
      result: 'Draft ready, not sent',
      outcome: 'ok',
      logs: [
        { call: 'fill_template("correction_request")', text: 'Draft cites T-03 and T-04' },
        { text: 'Draft sent to the technician for review. Nothing sent to the applicant.' },
      ],
      narr: 'The technician asks for a request. The Drafter agent fills the approved template, and the draft goes back to the technician.',
    }),
    T({
      key: 'PI-108',
      title: 'Approve and send the request',
      agent: 'staff',
      type: 'review',
      doing: 'Waiting for the technician',
      result: 'Approved and sent',
      outcome: 'ok',
      logs: [
        { text: 'Technician approved the draft' },
        { call: 'send_email(draft)', text: 'Demo: nothing is actually sent' },
      ],
      narr: 'The technician approves the request. Only then does the orchestrator send it.',
    }),
    T({
      key: 'PI-109',
      title: 'Re-check corrected submission',
      agent: 'checker',
      type: 'check',
      doing: 'cite_evidence("T-03", "T-04")',
      result: '4 of 4 found',
      outcome: 'ok',
      logs: [
        { call: 'read(Site_plan_v2.pdf, Ledger_detail_v2.pdf)', text: '2 new files, all readable' },
        { call: 'cite_evidence("T-03")', text: 'Site_plan_v2.pdf p. 1: 22 ft rear distance' },
        { text: '4 of 4 found. Ledger is still structural, so it goes to the examiner.' },
      ],
      narr: 'The applicant sends a corrected site plan and a readable ledger detail. The agents re-check only the new files: 4 of 4 found.',
    }),
    T({
      key: 'PI-110',
      title: 'Confirm intake and hand off to examiner',
      agent: 'staff',
      type: 'review',
      doing: 'Waiting for the technician',
      result: 'Handed off',
      outcome: 'ok',
      logs: [{ text: 'Technician confirmed intake. Residential plans examiner assigned (demo).' }],
      narr: 'The technician confirms intake and hands off to the plans examiner. Approving or issuing is always a person.',
    }),
  ]
  // How far the live case has got: tickets before this index are done.
  const done = corrected ? 9 : requestDrafted ? 7 : unreadableReviewed ? 6 : 5
  return { tickets, done }
}

export type TicketStatus = 'todo' | 'working' | 'needs' | 'done'

/**
 * Status of each ticket. `step` replays the run: tickets before it are done and the one at it is
 * in progress. With no step, the board shows the live case: the next ticket waits on a person.
 */
export function ticketStatuses(tickets: Ticket[], done: number, step: number | null): TicketStatus[] {
  return tickets.map((t, i) => {
    if (step !== null && step < done) {
      if (i < step) return 'done'
      if (i === step) return t.agent === 'staff' ? 'needs' : 'working'
      return 'todo'
    }
    if (i < done) return 'done'
    if (i === done) return t.agent === 'staff' ? 'needs' : 'working'
    return 'todo'
  })
}

export type AgentStatus = 'working' | 'needs' | 'done' | 'flagged' | 'stopped' | 'idle'

export function agentStatus(key: AgentKey, tickets: Ticket[], st: TicketStatus[]) {
  const mine = tickets.map((t, i) => ({ t, s: st[i] })).filter((x) => x.t.agent === key)
  const active = mine.find((x) => x.s === 'working' || x.s === 'needs')
  if (active)
    return { status: active.s as AgentStatus, line: active.s === 'needs' ? active.t.title : active.t.doing, ticket: active.t }
  const last = [...mine].reverse().find((x) => x.s === 'done')
  if (last) {
    const status: AgentStatus = last.t.outcome === 'stop' ? 'stopped' : last.t.outcome === 'flag' ? 'flagged' : 'done'
    return { status, line: last.t.result, ticket: last.t }
  }
  const next = mine[0]
  return { status: 'idle' as AgentStatus, line: next ? `Next: ${next.t.title}` : 'Nothing assigned', ticket: next?.t }
}
