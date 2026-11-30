'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Hand,
  Lock,
  OctagonX,
  Play,
  Presentation,
  ShieldCheck,
  TriangleAlert,
  User,
  X,
} from 'lucide-react'
import {
  AGENTS,
  AGENT_ORDER,
  GATE_RULES,
  GRID_ROWS,
  TIERS,
  agentStatus,
  buildTickets,
  ticketStatuses,
} from '../agents'
import type { AgentKey, AgentStatus, CaseState, Ticket, TicketStatus } from '../agents'

const STATUS_LABEL: Record<AgentStatus, string> = {
  working: 'Working',
  needs: 'Needs you',
  done: 'Done',
  flagged: 'Done, flagged',
  stopped: 'Stopped the run',
  idle: 'Idle',
}

const COLUMNS: { key: TicketStatus; label: string }[] = [
  { key: 'todo', label: 'To do' },
  { key: 'working', label: 'Agent working' },
  { key: 'needs', label: 'Needs technician' },
  { key: 'done', label: 'Done' },
]

function Avatar({ agent, size = 'md' }: { agent: AgentKey; size?: 'sm' | 'md' }) {
  const A = AGENTS[agent]
  return (
    <span className={`av av-${size}`} style={{ background: A.color }} aria-hidden="true">
      {A.kind === 'person' ? <User size={size === 'sm' ? 11 : 15} /> : A.initials}
    </span>
  )
}

function StatusIcon({ s }: { s: AgentStatus }) {
  const size = 13
  if (s === 'working') return <span className="pulse-dot" />
  if (s === 'needs') return <Hand size={size} />
  if (s === 'stopped') return <OctagonX size={size} />
  if (s === 'flagged') return <TriangleAlert size={size} />
  if (s === 'done') return <CheckCircle2 size={size} />
  return <CircleDot size={size} />
}

/** One box per agent, coloured by what it is doing right now. */
function Squad({ tickets, st }: { tickets: Ticket[]; st: TicketStatus[] }) {
  return (
    <div className="squad" role="list" aria-label="Agent team status">
      {AGENT_ORDER.map((k) => {
        const A = AGENTS[k]
        const { status, line } = agentStatus(k, tickets, st)
        return (
          <div className={`squad-card s-${status}`} role="listitem" key={k}>
            <div className="sc-top">
              <Avatar agent={k} />
              <div className="sc-name">
                <strong>{A.name}</strong>
                <small>{A.sub}</small>
              </div>
            </div>
            <span className={`sc-status s-${status}`}>
              <StatusIcon s={status} />
              {STATUS_LABEL[status]}
            </span>
            <p className={status === 'working' ? 'sc-line mono' : 'sc-line'}>{line}</p>
          </div>
        )
      })}
      <RunCard st={st} />
    </div>
  )
}

/** Fills the last slot of the agent grid: how far the run has got. */
function RunCard({ st }: { st: TicketStatus[] }) {
  const n = (k: TicketStatus) => st.filter((s) => s === k).length
  const done = n('done')
  return (
    <div className="squad-card run-card" role="listitem">
      <div className="sc-name">
        <strong>Run DEMO-0248</strong>
        <small>
          {done} of {st.length} tickets done
        </small>
      </div>
      <div className="run-bar" aria-hidden="true">
        {st.map((s, i) => (
          <i key={i} className={`rb-${s}`} />
        ))}
      </div>
      <div className="run-counts">
        <span className="s-working">{n('working')} working</span>
        <span className="s-needs">{n('needs')} needs you</span>
      </div>
    </div>
  )
}

