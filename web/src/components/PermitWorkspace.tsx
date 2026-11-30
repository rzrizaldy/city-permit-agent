'use client'

import { useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Folder,
  LayoutGrid,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Upload,
  Workflow,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { iconSize } from './icon-size'
import { JourneyNav, StageWorkspace } from './PermitJourney'
import { AgentRun, AgentsPage } from './AgentViews'
import {
  canPrepareApplicantRequest,
  getIntakeRecommendation,
  getLedgerFindingStatus,
} from '../workflow'

const icons = {
  grid: LayoutGrid,
  folder: Folder,
  book: BookOpen,
  chevron: ChevronRight,
  arrow: ArrowRight,
  check: Check,
  clock: Clock,
  file: FileText,
  upload: Upload,
  external: ExternalLink,
  close: X,
  search: Search,
  plus: Plus,
  help: CircleHelp,
  shield: ShieldCheck,
  message: MessageSquare,
  download: Download,
  alert: CircleAlert,
  agents: Workflow,
} satisfies Record<string, LucideIcon>

type IconName = keyof typeof icons

function Icon({
  name,
  size = 16,
  className,
}: {
  name: IconName
  size?: number
  className?: string
}) {
  const Glyph = icons[name]
  return <Glyph size={iconSize(size)} strokeWidth={1.75} className={className} aria-hidden="true" />
}

const initialDocuments = [
  {
    name: 'Residential permit application',
    file: 'Deck_application_v1.pdf',
    meta: 'Application · 3 pages',
    tag: 'Initial',
    date: 'Jun 10, 2025',
    content:
      'TEST PACKET — NOT A CITY RECORD\n\nPage 1 — Property\n1842 Beechview Avenue, Pittsburgh, PA\nOne-family dwelling\n\nPage 2 — Proposed work\nConstruct an uncovered 12′ × 16′ rear deck, 30 inches above finished grade.\n\nPage 3 — Applicant certification\nSigned and dated June 10, 2025.',
  },
  {
    name: 'Deck plan and elevation',
    file: 'Deck_plan_A1-A2.pdf',
    meta: 'Drawing set · 2 sheets',
    tag: '',
    date: 'Jun 10, 2025',
    content:
      'TEST DRAWING TRANSCRIPT — NOT A CITY RECORD\n\nSheet A1 — Deck plan\nUncovered rear deck: 12′ × 16′.\nDeck location shown at rear of dwelling.\n\nSheet A2 — Elevation\nDeck surface: 30 inches above finished grade.\nNo roof shown.',
  },
  {
    name: 'Site plan',
    file: 'Site_plan_v1.pdf',
    meta: 'Site plan · 1 page',
    tag: 'Missing detail',
    date: 'Jun 10, 2025',
    content:
      'TEST SITE PLAN TRANSCRIPT — NOT A CITY RECORD\n\nPage 1\nExisting dwelling and proposed 12′ × 16′ rear deck are labeled.\nSide property lines are shown.\n\nREVIEW OBSERVATION\nThe distance from the proposed deck to the rear property line is not shown.',
  },
  {
    name: 'Ledger attachment detail',
    file: 'Ledger_detail_scan.pdf',
    meta: 'Attachment detail · 1 sheet',
    tag: 'Unreadable',
    date: 'Jun 10, 2025',
    content:
      'TEST ATTACHMENT — NOT A CITY RECORD\n\nThe uploaded sheet is present, but its labels and dimensions are not legible at review size.\n\nSTAFF REVIEW REQUIRED\nDo not infer what the detail contains. A technician must inspect the original attachment before deciding whether to request a replacement.',
  },
]

const correctedDocuments = [
  initialDocuments[0],
  initialDocuments[1],
  {
    name: 'Corrected site plan',
    file: 'Site_plan_v2.pdf',
    meta: 'Site plan · 1 page',
    tag: 'Corrected',
    date: 'Jun 14, 2025',
    content:
      'CORRECTED TEST SITE PLAN — NOT A CITY RECORD\n\nPage 1\nExisting dwelling and proposed 12′ × 16′ rear deck are labeled.\nSide and rear property lines are shown.\nRear deck edge to rear property line: 22′-0″.',
  },
  {
    name: 'Corrected ledger attachment detail',
    file: 'Ledger_detail_v2.pdf',
    meta: 'Attachment detail · 1 sheet',
    tag: 'Readable replacement',
    date: 'Jun 14, 2025',
    content:
      'CORRECTED TEST ATTACHMENT — NOT A CITY RECORD\n\nSheet D1 — Ledger attachment detail\nLabels, fastener spacing, dimensions, and material notes are legible.\n\nThis demo records readability only. It does not evaluate structural compliance.',
  },
]

const testRequirements = {
  application:
    'Demo requirement T-01 · Signed application identifies the property and proposed work.',
  plan: 'Demo requirement T-02 · Plan identifies the deck location and dimensions.',
  site: 'Demo requirement T-03 · Site plan shows property lines and the deck-to-property-line distance.',
  readable: 'Demo requirement T-04 · Submitted sheets must be readable enough for staff review.',
}

const initialReviewItems = [
  {
    title: 'Application identifies scope',
    detail: 'Signed application identifies the property and an uncovered 12′ × 16′ rear deck.',
    status: 'Found',
    source: 'Deck_application_v1.pdf, pp. 1–3',
    doc: 0,
    requirement: testRequirements.application,
  },
  {
    title: 'Plan identifies deck location and dimensions',
    detail: 'Rear location and 12′ × 16′ dimensions appear on sheet A1.',
    status: 'Found',
    source: 'Deck_plan_A1-A2.pdf, sheet A1',
    doc: 1,
    requirement: testRequirements.plan,
  },
  {
    title: 'Rear property-line distance not shown',
    detail: 'The site plan does not show the distance from the deck to the rear property line.',
    status: 'Missing',
    source: 'Site_plan_v1.pdf, p. 1',
    doc: 2,
    requirement: testRequirements.site,
  },
  {
    title: 'Ledger attachment can’t be read',
    detail: 'The attachment is present, but labels and dimensions cannot be read.',
    status: 'Needs staff review',
    source: 'Ledger_detail_scan.pdf, sheet D1',
    doc: 3,
    requirement: testRequirements.readable,
  },
]

const correctedReviewItems = initialReviewItems.map((item, index) =>
  index === 2
    ? {
        ...item,
        title: 'Rear property-line distance resolved',
        detail: 'Corrected site plan shows a 22′-0″ rear property-line distance.',
        status: 'Found',
        source: 'Site_plan_v2.pdf, p. 1',
      }
    : index === 3
      ? {
          ...item,
          title: 'Readable ledger replacement supplied',
          detail:
            'Replacement sheet is readable; structural compliance remains for technical review.',
          status: 'Found',
          source: 'Ledger_detail_v2.pdf, sheet D1',
        }
      : item,
)

export default function App() {
  const [stage, setStage] = useState(0)
  const startParams =
    typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search)
  const [tab, setTab] = useState(startParams.get('present') === '1' ? 'Agent board' : 'Intake Review')
  const [view, setView] = useState(startParams.get('view') === 'agents' ? 'agents' : 'workspace')
  const [presentRequest, setPresentRequest] = useState(startParams.get('present') === '1')
  const [modal, setModal] = useState<'sources' | 'review' | 'help' | 'status' | null>(null)
  const [selectedDoc, setSelectedDoc] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [extraDocs, setExtraDocs] = useState<typeof initialDocuments>([])
  const [confirmed, setConfirmed] = useState(false)
  const [note, setNote] = useState('')
  const [savedNote, setSavedNote] = useState('')
  const [submission, setSubmission] = useState<'initial' | 'corrected'>('initial')
  const [unreadableReviewed, setUnreadableReviewed] = useState(false)
  const [requestDrafted, setRequestDrafted] = useState(false)
  const uploadRef = useRef<HTMLInputElement>(null)
  const scenarioDocuments = submission === 'corrected' ? correctedDocuments : initialDocuments
  const reviewItems = submission === 'corrected' ? correctedReviewItems : initialReviewItems
  const allDocs = [...scenarioDocuments, ...extraDocs]
  const recommendation = getIntakeRecommendation(reviewItems.map((item) => item.status))
  const canDraftRequest = canPrepareApplicantRequest({
    hasCitedMissingItem: reviewItems.some(
      (item) => item.status === 'Missing' && item.requirement.length > 0,
    ),
    unreadableReviewed,
  })
  const toast = (text: string) => {
    setNotice(text)
    window.setTimeout(() => setNotice(''), 4500)
  }
  const download = (name: string, content: string) => {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }
  const resetDemo = () => {
    setSubmission('initial')
    setUnreadableReviewed(false)
    setRequestDrafted(false)
    setSelectedDoc(null)
    setExtraDocs([])
    setTab('Intake Review')
    toast('Sample case reset to the original packet. Applicant drafting is blocked again.')
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault()
            setView('workspace')
          }}
        >
          <div className="city-mark">
            <span />
            <span />
            <span />
            <i />
          </div>
          <div>
            PITTSBURGH<span>PERMIT INTAKE</span>
          </div>
        </a>
        <div className="workspace-label">
          PLI workspace <span>Pilot</span>
        </div>
        <nav>
          <button
            className={view === 'workspace' ? 'nav-item active' : 'nav-item'}
            onClick={() => setView('workspace')}
          >
            <Icon name="folder" />
            Application review<span className="nav-count">1</span>
          </button>
          <button
            className={view === 'agents' ? 'nav-item active' : 'nav-item'}
            onClick={() => setView('agents')}
          >
            <Icon name="agents" />
            How the agents work
          </button>
          <button
            className={view === 'library' ? 'nav-item active' : 'nav-item'}
            onClick={() => setView('library')}
          >
            <Icon name="book" />
            Requirements library
            <Icon name="external" size={13} />
          </button>
        </nav>
        <div className="sidebar-case">
          <div className="eyebrow">Current application</div>
          <button
            onClick={() => {
              setView('workspace')
              setStage(0)
              setTab('Intake Review')
            }}
          >
            <span className="case-dot" />
            <span>
              1842 Beechview Avenue<small>DEMO-0248 · Residential deck</small>
            </span>
          </button>
        </div>
        <div className="sidebar-bottom">
          <div className="pilot-note">
            <Icon name="shield" size={19} />
            <div>
              Built to support your judgment.
              <p>All findings and routing remain subject to technician confirmation.</p>
            </div>
          </div>
          <button className="help-button" onClick={() => setModal('help')}>
            <Icon name="help" />
            Help & pilot information
          </button>
          <div className="profile">
            <div className="avatar">AT</div>
            <div>
              Application technician<small>Permits, Licenses & Inspections</small>
            </div>
            <span className="online-dot" />
          </div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            {view === 'workspace' ? (
              <>
                <span>Applications</span>
                <Icon name="chevron" size={13} />
                <span>Residential decks</span>
                <Icon name="chevron" size={13} />
                <strong>DEMO-0248</strong>
              </>
            ) : (
              <>
                <span>PLI workspace</span>
                <Icon name="chevron" size={13} />
                <strong>{view === 'agents' ? 'How the agents work' : 'Requirements library'}</strong>
              </>
            )}
          </div>
          <div className="topbar-right">
            <span className="demo-pill">Demo workspace</span>
            <button className="icon-button" aria-label="Help" onClick={() => setModal('help')}>
              <Icon name="help" />
            </button>
          </div>
        </header>
        <main>
          {view === 'agents' && (
            <AgentsPage
              onWatch={(present) => {
                setView('workspace')
                setStage(0)
                setTab('Agent board')
                setPresentRequest(present)
                window.scrollTo(0, 0)
              }}
            />
          )}
          {view === 'library' && (
            <>
              <div className="page-heading">
                <div className="eyebrow">Reference desk</div>
                <h1>Requirements library</h1>
                <p>Official sources come first. Applicability is confirmed by a technician.</p>
              </div>
              <section className="card library-card">
                <div className="section-title">
                  <Icon name="book" />
                  <h2>City of Pittsburgh resources</h2>
                </div>
                <p>
                  No verified deck-specific requirements or case-specific OneStopPGH checklist are
                  connected to this demo. Do not treat the evidence inventory as a permit compliance
                  checklist.
                </p>
                <a
                  className="primary-button inline-button"
                  href="https://www.pittsburghpa.gov/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Visit the official City website
                  <Icon name="external" size={15} />
                </a>
                <div className="source-warning">
                  Staff verification needed: locate the current PLI residential deck requirements
                  and the application’s OneStopPGH checklist before determining completeness or
                  routing.
                </div>
              </section>
            </>
          )}
          <div hidden={view !== 'workspace'}>
            <div className="page-heading">
              <div className="heading-top">
                <div className="eyebrow">Residential deck · Ready-Check workspace</div>
                <span className="case-type">
                  <span />
                  Resubmission
                </span>
              </div>
              <div className="title-line">
                <h1>1842 Beechview Avenue</h1>
                <div className="header-actions">
                  <button className="secondary-button" onClick={() => setModal('status')}>
                    <Icon name="clock" size={15} />
                    Case status
                  </button>
                </div>
              </div>
              <div className="case-meta">
                <span>DEMO-0248</span>
                <i />
                One-family dwelling
                <i />
                Residential building permit
                <span className="meta-last">
                  <Icon name="clock" size={14} />
                  {submission === 'corrected'
                    ? 'Corrected packet · Jun 14, 2025'
                    : 'Initial packet · Jun 10, 2025'}
                </span>
              </div>
            </div>
            <div className="demo-banner">
              <Icon name="help" size={15} />
              <span>
                Ready-Check organizes permit evidence, identifies issues with citations, and
                prepares staff-confirmed next steps. This fictional case is not a live City record.
              </span>
            </div>
            <JourneyNav
              stage={stage}
              onChange={(next) => {
                setStage(next)
                setTab('Intake Review')
              }}
            />
            <div className="submit-workspace" hidden={stage !== 0}>
              <div className="tabs">
                <div>
                  {['Intake Review', 'Agent board', 'Documents', 'Submission history'].map((t) => (
                    <button
                      key={t}
                      className={tab === t ? 'tab active' : 'tab'}
                      onClick={() => setTab(t)}
                    >
                      {t}
                      {t === 'Documents' && <span>{allDocs.length}</span>}
                      {t === 'Submission history' && <span>2</span>}
                    </button>
                  ))}
                </div>
                <span className="private-label">
                  <Icon name="shield" size={13} />
                  Technician workspace
                </span>
              </div>
              {tab === 'Intake Review' && (
                <>
                  <section className="card scenario-card" aria-label="Ready-Check workflow">
                    <div className="scenario-steps">
                      <span
                        className={
                          submission === 'initial' ? 'scenario-step active' : 'scenario-step done'
                        }
                      >
                        <b>1</b> Review evidence
                      </span>
                      <span
                        className={
                          submission === 'corrected'
                            ? 'scenario-step done'
                            : unreadableReviewed
                              ? 'scenario-step active'
                              : 'scenario-step'
                        }
                      >
                        <b>2</b> Resolve issues
                      </span>
                      <span
                        className={
                          submission === 'corrected' ? 'scenario-step active' : 'scenario-step'
                        }
                      >
                        <b>3</b> Prepare handoff
                      </span>
                    </div>
                    <p>
                      Staff stays in control. T-01–T-04 are demo requirements, not City policy, and
                      nothing is sent or routed automatically.
                    </p>
                  </section>
                  <section
                    className={`priority-findings ${submission === 'corrected' ? 'resolved' : ''}`}
                    aria-labelledby="priority-findings-title"
                  >
                    <div className="priority-findings-heading">
                      <div>
                        <span className="eyebrow">
                          {submission === 'corrected' ? 'Outcome' : 'What needs attention'}
                        </span>
                        <h2 id="priority-findings-title">
                          {submission === 'corrected'
                            ? 'Both intake findings are resolved'
                            : 'Two findings need action before intake'}
                        </h2>
                      </div>
                      <span
                        className={`priority-count ${submission === 'corrected' ? 'resolved' : ''}`}
                      >
                        {submission === 'corrected' ? '2 resolved' : '2 open'}
                      </span>
                    </div>
                    <div className="check-meter">
                      <div className="check-meter-bar" aria-hidden="true">
                        {reviewItems.map((item) => (
                          <span
                            key={item.title}
                            className={
                              item.status === 'Found'
                                ? 'passed'
                                : item.status === 'Missing'
                                  ? 'missing'
                                  : 'review'
                            }
                          />
                        ))}
                      </div>
                      <span className="check-meter-label">
                        <strong>
                          {reviewItems.filter((item) => item.status === 'Found').length} of 4
                        </strong>{' '}
                        checks passed
                      </span>
                      <span className="legend-note">Demo requirements · not City policy</span>
                      <button className="text-button" onClick={() => setModal('sources')}>
                        Requirement notes
                        <Icon name="external" size={13} />
                      </button>
                    </div>
                    <div className="priority-finding-grid">
                      {reviewItems.slice(2).map((item, index) => {
                        const isResolved = item.status === 'Found'
                        const isMissing = index === 0 && !isResolved
                        const ledgerStatus = getLedgerFindingStatus({
                          corrected: submission === 'corrected',
                          unreadableReviewed,
                        })
                        const tone = isResolved ? 'resolved' : isMissing ? 'missing' : 'unreadable'
                        const badge = isResolved
                          ? 'Resolved'
                          : isMissing
                            ? 'Missing'
                            : unreadableReviewed
                              ? 'Replacement required'
                              : 'Unreadable'
                        const nextStep = isResolved
                          ? 'None — evidence now meets the requirement.'
                          : isMissing
                            ? 'Request a corrected site plan from the applicant.'
                            : unreadableReviewed
                              ? 'Request a readable replacement sheet.'
                              : 'Staff reviews the original before contacting the applicant.'
                        const [requirementId, ...requirementText] = item.requirement
                          .replace('Demo requirement ', '')
                          .split(' · ')
                        return (
                          <article
                            className={`priority-finding ${tone}`}
                            key={item.title}
                            aria-label={`${item.title}: ${isMissing || isResolved ? badge : ledgerStatus}`}
                          >
                            <div className="priority-finding-top">
                              <span className={`finding-badge ${tone}`}>
                                <Icon
                                  name={isResolved ? 'check' : isMissing ? 'alert' : 'clock'}
                                  size={12}
                                />
                                {badge}
                              </span>
                              <span className="finding-id">{requirementId}</span>
                            </div>
                            <h3>{item.title}</h3>
                            <p>{item.detail}</p>
                            <dl className="finding-meta">
                              <div>
                                <dt>Evidence</dt>
                                <dd>
                                  <button onClick={() => setSelectedDoc(item.doc)}>
                                    <Icon name="file" size={13} />
                                    {item.source}
                                    <Icon name="external" size={11} />
                                  </button>
                                </dd>
                              </div>
                              <div>
                                <dt>Requirement</dt>
                                <dd>{requirementText.join(' · ')}</dd>
                              </div>
                              <div className="finding-next">
                                <dt>Next step</dt>
                                <dd>{nextStep}</dd>
                              </div>
                            </dl>
                          </article>
                        )
                      })}
                    </div>
                  </section>
                  <div className="review-layout">
                    <div className="review-main">
                      <section
                        className={`recommendation ${submission === 'corrected' ? 'ready' : ''}`}
                      >
                        <div className="recommendation-icon">
                          <Icon name={submission === 'corrected' ? 'check' : 'clock'} size={22} />
                        </div>
                        <div>
                          <div className="eyebrow">Reviewer recommendation</div>
                          <div className="recommendation-result">
                            <h2>{recommendation}</h2>
                            {submission === 'corrected' && (
                              <span className="checks-passed-badge">
                                <Icon name="check" size={13} />4 of 4 demo checks passed
                              </span>
                            )}
                          </div>
                          <p>
                            {submission === 'corrected'
                              ? 'The corrected test packet addresses the cited missing detail and replaces the unreadable attachment. Technical and official City review still remain.'
                              : 'One required site-plan detail is missing and one attachment is unreadable. Staff must inspect the unreadable original before drafting a focused request.'}
                          </p>
                          <span className="small-label">
                            Recommendation only · not an approval, routing action, or City status
                          </span>
                          {submission === 'corrected' && (
                            <div className="next-reviewer">
                              <span>Suggested next reviewer</span>
                              <strong>Residential building plans examiner (demo)</strong>
                              <small>Approval and denial remain with authorized staff.</small>
                            </div>
                          )}
                        </div>
                      </section>
                      {submission === 'initial' ? (
                        <section className="card review-gate-card">
                          <div className="section-title">
                            <div>
                              <div className="eyebrow">Staff gate</div>
                              <h2>
                                Review the unreadable attachment before contacting the applicant
                              </h2>
                            </div>
                            <Icon name="shield" size={22} />
                          </div>
                          <p>
                            The missing site-plan distance is supported by T-03. The attachment
                            issue must remain a staff-review item until the original is inspected;
                            presence alone does not prove the required detail is absent.
                          </p>
                          <button className="text-button" onClick={() => setSelectedDoc(3)}>
                            Open unreadable attachment evidence
                            <Icon name="external" size={13} />
                          </button>
                          <button
                            className={`${unreadableReviewed ? 'secondary-button' : 'primary-button'} staff-review-button`}
                            onClick={() => {
                              setUnreadableReviewed((reviewed) => !reviewed)
                              setRequestDrafted(false)
                            }}
                          >
                            <Icon name={unreadableReviewed ? 'check' : 'clock'} size={15} />
                            {unreadableReviewed
                              ? 'Review of unreadable original confirmed'
                              : 'Confirm review of unreadable original'}
                          </button>
                          <p className="staff-review-caption">
                            Confirms that staff inspected the original and determined a readable
                            replacement should be requested. This records demo judgment only.
                          </p>
                          <button
                            className="primary-button"
                            disabled={!canDraftRequest}
                            onClick={() => {
                              setRequestDrafted(true)
                              toast('Applicant request drafted for review. Nothing was sent.')
                            }}
                          >
                            <Icon name="message" size={15} />
                            Prepare applicant request
                          </button>
                          {!unreadableReviewed && (
                            <div className="gate-warning">
                              <strong>Draft blocked:</strong> staff has not confirmed review of the
                              unreadable original.
                            </div>
                          )}
                          {unreadableReviewed && !requestDrafted && (
                            <div className="gate-ready">
                              <Icon name="check" size={14} />
                              <span>
                                Staff review recorded. The ledger finding remains unresolved until a
                                readable replacement is loaded.
                              </span>
                            </div>
                          )}
                          {requestDrafted && (
                            <div className="request-preview">
                              <div className="draft-only-banner">
                                <Icon name="message" size={16} />
                                <div>
                                  <strong>Draft only · Not sent</strong>
                                  <span>
                                    Technician review required before any applicant contact
                                  </span>
                                </div>
                              </div>
                              <ol className="draft-request-list">
                                <li>
                                  <span>1</span>
                                  <div>
                                    <strong>Show the rear property-line distance</strong>
                                    <p>
                                      Provide a corrected site plan showing the distance from the
                                      proposed deck to the rear property line.
                                    </p>
                                    <small>Demo requirement T-03</small>
                                  </div>
                                </li>
                                <li>
                                  <span>2</span>
                                  <div>
                                    <strong>Replace the unreadable ledger attachment</strong>
                                    <p>
                                      Provide a readable replacement for Ledger_detail_scan.pdf,
                                      sheet D1.
                                    </p>
                                    <small>Demo requirement T-04</small>
                                  </div>
                                </li>
                              </ol>
                              <button
                                className="primary-button load-corrected-button"
                                onClick={() => {
                                  setSubmission('corrected')
                                  setRequestDrafted(false)
                                  setSelectedDoc(null)
                                  toast(
                                    'Corrected test submission loaded. No City record was changed.',
                                  )
                                }}
                              >
                                Load corrected submission
                                <Icon name="arrow" size={14} />
                              </button>
                            </div>
                          )}
                        </section>
                      ) : (
                        <section className="card corrected-summary-card">
                          <div className="section-title">
                            <div>
                              <div className="eyebrow">Short intake summary</div>
                              <h2>Correction review complete</h2>
                            </div>
                          </div>
                          <p>
                            Test case DEMO-0248 proposes an uncovered 12′ × 16′ rear deck at a
                            one-family dwelling. The corrected site plan shows a 22′-0″ rear
                            property-line distance, and the replacement ledger detail is readable.
                            The four test intake requirements are evidenced. Recommend
                            technician-confirmed intake and handoff to Residential building plans
                            examiner (demo). Official zoning, code, approval, denial, and routing
                            decisions remain with authorized staff.
                          </p>
                        </section>
                      )}
                    </div>
                    <aside className="context-column">
                      <section className="card packet-card">
                        <div className="section-title">
                          <h2>
                            {submission === 'corrected' ? 'Corrected packet' : 'Initial packet'}
                          </h2>
                          <span className="count-pill">{allDocs.length}</span>
                        </div>
                        <div className="packet-subtitle">
                          {submission === 'corrected'
                            ? 'Received Jun 14, 2025'
                            : 'Received Jun 10, 2025'}
                        </div>
                        {allDocs.map((doc, index) => (
                          <button
                            className="document-item"
                            key={doc.file + index}
                            onClick={() => setSelectedDoc(index)}
                          >
                            <div
                              className={`document-icon ${doc.tag === 'Unreadable' ? 'gray' : ''}`}
                            >
                              <Icon name="file" size={19} />
                              <span>PDF</span>
                            </div>
                            <div>
                              <strong>{doc.name}</strong>
                              <small>{doc.meta}</small>
                              {doc.tag && (
                                <span
                                  className={`doc-tag ${doc.tag === 'Unreadable' ? 'previous' : ''}`}
                                >
                                  {doc.tag}
                                </span>
                              )}
                            </div>
                            <Icon name="chevron" size={13} />
                          </button>
                        ))}
                      </section>
                      <section className="card next-step-card">
                        <div className="eyebrow">Current action</div>
                        <h2>
                          {submission === 'corrected'
                            ? 'Recommendation prepared.'
                            : unreadableReviewed
                              ? 'Staff review recorded.'
                              : 'Applicant contact blocked.'}
                        </h2>
                        <p>
                          {submission === 'corrected'
                            ? 'The short summary cites the corrected evidence and limits the recommendation.'
                            : unreadableReviewed
                              ? 'A focused draft may now request the missing detail and readable replacement.'
                              : 'Inspect the unreadable original before preparing any applicant request.'}
                        </p>
                        <div className="no-action">
                          <Icon name="shield" size={12} />
                          Nothing is sent or routed automatically.
                        </div>
                      </section>
                      <details className="card workspace-tools">
                        <summary>
                          Workspace tools
                          <Icon name="chevron" size={16} />
                        </summary>
                        <p>Download the current result or restart the fictional case.</p>
                        <div>
                          <button
                            className="secondary-button"
                            onClick={() =>
                              download(
                                'DEMO-0248-intake-summary.txt',
                                `DEMO ONLY — NOT AN OFFICIAL CITY RECORD\n\nReviewer recommendation: ${submission === 'corrected' ? 'Ready for technician-confirmed intake.' : 'Hold applicant message for staff review.'}\n${submission === 'corrected' ? 'Suggested next reviewer: Residential building plans examiner (demo).\n' : ''}\n${reviewItems.map((item) => `${item.title}: ${item.status}\n${item.detail}\nEvidence: ${item.source}\nRequirement: ${item.requirement}`).join('\n\n')}\n\n${submission === 'corrected' ? 'Verified: Site_plan_v2.pdf, p. 1 shows a 22′-0″ rear property-line distance; Ledger_detail_v2.pdf, sheet D1 is readable; demo requirements T-01 through T-04 have cited evidence. Approval and denial remain with authorized staff. Official zoning, code, and routing review remain outside this demo.' : 'The missing site-plan detail is cited to demo requirement T-03. Staff must inspect the unreadable attachment before preparing an applicant request under demo requirement T-04.'}`,
                              )
                            }
                          >
                            <Icon name="download" size={15} />
                            Download summary
                          </button>
                          <button className="secondary-button" onClick={resetDemo}>
                            <Icon name="clock" size={14} />
                            Reset sample case
                          </button>
                        </div>
                      </details>
                    </aside>
                  </div>
                </>
              )}
              {tab === 'Agent board' && (
                <AgentRun
                  state={{ corrected: submission === 'corrected', unreadableReviewed, requestDrafted }}
                  presentOnLoad={presentRequest}
                  onPresentHandled={() => setPresentRequest(false)}
                />
              )}
              {tab === 'Documents' && (
                <section className="card documents-panel">
                  <div className="section-title">
                    <div>
                      <h2>Submission documents</h2>
                      <p>Inspect evidence before making an intake finding.</p>
                    </div>
                    <button className="primary-button" onClick={() => uploadRef.current?.click()}>
                      <Icon name="plus" size={16} />
                      Add document
                    </button>
                  </div>
                  <label className="search-box">
                    <Icon name="search" size={17} />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search document names"
                    />
                  </label>
                  <div className="document-table-head">
                    <span>Document</span>
                    <span>Added</span>
                    <span />
                  </div>
                  {allDocs
                    .map((doc, i) => ({ doc, i }))
                    .filter(({ doc }) =>
                      `${doc.name} ${doc.file}`.toLowerCase().includes(search.toLowerCase()),
                    )
                    .map(({ doc, i }) => (
                      <button
                        className="document-table-row"
                        key={i}
                        onClick={() => setSelectedDoc(i)}
                      >
                        <div>
                          <Icon name="file" size={22} />
                          <span>
                            <strong>{doc.name}</strong>
                            <small>
                              {doc.file} · {doc.meta}
                            </small>
                          </span>
                        </div>
                        <span>{doc.date}</span>
                        <Icon name="chevron" size={16} />
                      </button>
                    ))}
                  {!allDocs.some((d) =>
                    `${d.name} ${d.file}`.toLowerCase().includes(search.toLowerCase()),
                  ) && <p className="empty-state">No documents match “{search}”.</p>}
                  <div className="source-warning">
                    These are illustrative text extracts, not actual uploaded PDFs. The scenario
                    switches from the initial packet to its corrected replacement set. Added files
                    stay in this browser session and do not change the test findings.
                  </div>
                </section>
              )}
              {tab === 'Submission history' && (
                <section className="card history-panel">
                  <div className="section-title">
                    <div>
                      <h2>Submission comparison</h2>
                      <p>Test resubmission · Jun 10 → Jun 14, 2025</p>
                    </div>
                    <span className="status-pill green">2 issues resolved in v2</span>
                  </div>
                  <div className="history-table">
                    <div className="history-row table-label">
                      <span>Request / finding</span>
                      <span>Previous packet</span>
                      <span>Current packet</span>
                    </div>
                    {[
                      {
                        title: 'Rear property-line distance · T-03',
                        old: 'Not shown on Site_plan_v1.pdf, p. 1.',
                        current: '22′-0″ shown on Site_plan_v2.pdf, p. 1.',
                        state: submission === 'corrected' ? 'Resolved' : 'Correction expected',
                      },
                      {
                        title: 'Ledger attachment readability · T-04',
                        old: 'Labels and dimensions unreadable on Ledger_detail_scan.pdf.',
                        current: 'Readable replacement supplied as Ledger_detail_v2.pdf.',
                        state: submission === 'corrected' ? 'Resolved' : 'Staff review first',
                      },
                    ].map((row) => (
                      <div className="history-row" key={row.title}>
                        <strong>{row.title}</strong>
                        <p>{row.old}</p>
                        <div>
                          <p>{row.current}</p>
                          <span
                            className={`status-pill ${row.state === 'Resolved' ? 'green' : 'amber'}`}
                          >
                            {row.state}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="source-warning">
                    The initial missing-item request is supported by T-03. The unreadable attachment
                    is not treated as missing until staff confirms the original cannot be reviewed.
                    No verified live case stage is available.
                  </div>
                  <button
                    className="text-button"
                    onClick={() => {
                      setTab('Intake Review')
                      setSubmission('corrected')
                    }}
                  >
                    Show corrected review
                    <Icon name="arrow" size={15} />
                  </button>
                </section>
              )}
            </div>
            <StageWorkspace
              stage={stage}
              hidden={stage === 0}
              onOpenDocument={setSelectedDoc}
              onSources={() => setModal('sources')}
            />
            <footer>
              <span>
                <span className="footer-dot" />
                Pittsburgh Ready-Check Agent
              </span>
              <span>
                Same five steps. Fewer loops. <i /> Humans still decide.
              </span>
            </footer>
          </div>
        </main>
      </div>
      <input
        ref={uploadRef}
        type="file"
        multiple
        className="hidden-input"
        accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
        onChange={async (e) => {
          const files = Array.from(e.target.files || [])
          const additions = await Promise.all(
            files.map(async (file) => ({
              name: file.name,
              file: file.name,
              meta: `${(file.size / 1024).toFixed(1)} KB · Session upload`,
              tag: 'Not analyzed',
              date: 'This session',
              content:
                file.type.startsWith('text/') || /\.(txt|md)$/i.test(file.name)
                  ? await file.text()
                  : 'DOCUMENT CONTENT NOT ACCESSIBLE IN THIS DEMO\n\nThis file has been added to the session inventory, but its contents have not been read. PDF and image extraction are not connected. A technician must inspect the original file before making any finding. No review statuses have been changed.',
            })),
          )
          setExtraDocs((prev) => [...prev, ...additions])
          e.target.value = ''
          toast(
            `${files.length} document${files.length === 1 ? '' : 's'} added to this session. Findings are unchanged.`,
          )
        }}
      />
      {notice && (
        <div role="status" className="toast">
          <Icon name="check" size={17} />
          {notice}
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            <Icon name="close" size={15} />
          </button>
        </div>
      )}
      {(modal || selectedDoc !== null) && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setModal(null)
            setSelectedDoc(null)
          }}
        >
          <section
            className={`modal ${selectedDoc !== null ? 'document-modal' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <div className="eyebrow">
                  {selectedDoc !== null ? 'Document evidence' : 'Technician workspace'}
                </div>
                <h2 id="modal-title">
                  {selectedDoc !== null
                    ? allDocs[selectedDoc].name
                    : modal === 'sources'
                      ? 'Source notes & limitations'
                      : modal === 'review'
                        ? 'Confirm the next step'
                        : modal === 'status'
                          ? 'Verified case status unavailable'
                          : 'About this pilot'}
                </h2>
              </div>
              <button
                className="icon-button"
                aria-label="Close dialog"
                onClick={() => {
                  setModal(null)
                  setSelectedDoc(null)
                }}
              >
                <Icon name="close" size={20} />
              </button>
            </div>
            {selectedDoc !== null ? (
              <>
                <div className="document-toolbar">
                  <span>
                    <Icon name="file" size={14} />
                    {allDocs[selectedDoc].file}
                  </span>
                  <span>{selectedDoc < 4 ? 'Sample text extract' : 'Session file'}</span>
                </div>
                <pre className="document-content">{allDocs[selectedDoc].content}</pre>
                <div className="source-warning">
                  Evidence extracts are not official City records. No structural safety, approval,
                  or completeness determination has been made.
                </div>
                <button
                  className="secondary-button"
                  onClick={() =>
                    download(
                      `${allDocs[selectedDoc].file}.extract.txt`,
                      allDocs[selectedDoc].content,
                    )
                  }
                >
                  <Icon name="download" size={15} />
                  Download text extract
                </button>
              </>
            ) : modal === 'sources' ? (
              <div className="modal-copy">
                <p>
                  <strong>Document evidence:</strong> All initial files and page references are
                  illustrative sample extracts, available in the document viewer.
                </p>
                <p>
                  <strong>Verified test requirement set:</strong> T-01 requires a signed application
                  identifying the property and work; T-02 requires a plan showing deck location and
                  dimensions; T-03 requires property lines and the deck-to-property-line distance;
                  T-04 requires readable sheets. These four rules are internally consistent and
                  verified for this scenario only.
                </p>
                <p>
                  <strong>City-system limitation:</strong> The test checklist is not City policy.
                  Before production use, staff must replace or map it to the current official
                  application checklist, confirm applicability and jurisdiction, and verify the
                  supported routing workflow.
                </p>
                <a
                  className="text-button"
                  href="https://www.pittsburghpa.gov/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Official City of Pittsburgh website
                  <Icon name="external" size={14} />
                </a>
              </div>
            ) : modal === 'status' ? (
              <div className="modal-copy">
                <p>
                  <strong>Recorded stage:</strong> unavailable. This fictional case is not connected
                  to OneStopPGH or another City case record.
                </p>
                <p>
                  <strong>Outstanding recorded action:</strong> unavailable. The sample packet shows
                  an unresolved height conflict, but it does not establish a live case stage,
                  assignment, or official request.
                </p>
                <p>
                  <strong>Who acts next:</strong> a technician should open the latest official case
                  record and verify its stage, outstanding action, owner, and timestamp before
                  answering a status question.
                </p>
                <div className="source-warning">
                  Exploring a process stage, saving a session note, or completing a local task never
                  changes the permit status.
                </div>
              </div>
            ) : modal === 'review' ? (
              <div className="modal-copy">
                <div className="source-warning">
                  <strong>Technician clarification needed.</strong> Resolve the height conflict,
                  confirm City jurisdiction, and obtain the official checklist. No applicant request
                  or routing action is recommended yet.
                </div>
                <label className="note-label" htmlFor="review-note">
                  Technician note <span>Optional · this session only</span>
                </label>
                <textarea
                  id="review-note"
                  rows={4}
                  placeholder="Record what you checked and what remains to verify…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <p className="muted-small">
                  Saving records a local demo note only. It does not update OneStopPGH, verify a
                  finding, send a message, or route the case.
                </p>
                <button
                  className="primary-button"
                  onClick={() => {
                    setSavedNote(note)
                    setConfirmed(true)
                    setModal(null)
                    toast('Review note saved for this session. No case action taken.')
                  }}
                >
                  <Icon name="check" size={16} />
                  Save review note
                </button>
              </div>
            ) : (
              <div className="modal-copy">
                <p>
                  A five-stage ready-check workspace for proposed residential decks on one- and
                  two-family homes within Pittsburgh city limits: Submit, Review, Contractor,
                  Inspections, and Complete.
                </p>
                <p>
                  This prototype uses a fictional case. It helps organize provided information,
                  unresolved questions, and evidence, but is not connected to City records or an AI
                  document-review service. Contractor checks are staff-recorded observations,
                  inspection-media checks are manual, and close-out follow-ups are drafts only.
                </p>
                <p>
                  Application technicians confirm all findings and routing. Permit decisions and
                  structural safety judgments remain with authorized City staff.
                </p>
                <div className="source-warning">
                  Uploads, checklists, observations, and notes last only for this browser session.
                  Export an intake summary or stage handoff to retain your work. No permit is
                  claimed, inspection booked, notification sent, or case completed by this app.
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
