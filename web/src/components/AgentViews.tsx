'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Lock, Play, Presentation, ShieldCheck, X } from 'lucide-react'
import { AGENTS, GATE_RULES, GRID_ROWS, TIERS, buildRun, seqSVG, systemSVG } from '../agents'
import type { CaseState } from '../agents'

function Legend() {
  return (
    <div className="seq-legend">
      <span>
        <i className="lg agent" />
        Agent (model)
      </span>
      <span>
        <i className="lg harness" />
        Harness code (no model)
      </span>
      <span>
        <i className="lg person" />A person
      </span>
      <span>
        <i className="lg bad" />
        Something the gate will stop
      </span>
    </div>
  )
}

/** Agent run tab: the DEMO-0248 message sequence, with replay and a present mode. */
export function AgentRun({
  state,
  presentOnLoad,
  onPresentHandled,
}: {
  state: CaseState
  presentOnLoad?: boolean
  onPresentHandled?: () => void
}) {
  const steps = useMemo(() => buildRun(state), [state])
  const [upto, setUpto] = useState(steps.length)
  const [present, setPresent] = useState(false)
  const [zoom, setZoom] = useState(1)
  const timer = useRef<number | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const { W, html } = useMemo(() => seqSVG(steps, upto), [steps, upto])

  useEffect(() => {
    setUpto(steps.length)
  }, [steps.length])

  const stop = () => {
    if (timer.current) window.clearInterval(timer.current)
    timer.current = null
  }
  const replay = () => {
    stop()
    let i = 0
    setUpto(0)
    timer.current = window.setInterval(() => {
      i += 1
      setUpto(i)
      if (i >= steps.length) stop()
    }, 900)
  }
  const startPresent = () => {
    stop()
    setZoom(Math.max(1, Math.min(1.7, (window.innerWidth - 48) / W)))
    setUpto(0)
    setPresent(true)
  }
  const endPresent = () => {
    setPresent(false)
    setUpto(steps.length)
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
    if (!present) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        setUpto((n) => Math.min(steps.length, n + 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setUpto((n) => Math.max(0, n - 1))
      } else if (e.key === 'Escape') endPresent()
    }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('presenting')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('presenting')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [present, steps.length])

  // In present mode, keep the newest message in view.
  useEffect(() => {
    if (!present || !wrap.current) return
    const last = [...wrap.current.querySelectorAll(`.sq-msg[data-step="${upto - 1}"]`)].pop()
    last?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [present, upto])

  const current = steps[upto - 1]
  const diagram = (
    <div className="seq-wrap" ref={wrap}>
      <div
        className="seq-inner"
        style={{ width: W, zoom: present ? zoom : undefined }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )

  if (present)
    return (
      <div className="present-overlay" role="dialog" aria-modal="true" aria-label="Agent run, present mode">
        {diagram}
        <div className="caption-bar" aria-live="polite">
          <button className="cap-btn" aria-label="Previous step" onClick={() => setUpto((n) => Math.max(0, n - 1))}>
            <ChevronLeft size={20} />
          </button>
          <div className="cap-body">
            <b>{current ? `${upto}. ${current.title}` : 'Ready'}</b>
            <p>
              {current
                ? current.narr
                : 'DEMO-0248, 1842 Beechview Avenue: Residential deck. Press the right arrow to start.'}
            </p>
          </div>
          <span className="cap-step">
            {upto} / {steps.length}
          </span>
          <button className="cap-btn gold" aria-label="Next step" onClick={() => setUpto((n) => Math.min(steps.length, n + 1))}>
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
    <section className="card agent-run-card">
      <div className="section-title">
        <div>
          <div className="eyebrow">Agent run · DEMO-0248</div>
          <h2>How the agents handled this application</h2>
          <p>
            Each arrow is a handoff or a tool call. The orchestrator and the policy gate are plain
            code; the agents are models with a fixed tool list. The run follows this case as you
            work it in Intake Review.
          </p>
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
      {diagram}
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

/** "How the agents work" page. */
export function AgentsPage({ onWatch }: { onWatch: (present: boolean) => void }) {
  const svg = useMemo(() => systemSVG(), [])
  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">PLI workspace · System</div>
        <h1>How the agents work</h1>
        <p>
          A team of narrow agents, each with its own short tool list, run by an orchestrator inside
          a harness. A fixed-rule gate decides when a technician must step in. No agent can approve
          or issue.
        </p>
      </div>
      <section className="card agents-map">
        <div className="sys-wrap" dangerouslySetInnerHTML={{ __html: svg }} />
      </section>
      <div className="agents-grid">
        <section className="card agents-parts">
          <div className="section-title">
            <h2>Who does what</h2>
          </div>
          <div className="parts-table" role="table" aria-label="Agents, what they run on, and their tools">
            <div className="parts-row parts-head" role="row">
              <span role="columnheader">Part</span>
              <span role="columnheader">Job</span>
              <span role="columnheader">Tools</span>
            </div>
            {['orch', 'reader', 'sorter', 'checker', 'gate', 'drafter', 'staff'].map((k) => {
              const A = AGENTS[k]
              return (
                <div className="parts-row" role="row" key={k}>
                  <span role="cell">
                    <strong>{A.name}</strong>
                    <small className={`kind k-${A.kind}`}>{A.sub}</small>
                  </span>
                  <span role="cell">{A.job}</span>
                  <span role="cell" className="mono">
                    {(A.tools || []).map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </span>
                </div>
              )
            })}
            <div className="parts-row blocked" role="row">
              <span role="cell" className="mono">
                <Lock size={14} />
                approve_permit()
              </span>
              <span role="cell">Not given to any agent. Approving or issuing is always a person.</span>
              <span role="cell" />
            </div>
          </div>
        </section>
        <div className="agents-side">
          <section className="card">
            <div className="section-title">
              <div>
                <div className="eyebrow">Policy gate</div>
                <h2>Agents continue alone only if all three pass</h2>
              </div>
            </div>
            <ol className="gate-rules">
              {GATE_RULES.map((r, i) => (
                <li key={r}>
                  <span>{i + 1}</span>
                  {r}
                </li>
              ))}
            </ol>
            <div className="no-action">
              <ShieldCheck size={14} />
              Fixed rules, not a model, make this call.
            </div>
          </section>
          <section className="card">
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
        </div>
      </div>
      <section className="card watch-card">
        <div>
          <div className="eyebrow">See it on a case</div>
          <h2>Watch DEMO-0248 go through</h2>
          <p>
            A Residential deck with a missing site-plan distance and an unreadable ledger scan. It
            stops at the gate and goes to a technician.
          </p>
        </div>
        <div className="run-actions">
          <button className="secondary-button" onClick={() => onWatch(false)}>
            Open agent run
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
