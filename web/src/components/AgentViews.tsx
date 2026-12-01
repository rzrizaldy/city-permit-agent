'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Hand,
  Lock,
  Play,
  Presentation,
  TriangleAlert,
  User,
  X,
} from 'lucide-react'
import {
  AGENTS,
  AGENT_ORDER,
  GRID_ROWS,
  TIERS,
  agentStatus,
  buildTickets,
  ticketStatuses,
} from '../agents'
import type { AgentKey, AgentStatus, CaseState, Ticket, TicketStatus } from '../agents'

const STATUS_LABEL: Record<AgentStatus, string> = {
  working: 'In progress',
  needs: 'Waiting for you',
  done: 'Completed',
  problem: 'Issue found',
  waiting: 'Not started',
}

const COLUMNS: { key: TicketStatus; label: string }[] = [
  { key: 'todo', label: 'To do' },
  { key: 'working', label: 'In progress' },
  { key: 'needs', label: 'Waiting for you' },
  { key: 'done', label: 'Completed' },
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
  if (s === 'working') return <span className="pulse-dot" />
  if (s === 'needs') return <Hand size={13} />
  if (s === 'problem') return <TriangleAlert size={13} />
  if (s === 'done') return <CheckCircle2 size={13} />
  return <CircleDot size={13} />
}

/** One box per helper, coloured by what it is doing right now. */
function Squad({ tickets, st }: { tickets: Ticket[]; st: TicketStatus[] }) {
  const done = st.filter((s) => s === 'done').length
  return (
    <div className="squad" role="list" aria-label="Who is working">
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
            {line && <p className="sc-line">{line}</p>}
          </div>
        )
      })}
      <div className="squad-card run-card" role="listitem">
        <div className="sc-name">
          <strong>Progress</strong>
          <small>
            {done} of {st.length} completed
          </small>
        </div>
        <div className="run-bar" aria-hidden="true">
          {st.map((s, i) => (
            <i key={i} className={`rb-${s}`} />
          ))}
        </div>
      </div>
    </div>
  )
}