function TicketCard({ t, s }: { t: Ticket; s: TicketStatus }) {
  const A = AGENTS[t.agent]
  const line = s === 'done' ? t.result : s === 'working' ? t.doing : s === 'needs' ? 'Waiting on the technician' : ''
  return (
    <article className={`ticket tk-${s} tko-${t.outcome}`}>
      <div className="tk-top">
        <span className={`tk-type ty-${t.type}`} aria-hidden="true" />
        <span className="tk-key">{t.key}</span>
        {s === 'done' && t.outcome === 'stop' && <span className="tk-flag stop">Stopped</span>}
        {s === 'done' && t.outcome === 'flag' && <span className="tk-flag warn">Flagged</span>}
      </div>
      <h4>{t.title}</h4>
      {line && <p className={s === 'working' ? 'mono' : ''}>{line}</p>}
      <div className="tk-foot">
        <Avatar agent={t.agent} size="sm" />
        <span>{A.name}</span>
        {A.kind !== 'person' && <Bot size={13} className="tk-bot" aria-label="Agent" />}
      </div>
    </article>
  )
}

function Board({ tickets, st }: { tickets: Ticket[]; st: TicketStatus[] }) {
  return (
    <div className="kanban">
      {COLUMNS.map((c) => {
        const items = tickets.map((t, i) => ({ t, s: st[i] })).filter((x) => x.s === c.key)
        return (
          <div className={`kb-col col-${c.key}`} key={c.key}>
            <div className="kb-head">
              <span>{c.label}</span>
              <b>{items.length}</b>
            </div>
            <div className="kb-list">
              {items.map(({ t, s }) => (
                <TicketCard key={t.key} t={t} s={s} />
              ))}
              {!items.length && <div className="kb-empty">Nothing here</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Running log of what each agent did, newest at the bottom. */
function Feed({ tickets, st }: { tickets: Ticket[]; st: TicketStatus[] }) {
  const end = useRef<HTMLDivElement>(null)
  const shown = tickets.map((t, i) => ({ t, s: st[i] })).filter((x) => x.s !== 'todo')
  useEffect(() => {
    const el = end.current?.parentElement
    if (el) el.scrollTop = el.scrollHeight
  }, [shown.length, st])
  return (
    <aside className="feed" aria-label="Agent activity">
      <div className="feed-head">
        <span>Activity</span>
        <span className="live">
          <i />
          Live
        </span>
      </div>
      <div className="feed-list">
        {shown.map(({ t, s }) => (
          <div className={`fd-item fd-${s}`} key={t.key}>
            <Avatar agent={t.agent} size="sm" />
            <div>
              <div className="fd-who">
                <strong>{AGENTS[t.agent].name}</strong>
                <span>{t.key}</span>
              </div>
              {s === 'needs' ? (
                <p className="fd-wait">Waiting on the technician: {t.title.toLowerCase()}</p>
              ) : (
                (s === 'working' ? t.logs.slice(0, 1) : t.logs).map((l, i) => (
                  <div className={`fd-log ${l.tone || ''}`} key={i}>
                    {l.call && <code>{l.call}</code>}
                    <span>{s === 'working' ? 'Running...' : l.text}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
    </aside>
  )
}

function Legend() {
  return (
    <div className="board-legend">
      {(['working', 'needs', 'done', 'flagged', 'stopped', 'idle'] as AgentStatus[]).map((s) => (
        <span key={s} className={`sc-status s-${s}`}>
          <StatusIcon s={s} />
          {STATUS_LABEL[s]}
        </span>
      ))}
    </div>
  )
}

/** Agent run tab: a Jira-style board for DEMO-0248 with replay and a present mode. */
export function AgentRun({
  state,
  presentOnLoad,
  onPresentHandled,
}: {
  state: CaseState
  presentOnLoad?: boolean
  onPresentHandled?: () => void
}) {
  const { corrected, unreadableReviewed, requestDrafted } = state
  const { tickets, done } = useMemo(
    () => buildTickets({ corrected, unreadableReviewed, requestDrafted }),
    [corrected, unreadableReviewed, requestDrafted],
  )
  const [step, setStep] = useState<number | null>(null)
  const [present, setPresent] = useState(false)
  const timer = useRef<number | null>(null)
  const st = useMemo(() => ticketStatuses(tickets, done, step), [tickets, done, step])
  const last = done // the live view is one step past the last done ticket

  const stop = () => {
    if (timer.current) window.clearInterval(timer.current)
    timer.current = null
  }
  const replay = () => {
    stop()
    let i = 0
    setStep(0)
    timer.current = window.setInterval(() => {
      i += 1
      if (i >= last) {
        setStep(null)
        stop()
      } else setStep(i)
    }, 1500)
  }
  const startPresent = () => {
    stop()
    setStep(0)
    setPresent(true)
  }
  const endPresent = () => {
    setPresent(false)
    setStep(null)
  }
  useEffect(() => {
    if (presentOnLoad) {
      startPresent()
      onPresentHandled?.()
    }
    return stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentOnLoad])
  useEffect(() => {
    stop()
    setStep(null)
  }, [done])

  const go = (d: number) =>
    setStep((s) => {
      const cur = s === null ? last : s
      const next = Math.max(0, Math.min(last, cur + d))
      return next >= last ? null : next
    })
  useEffect(() => {
    if (!present) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        go(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        go(-1)
      } else if (e.key === 'Escape') endPresent()
    }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('presenting')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('presenting')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [present, last])

  const pos = step === null ? last : step
  const capTicket = tickets[pos]
  const working = st.filter((s) => s === 'working').length
  const needs = st.filter((s) => s === 'needs').length
  const doneCount = st.filter((s) => s === 'done').length

  const body = (
    <>
      <Squad tickets={tickets} st={st} />
      <div className="board-body">
        <Board tickets={tickets} st={st} />
        <Feed tickets={tickets} st={st} />
      </div>
    </>
  )

  if (present)
    return (
      <div className="present-overlay" role="dialog" aria-modal="true" aria-label="Agent board, present mode">
        <div className="present-head">
          <div>
            <span className="eyebrow">DEMO-0248 · 1842 Beechview Avenue · Residential deck</span>
            <h2>Agent team board</h2>
          </div>
          <div className="run-summary">
            <span className="s-working">{working} working</span>
            <span className="s-needs">{needs} needs technician</span>
            <span className="s-done">
              {doneCount} of {tickets.length} done
            </span>
          </div>
        </div>
        <div className="present-body">{body}</div>
        <div className="caption-bar" aria-live="polite">
          <button className="cap-btn" aria-label="Previous step" onClick={() => go(-1)}>
            <ChevronLeft size={20} />
          </button>
          <div className="cap-body">
            <b>
              {capTicket ? `${capTicket.key} · ${AGENTS[capTicket.agent].name}` : 'All done'}
            </b>
            <p>{capTicket ? capTicket.narr : 'Every ticket is done.'}</p>
          </div>
          <span className="cap-step">
            {pos + 1} / {last + 1}
          </span>
          <button className="cap-btn gold" aria-label="Next step" onClick={() => go(1)}>
            <ChevronRight size={20} />
          </button>
          <button className="cap-exit" onClick={endPresent}>
            <X size={16} />
            Exit
          </button>
        </div>
      </div>
    )

  return (
    <section className="card agent-board">
      <div className="section-title">
        <div>
          <div className="eyebrow">Agent run · DEMO-0248</div>
          <h2>Agent team board</h2>
          <p>
            Each agent has its own box. The colour shows who is working, who is done and who is
            waiting. The board follows this case as you work it in Intake Review.
          </p>
        </div>
        <div className="run-actions">
          <button className="secondary-button" onClick={replay}>
            <Play size={15} />
            Replay run
          </button>
          <button className="primary-button" onClick={startPresent}>
            <Presentation size={15} />
            Present
          </button>
        </div>
      </div>
      {body}
      <Legend />
      <div className="source-warning">
        Fictional case. Model choices are the team&rsquo;s proposal, not a measured benchmark. No
        model is called and nothing is sent by this demo.
      </div>
    </section>
  )
}

export function TierGrid() {
  const tiers = ['ez', 'res', 'com']
  return (
    <div className="tgrid" style={{ ['--cols' as string]: tiers.length }}>
      <div className="tg-head">
        <span />
        {tiers.map((t) => (
          <span key={t} className={t === 'res' ? 'tg-this' : ''}>
            {TIERS[t].name}
            <small>{t === 'res' ? 'This case' : TIERS[t].sub}</small>
          </span>
        ))}
      </div>
      {GRID_ROWS.map((r) => (
        <div className="tg-row" key={r.key}>
          <span className="tg-l">{r.label}</span>
          {tiers.map((t) => {
            const [k, v] = TIERS[t].grid[r.key]
            return (
              <span key={t} className={`tg-c c-${k}`}>
                {v}
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** "How the agents work" page: the team as cards, the gate and the tiers. */
export function AgentsPage({ onWatch }: { onWatch: (present: boolean) => void }) {
  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">PLI workspace · System</div>
        <h1>How the agents work</h1>
        <p>
          A team of narrow agents, each with its own short tool list. An orchestrator hands out the
          work, a fixed-rule gate decides when a technician must step in, and no agent can approve
          or issue.
        </p>
      </div>
      <div className="roster">
        {AGENT_ORDER.map((k) => {
          const A = AGENTS[k]
          return (
            <section className={`card roster-card rk-${A.kind}`} key={k}>
              <div className="sc-top">
                <Avatar agent={k} />
                <div className="sc-name">
                  <strong>{A.name}</strong>
                  <small>{A.sub}</small>
                </div>
                <span className={`kind k-${A.kind}`}>
                  {A.kind === 'agent' ? 'Agent' : A.kind === 'person' ? 'Person' : 'Code'}
                </span>
              </div>
              <p>{A.job}</p>
              {A.tools.length > 0 && (
                <div className="tool-list">
                  {A.tools.map((t) => (
                    <code key={t}>{t}</code>
                  ))}
                </div>
              )}
              {k === 'gate' && (
                <ol className="gate-rules">
                  {GATE_RULES.map((r, i) => (
                    <li key={r}>
                      <span>{i + 1}</span>
                      {r}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )
        })}
        <section className="card roster-card blocked">
          <div className="sc-top">
            <span className="av av-md lock">
              <Lock size={15} />
            </span>
            <div className="sc-name">
              <strong>approve_permit()</strong>
              <small>Not given to any agent</small>
            </div>
          </div>
          <p>Approving or issuing is always a person. The harness has no tool for it.</p>
          <div className="no-action">
            <ShieldCheck size={14} />
            Every agent call is logged.
          </div>
        </section>
      </div>
      <section className="card tiers-card">
        <div className="section-title">
          <div>
            <div className="eyebrow">Risk tiers</div>
            <h2>Higher risk, more human review</h2>
          </div>
        </div>
        <TierGrid />
        <div className="tg-key">
          <span>
            <i className="c-agent" />
            Agent
          </span>
          <span>
            <i className="c-shared" />
            Agent, then a person
          </span>
          <span>
            <i className="c-person" />
            Person only
          </span>
        </div>
      </section>
      <section className="card watch-card">
        <div>
          <div className="eyebrow">See it on a case</div>
          <h2>Watch DEMO-0248 on the agent board</h2>
          <p>
            A Residential deck with a missing site-plan distance and an unreadable ledger scan. The
            agents stop at the gate and a technician takes over.
          </p>
        </div>
        <div className="run-actions">
          <button className="secondary-button" onClick={() => onWatch(false)}>
            Open agent board
          </button>
          <button className="primary-button" onClick={() => onWatch(true)}>
            <Presentation size={15} />
            Present
          </button>
        </div>
      </section>
    </>
  )
}
