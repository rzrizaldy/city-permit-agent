// Agent team for the Ready-Check demo, shown as a simple task board: each helper has its own
// box, and the work on DEMO-0248 is a list of tasks. Plain words only: the audience is permit
// staff, not engineers. Fictional case. Model choices are the team's proposal.

export type Kind = 'harness' | 'agent' | 'person'
export type Agent = {
  name: string
  /** One short line under the name. */
  sub: string
  /** Which model runs it, shown only on the "How the agents work" page. */
  model?: string
  kind: Kind
  initials: string
  color: string
  job: string
}

export const AGENT_ORDER = ['orch', 'reader', 'sorter', 'checker', 'gate', 'drafter', 'staff'] as const
export type AgentKey = (typeof AGENT_ORDER)[number]

export const AGENTS: Record<AgentKey, Agent> = {
  orch: {
    name: 'Coordinator',
    sub: 'Automatic',
    kind: 'harness',
    initials: 'CO',
    color: '#4f5d70',
    job: 'Passes the work from one helper to the next and keeps a record.',
  },
  reader: {
    name: 'Reader',
    sub: 'AI helper',
    model: 'Claude Sonnet 5.5',
    kind: 'agent',
    initials: 'RE',
    color: '#2f6fbf',
    job: 'Reads every document. Says so when a page is unreadable.',
  },
  sorter: {
    name: 'Sorter',
    sub: 'AI helper',
    model: 'Claude Haiku 5.5',
    kind: 'agent',
    initials: 'SO',
    color: '#2b8a7e',
    job: 'Works out the permit type and zoning.',
  },
  checker: {
    name: 'Checker',
    sub: 'AI helper',
    model: 'Claude Sonnet 5.5',
    kind: 'agent',
    initials: 'CH',
    color: '#6b52b5',
    job: 'Checks the packet against the checklist and notes where each item is.',
  },
  gate: {
    name: 'Safety check',
    sub: 'Fixed rules',
    kind: 'harness',
    initials: 'SC',
    color: '#7a8595',
    job: 'Decides if a person must look at the file. Uses fixed rules, not AI.',
  },
  drafter: {
    name: 'Writer',
    sub: 'AI helper',
    model: 'Claude Sonnet 5.5',
    kind: 'agent',
    initials: 'WR',
    color: '#3d5a99',
    job: 'Drafts the message to the applicant from an approved template.',
  },
  staff: {
    name: 'You',
    sub: 'Technician',
    kind: 'person',
    initials: 'AT',
    color: '#b98a1c',
    job: 'Reviews what the helpers flag, approves every message, and makes every decision.',
  },
}

export const GATE_RULES = [
  'Every page could be read',
  'No structural, fire or zoning issues',
  'The permit type allows an automatic email',
]

export const GRID_ROWS = [
  { key: 'read', label: 'Read the file' },
  { key: 'check', label: 'Check what is missing' },
  { key: 'email', label: 'Email the applicant' },
  { key: 'risk', label: 'Structure, fire, zoning' },
  { key: 'issue', label: 'Approve the permit' },
] as const

type Cell = [Kind | 'shared', string]
export const TIERS: Record<string, { name: string; sub: string; grid: Record<string, Cell> }> = {
  ez: {
    name: 'EZ Permit',
    sub: 'Low risk',
    grid: {
      read: ['agent', 'AI'],
      check: ['agent', 'AI'],
      email: ['agent', 'AI'],
      risk: ['shared', 'AI flags'],
      issue: ['person', 'Person'],
    },
  },
  res: {
    name: 'Residential',
    sub: 'Homes, decks',
    grid: {
      read: ['agent', 'AI'],
      check: ['agent', 'AI'],
      email: ['shared', 'Person approves'],
      risk: ['shared', 'AI flags'],
      issue: ['person', 'Person'],
    },
  },
  com: {
    name: 'Commercial',
    sub: 'Larger buildings',
    grid: {
      read: ['agent', 'AI'],
      check: ['shared', 'Person confirms'],
      email: ['shared', 'Person approves'],
      risk: ['person', 'Person'],
      issue: ['person', 'Person'],
    },
  },
}

/** One line in the activity list. */
export type Log = { text: string; tone?: 'ok' | 'warn' | 'stop' }
export type Outcome = 'ok' | 'flag' | 'stop'
export type Ticket = {
  key: string
  title: string
  agent: AgentKey
  type: 'task' | 'check' | 'gate' | 'review'
  /** Shown while the task is in progress. */
  doing: string
  /** Shown once the task is done. */
  result: string
  outcome: Outcome
  logs: Log[]
  /** One sentence for present mode. */
  narr: string
}

export type CaseState = { corrected: boolean; unreadableReviewed: boolean; requestDrafted: boolean }