function TicketCard({ t, s }: { t: Ticket; s: TicketStatus }) {
  const line = s === 'done' ? t.result : s === 'working' ? t.doing : ''
  const problem = s === 'done' && t.outcome !== 'ok'
  return (
    <article className={`ticket tk-${s}${problem ? ' tk-problem' : ''}`}>
      <h4>
        <span className={`tk-type ty-${t.type}`} aria-hidden="true" />
        {t.title}
      </h4>
      {line && <p>{line}</p>}
      <div className="tk-foot">
        <Avatar agent={t.agent} size="sm" />
        <span>{AGENTS[t.agent].name}</span>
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
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** What happened so far, newest at the bottom. */
function Feed({ tickets, st }: { tickets: Ticket[]; st: TicketStatus[] }) {
  const list = useRef<HTMLDivElement>(null)
  const shown = tickets.map((t, i) => ({ t, s: st[i] })).filter((x) => x.s !== 'todo')
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [st])
  return (
    <aside className="feed" aria-label="Activity">
      <div className="feed-head">Recent activity</div>
      <div className="feed-list" ref={list}>
        {shown.map(({ t, s }) => (
          <div className={`fd-item fd-${s}`} key={t.key}>
            <Avatar agent={t.agent} size="sm" />
            <div>
              <strong>{AGENTS[t.agent].name}</strong>
              {s === 'needs' ? (
                <p className="fd-wait">Waiting for you: {t.title.toLowerCase()}</p>
              ) : s === 'working' ? (
                <p className="fd-run">{t.doing}...</p>
              ) : (
                t.logs.map((l, i) => (
                  <p className={`fd-log ${l.tone || ''}`} key={i}>
                    {l.text}
                  </p>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </aside>
  )
}

function Legend() {
  return (
    <div className="board-legend">
      {(['working', 'needs', 'done', 'problem', 'waiting'] as AgentStatus[]).map((s) => (
        <span key={s} className={`sc-status s-${s}`}>
          <StatusIcon s={s} />
          {STATUS_LABEL[s]}
        </span>
      ))}
    </div>
  )
}

/** Agent board tab for DEMO-0248, with replay and present mode. */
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
  const last = done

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
    }, 1400)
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
  // When the case moves on, show the live board again. Skip the first render so that
  // ?present=1 still starts at step 1.
  const prevDone = useRef(done)
  useEffect(() => {
    if (prevDone.current === done) return
    prevDone.current = done
    stop()
    setStep(null)
  }, [done])

  const go = (d: number) =>
    setStep((s) => {
      const next = Math.max(0, Math.min(last, (s === null ? last : s) + d))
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
          <span className="eyebrow">1842 Beechview Avenue · Deck permit</span>
          <h2>Application progress</h2>
        </div>
        <div className="present-body">{body}</div>
        <div className="caption-bar" aria-live="polite">
          <button className="cap-btn" aria-label="Previous step" onClick={() => go(-1)}>
            <ChevronLeft size={20} />
          </button>
          <div className="cap-body">
            <b>{capTicket ? AGENTS[capTicket.agent].name : 'Done'}</b>
            <p>{capTicket ? capTicket.narr : 'All tasks are done.'}</p>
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
          <h2>Application progress</h2>
          <p>Each box shows one helper and what it is doing.</p>
        </div>
        <div className="run-actions">
          <button className="secondary-button" onClick={replay}>
            <Play size={15} />
            Replay
          </button>
          <button className="primary-button" onClick={startPresent}>
            <Presentation size={15} />
            Present
          </button>
        </div>
      </div>
      {body}
      <Legend />
      <p className="demo-note">Demo with a made-up case. Nothing is sent.</p>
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

type FlowStep = { title: string; who: string; tone: 'ai' | 'auto' | 'staff' | 'outside'; text: string; agent?: AgentKey }

const FLOW: FlowStep[] = [
  { title: 'Application arrives', who: 'Applicant', tone: 'outside', text: 'Sent through OneStopPGH.' },
  { title: 'Reader', who: 'AI helper', tone: 'ai', agent: 'reader', text: 'Reads every document.' },
  { title: 'Sorter', who: 'AI helper', tone: 'ai', agent: 'sorter', text: 'Finds the permit type.' },
  { title: 'Checker', who: 'AI helper', tone: 'ai', agent: 'checker', text: 'Checks the checklist.' },
  { title: 'Safety check', who: 'Fixed rules', tone: 'auto', agent: 'gate', text: 'Decides if staff must look.' },
  { title: 'Writer', who: 'AI helper', tone: 'ai', agent: 'drafter', text: 'Drafts the message.' },
  { title: 'You', who: 'Staff', tone: 'staff', agent: 'staff', text: 'Review, approve and send.' },
  { title: 'Applicant is told', who: 'Applicant', tone: 'outside', text: 'Gets the message by email.' },
]

/** "How it works" page: numbered steps with arrows, then the risk tiers. */
export function AgentsPage({ onWatch }: { onWatch: (present: boolean) => void }) {
  return (
    <>
      <div className="page-heading">
        <h1>How it works</h1>
        <p>AI helpers do the routine work. Staff make every decision.</p>
      </div>
      <section className="card flow-card">
        <ol className="flow">
          {FLOW.map((f, i) => (
            <li className={`flow-step ft-${f.tone}`} key={f.title}>
              <span className="flow-num">{i + 1}</span>
              <div className="sc-top">
                {f.agent ? (
                  <Avatar agent={f.agent} />
                ) : (
                  <span className="av av-md outside" aria-hidden="true">
                    <User size={15} />
                  </span>
                )}
                <div className="sc-name">
                  <strong>{f.title}</strong>
                  <small>{f.who}</small>
                </div>
              </div>
              <p>{f.text}</p>
            </li>
          ))}
        </ol>
        <p className="flow-note">
          <Avatar agent="orch" size="sm" />
          The Coordinator passes the work from step to step and keeps a record.
        </p>
      </section>
      <div className="flow-extras">
        <section className="card">
          <h2>When does staff step in?</h2>
          <ul className="plain-list">
            <li>A page cannot be read</li>
            <li>There is a structural, fire or zoning issue</li>
            <li>The permit type needs staff approval</li>
          </ul>
        </section>
        <section className="card no-ai">
          <span className="av av-md lock" aria-hidden="true">
            <Lock size={15} />
          </span>
          <div>
            <h2>AI never approves a permit</h2>
            <p>Only staff can approve or issue a permit.</p>
          </div>
        </section>
      </div>
      <section className="card tiers-card">
        <div className="section-title">
          <h2>Higher risk, more staff review</h2>
        </div>
        <TierGrid />
      </section>
      <section className="card watch-card">
        <h2>See it on a sample application</h2>
        <div className="run-actions">
          <button className="secondary-button" onClick={() => onWatch(false)}>
            View progress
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