/** All tasks for DEMO-0248 in order, plus how many are done in the current case state. */
export function buildTickets({ corrected, unreadableReviewed, requestDrafted }: CaseState) {
  const tickets: Ticket[] = [
    {
      key: 'PI-101',
      title: 'Receive application',
      agent: 'orch',
      type: 'task',
      doing: 'Receiving files',
      result: '4 documents received',
      outcome: 'ok',
      logs: [{ text: 'Received 4 documents.' }],
      narr: 'A new application arrives with 4 documents.',
    },
    {
      key: 'PI-102',
      title: 'Read documents',
      agent: 'reader',
      type: 'task',
      doing: 'Reading documents',
      result: '1 page unreadable',
      outcome: 'flag',
      logs: [{ text: 'Read 4 documents. 1 page is unreadable.', tone: 'warn' }],
      narr: 'The Reader reads every document and finds 1 page it cannot read.',
    },
    {
      key: 'PI-103',
      title: 'Find permit type',
      agent: 'sorter',
      type: 'task',
      doing: 'Finding permit type',
      result: 'Residential deck',
      outcome: 'ok',
      logs: [{ text: 'Residential deck. Zoning found.' }],
      narr: 'The Sorter finds the permit type: a residential deck.',
    },
    {
      key: 'PI-104',
      title: 'Check checklist',
      agent: 'checker',
      type: 'check',
      doing: 'Checking 4 items',
      result: '1 item missing',
      outcome: 'flag',
      logs: [{ text: '2 of 4 items found. 1 missing, 1 needs a person.', tone: 'warn' }],
      narr: 'The Checker finds 1 missing item and 1 that needs a person.',
    },
    {
      key: 'PI-105',
      title: 'Safety check',
      agent: 'gate',
      type: 'gate',
      doing: 'Applying the rules',
      result: 'Sent to you',
      outcome: 'stop',
      logs: [{ text: 'A person must review. Sent to you.', tone: 'stop' }],
      narr: 'The safety check stops the helpers and sends the file to you.',
    },
    {
      key: 'PI-106',
      title: 'Look at unreadable page',
      agent: 'staff',
      type: 'review',
      doing: 'Waiting for you',
      result: 'New copy needed',
      outcome: 'ok',
      logs: [{ text: 'Asked for a new copy.' }],
      narr: 'You look at the unreadable page and decide to ask for a new copy.',
    },
    {
      key: 'PI-107',
      title: 'Draft message to applicant',
      agent: 'drafter',
      type: 'task',
      doing: 'Writing draft',
      result: 'Draft ready',
      outcome: 'ok',
      logs: [{ text: 'Draft ready for you. Not sent.' }],
      narr: 'The Writer drafts a message to the applicant. Nothing is sent yet.',
    },
    {
      key: 'PI-108',
      title: 'Approve and send message',
      agent: 'staff',
      type: 'review',
      doing: 'Waiting for you',
      result: 'Sent',
      outcome: 'ok',
      logs: [{ text: 'Message approved and sent.' }],
      narr: 'You approve the message, and only then is it sent.',
    },
    {
      key: 'PI-109',
      title: 'Check new documents',
      agent: 'checker',
      type: 'check',
      doing: 'Checking new documents',
      result: 'All 4 items found',
      outcome: 'ok',
      logs: [{ text: 'All 4 items found.' }],
      narr: 'The applicant sends new documents. All 4 items are now found.',
    },
    {
      key: 'PI-110',
      title: 'Send to plan reviewer',
      agent: 'staff',
      type: 'review',
      doing: 'Waiting for you',
      result: 'Sent to reviewer',
      outcome: 'ok',
      logs: [{ text: 'Sent to the plan reviewer.' }],
      narr: 'You confirm the file and send it to the plan reviewer.',
    },
  ]
  // How far the live case has got: tasks before this index are done.
  const done = corrected ? 9 : requestDrafted ? 7 : unreadableReviewed ? 6 : 5
  return { tickets, done }
}

export type TicketStatus = 'todo' | 'working' | 'needs' | 'done'

/**
 * Status of each task. `step` replays the run: tasks before it are done and the one at it is
 * in progress. With no step, the board shows the live case: the next task waits on a person.
 */
export function ticketStatuses(tickets: Ticket[], done: number, step: number | null): TicketStatus[] {
  const at = step !== null && step < done ? step : done
  return tickets.map((t, i) => {
    if (i < at) return 'done'
    if (i === at) return t.agent === 'staff' ? 'needs' : 'working'
    return 'todo'
  })
}

export type AgentStatus = 'working' | 'needs' | 'done' | 'problem' | 'waiting'

export function agentStatus(key: AgentKey, tickets: Ticket[], st: TicketStatus[]) {
  const mine = tickets.map((t, i) => ({ t, s: st[i] })).filter((x) => x.t.agent === key)
  const active = mine.find((x) => x.s === 'working' || x.s === 'needs')
  if (active) return { status: active.s as AgentStatus, line: active.s === 'needs' ? active.t.title : active.t.doing }
  const last = [...mine].reverse().find((x) => x.s === 'done')
  if (last) return { status: (last.t.outcome === 'ok' ? 'done' : 'problem') as AgentStatus, line: last.t.result }
  return { status: 'waiting' as AgentStatus, line: '' }
}
