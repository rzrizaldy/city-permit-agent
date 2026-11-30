'use client'

import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Image from 'next/image'
import { stages, buildCloseoutDraft, canRecordFinding, summarizeShots } from '../workflow'
import type { CloseoutTask } from '../workflow'

function Mark({ type, size = 18 }: { type: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {type === 'document' ? (
        <>
          <path d="M14 3H5v18h14V8l-5-5Z" />
          <path d="M14 3v5h5M8 12h8m-8 4h6" />
        </>
      ) : type === 'comments' ? (
        <>
          <path d="M21 15H8l-5 5V4h18v11Z" />
          <path d="M7 8h10m-10 3h7" />
        </>
      ) : type === 'shield' ? (
        <>
          <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
          <path d="m8 12 3 3 5-6" />
        </>
      ) : type === 'video' ? (
        <>
          <rect x="3" y="5" width="13" height="14" rx="2" />
          <path d="m16 10 5-3v10l-5-3" />
        </>
      ) : type === 'check' ? (
        <path d="m5 12 4 4L19 6" />
      ) : type === 'plus' ? (
        <path d="M12 5v14M5 12h14" />
      ) : type === 'arrow' ? (
        <path d="M4 12h16m-6-6 6 6-6 6" />
      ) : type === 'upload' ? (
        <path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5" />
      ) : type === 'close' ? (
        <path d="m6 6 12 12M6 18 18 6" />
      ) : type === 'download' ? (
        <path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4" />
      ) : (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      )}
    </svg>
  )
}

export function JourneyNav({
  stage,
  onChange,
}: {
  stage: number
  onChange: (stage: number) => void
}) {
  return (
    <details className="journey process-nav" open={stage !== 0 || undefined}>
      <summary>
        <span>
          <strong>Permit process</strong>
          <small>Submit through close-out</small>
        </span>
        <Mark type="arrow" size={15} />
      </summary>
      <div className="journey-caption">
        <span>FROM PACKET TO HANDOFF</span>
        <span>Select a stage to see its staff action and outcome</span>
      </div>
      <nav className="journey-steps" aria-label="Select permit stage">
        {stages.map((item, index) => (
          <button
            key={item.name}
            className={`journey-step ${stage === index ? 'selected' : ''}`}
            aria-pressed={stage === index}
            onClick={() => onChange(index)}
          >
            <span className="journey-number">{String(index + 1).padStart(2, '0')}</span>
            <span>
              <strong>{item.name}</strong>
              <small>{item.action}</small>
            </span>
            <Mark type={stage === index ? item.icon : 'arrow'} size={17} />
          </button>
        ))}
      </nav>
      <div className="journey-footnote">
        <Mark type="shield" size={12} />
        Selecting a stage explores its workspace; it does not advance the permit. Humans still
        decide.
      </div>
    </details>
  )
}

type LocalFile = { id: string; file: File; stage: number; url: string }
type CommentTask = {
  id: string
  title: string
  original: string
  source: string
  evidence: string
  complete: boolean
  sample: boolean
}
type Credential = {
  title: string
  applies: string
  source: string
  evidence: string
  observation: string
  recorded: boolean
}
type Shot = {
  id: string
  title: string
  source: string
  result: string
  timestamp: string
  note: string
}
const initialComments: CommentTask[] = [
  {
    id: 'dimensions',
    title: 'Provide the proposed deck dimensions.',
    original: 'Please provide deck dimensions.',
    source: 'Sample technician note · Jun 6 · Application_v1.pdf, p. 2',
    evidence: 'Deck_plans_A1-A2.pdf, sheet A1: 12′ × 16′.',
    complete: true,
    sample: true,
  },
  {
    id: 'covering',
    title: 'Clarify whether the deck will be covered.',
    original: 'Clarify whether the deck will be covered.',
    source: 'Sample technician note · Jun 6 · Application_v1.pdf, p. 2',
    evidence: 'Application_v2.pdf, p. 2 and sheet A2: uncovered.',
    complete: true,
    sample: true,
  },
  {
    id: 'height',
    title: 'Check existing records for the intended deck height.',
    original: 'New finding, not a prior staff request: height conflict.',
    source: 'Sample application v2, p. 2: 30″ · sample sheet A2: 36″',
    evidence: '',
    complete: false,
    sample: true,
  },
]

function saveText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function StageWorkspace({
  stage,
  hidden,
  onOpenDocument,
  onSources,
}: {
  stage: number
  hidden: boolean
  onOpenDocument: (index: number) => void
  onSources: () => void
}) {
  const [comments, setComments] = useState(initialComments)
  const [showCommentForm, setShowCommentForm] = useState(false)
  const [credentials, setCredentials] = useState<Credential[]>([
    {
      title: 'Contractor license',
      applies: 'Not verified',
      source: '',
      evidence: '',
      observation: '',
      recorded: false,
    },
    {
      title: 'Insurance documentation',
      applies: 'Not verified',
      source: '',
      evidence: '',
      observation: '',
      recorded: false,
    },
    {
      title: 'Tax status',
      applies: 'Not verified',
      source: '',
      evidence: '',
      observation: '',
      recorded: false,
    },
  ])
  const [contractorName, setContractorName] = useState('')
  const [shots, setShots] = useState<Shot[]>([])
  const [closeoutTasks, setCloseoutTasks] = useState<CloseoutTask[]>([])
  const [recipient, setRecipient] = useState<CloseoutTask['owner']>('Applicant')
  const [recordsChecked, setRecordsChecked] = useState(false)
  const [draft, setDraft] = useState('')
  const [files, setFiles] = useState<LocalFile[]>([])
  const [preview, setPreview] = useState<LocalFile | null>(null)
  const [textPreview, setTextPreview] = useState('')
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const fileRefs = useRef<LocalFile[]>([])
  const noticeRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(
    () => () => {
      fileRefs.current.forEach((item) => URL.revokeObjectURL(item.url))
      clearTimeout(noticeRef.current)
    },
    [],
  )
  useEffect(() => {
    if (!preview) return
    let cancelled = false
    setTextPreview('')
    if (preview.file.type.startsWith('text/') || /\.(txt|md)$/i.test(preview.file.name)) {
      preview.file
        .text()
        .then((text) => {
          if (!cancelled) setTextPreview(text)
        })
        .catch(() => {
          if (!cancelled)
            setTextPreview('File could not be read. Inspect the original before making a finding.')
        })
    }
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreview(null)
    }
    window.addEventListener('keydown', close)
    return () => {
      cancelled = true
      window.removeEventListener('keydown', close)
    }
  }, [preview])
  const notify = (text: string) => {
    setMessage(text)
    clearTimeout(noticeRef.current)
    noticeRef.current = setTimeout(() => setMessage(''), 5500)
  }
  const stageFiles = files.filter((item) => item.stage === stage)
  const inspectionVideo = files.find(
    (item) =>
      item.stage === 3 &&
      (item.file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(item.file.name)),
  )
  const openComments = comments.filter((item) => !item.complete)
  const pendingCloseout = closeoutTasks.filter((item) => !item.complete)
  const recipientPending = pendingCloseout.filter((item) => item.owner === recipient)
  const generatedDraft = buildCloseoutDraft(closeoutTasks, recipient)
  const draftCurrent = Boolean(draft && draft === generatedDraft && recordsChecked)
  const stageCopy = [
    { title: '', description: '', next: '' },
    {
      title: 'Turn comments into a focused to-do list.',
      description: 'Staff links each request to revision evidence and produces a clear handoff.',
      next: 'Resolve staff questions before requesting another revision.',
    },
    {
      title: 'Record the credential checks staff completed.',
      description: 'Staff cites the source and evidence, producing a reviewable credential record.',
      next: 'Confirm applicability and authoritative records before any permit claim.',
    },
    {
      title: 'Review whether required inspection evidence is visible.',
      description:
        'Staff checks media against confirmed views and produces an evidence handoff—not an inspection result.',
      next: 'Have an authorized inspector confirm the inspection method and readiness.',
    },
    {
      title: 'Prepare a clear close-out handoff.',
      description: 'Staff records missing documents and owners, then produces a draft follow-up.',
      next: 'Reconcile the official checklist and inspection record before close-out.',
    },
  ][stage]

  function updateCredential(index: number, patch: Partial<Credential>) {
    setCredentials((previous) =>
      previous.map((item, i) => (i === index ? { ...item, ...patch, recorded: false } : item)),
    )
  }
  function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (['original', 'action', 'source'].some((field) => !String(data.get(field) || '').trim())) {
      notify(
        'Enter the original comment, a specific action, and a source. Blank spaces do not establish a finding.',
      )
      return
    }
    setComments((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        original: String(data.get('original')).trim(),
        title: String(data.get('action')).trim(),
        source: String(data.get('source')).trim(),
        evidence: '',
        complete: false,
        sample: false,
      },
    ])
    event.currentTarget.reset()
    setShowCommentForm(false)
    notify('Staff comment added to this session’s to-do list.')
  }
  function exportStage() {
    let content = ''
    if (stage === 1)
      content = comments
        .map(
          (item) =>
            `${item.complete ? 'Resolved' : 'Open'}: ${item.title}\nComment: ${item.original}\nSource: ${item.source}\nRevision evidence: ${item.evidence || 'Not supplied'}`,
        )
        .join('\n\n')
    if (stage === 2)
      content = `Contractor name entered by staff: ${contractorName || 'Not supplied'}\n\n${credentials.map((item) => `${item.title}: ${item.recorded ? 'Staff observation recorded — not independently verified' : 'Needs technician review'}\nApplicability: ${item.applies}\nCity / checklist source: ${item.source || 'Not supplied'}\nRecord evidence: ${item.evidence || 'Not supplied'}\nObservation: ${item.observation || 'None'}`).join('\n\n')}`
    if (stage === 3)
      content = `Media: ${inspectionVideo?.file.name || 'Not supplied'}\n${summarizeShots(shots, Boolean(inspectionVideo))}\n\n${shots.map((item) => `${item.title}: ${item.result}\nProtocol source: ${item.source}\nTimestamp: ${item.timestamp || 'Not entered'}\nObservation: ${item.note || 'None'}`).join('\n\n')}\n\nManual media review only. No computer vision, scheduling, inspection result, or structural safety determination.`
    if (stage === 4)
      content = closeoutTasks.length
        ? closeoutTasks
            .map(
              (item) =>
                `${item.title}: ${item.complete ? 'Found — staff marked' : 'Needs technician review'}\nOwner: ${item.owner}\nStaff-entered official source: ${item.source}\nEvidence: ${item.evidence || 'Not supplied'}`,
            )
            .join('\n\n')
        : 'No official close-out checklist supplied; required documents and owners need staff confirmation.'
    saveText(
      `DEMO-0248-${stages[stage].name.toLowerCase()}-handoff.txt`,
      `DEMO ONLY — NOT A CITY RECORD\n${stages[stage].name.toUpperCase()} WORKSPACE\n\nRecommendation: Technician clarification needed. ${stageCopy.next}\n\n${content}\n\nSession files:\n${stageFiles.map((item) => item.file.name).join('\n') || 'None'}\n\nLive case stage, outstanding recorded action, assigned reviewer, and routing are unavailable. Staff-entered references have not been independently verified. No messages, notifications, permit claims, bookings, or case updates have been sent.`,
    )
    notify('Stage handoff exported. No City record was changed.')
  }

  return (
    <div className="stage-workspace" hidden={hidden}>
      <div className="stage-toolbar">
        <div>
          <span className="eyebrow">
            0{stage + 1} / {stages[stage].name.toUpperCase()}
          </span>
          <h2>{stageCopy.title}</h2>
          <p>{stageCopy.description}</p>
        </div>
        <button className="secondary-button" onClick={exportStage}>
          <Mark type="download" size={15} />
          Export stage handoff
        </button>
      </div>
      <div className="stage-layout">
        <div className="stage-main">
          <section className="stage-recommendation">
            <span className="stage-rec-icon">
              <Mark type="clock" size={21} />
            </span>
            <div>
              <div className="eyebrow">TECHNICIAN CLARIFICATION NEEDED</div>
              <h3>{stageCopy.next}</h3>
              <p>
                {stage === 1
                  ? `${openComments.length} open to-do item${openComments.length === 1 ? '' : 's'} · official checklist and routing unverified.`
                  : stage === 2
                    ? 'No contractor credentials or authoritative verification results were included in the sample packet.'
                    : stage === 3
                      ? 'No inspection protocol, booking, or inspector disposition is connected. Media checks do not establish code compliance.'
                      : 'The official close-out checklist and inspection disposition are unavailable. Local task completion cannot establish permit completion.'}
              </p>
            </div>
          </section>

          {stage === 1 && (
            <>
              <section className="card stage-card">
                <div className="section-title">
                  <div>
                    <h2>Review comments → to-do list</h2>
                    <p>Original request, plain-language action, and revision evidence.</p>
                  </div>
                  <button
                    className="secondary-button"
                    onClick={() => setShowCommentForm(!showCommentForm)}
                  >
                    <Mark type={showCommentForm ? 'close' : 'plus'} size={14} />
                    {showCommentForm ? 'Cancel' : 'Add comment'}
                  </button>
                </div>
                <div className="stage-progress">
                  <div
                    style={{
                      width: `${comments.length ? (comments.filter((item) => item.complete).length / comments.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <div className="stage-progress-label">
                  <span>{comments.filter((item) => item.complete).length} resolved</span>
                  <span>{openComments.length} open · session tracker</span>
                </div>
                {showCommentForm && (
                  <form className="stage-form inset-form" onSubmit={addComment}>
                    <label>
                      Original staff comment
                      <textarea name="original" required maxLength={2000} rows={2} />
                    </label>
                    <label>
                      Plain-language action
                      <input
                        name="action"
                        required
                        maxLength={300}
                        placeholder="The specific change or information needed"
                      />
                    </label>
                    <label>
                      Comment source
                      <input
                        name="source"
                        required
                        maxLength={500}
                        placeholder="Staff note date, comment number, or official record reference"
                      />
                    </label>
                    <button className="primary-button" type="submit">
                      Add to to-do list
                      <Mark type="plus" size={15} />
                    </button>
                    <small>
                      Manual staff entry, not automated interpretation. Applicability must be
                      verified.
                    </small>
                  </form>
                )}
                <div className="comment-list">
                  {comments.map((item) => (
                    <article
                      className={`comment-item ${item.complete ? 'resolved' : ''}`}
                      key={item.id}
                    >
                      <div className="comment-top">
                        <span className={`task-symbol ${item.complete ? 'done' : ''}`}>
                          <Mark type={item.complete ? 'check' : 'clock'} size={15} />
                        </span>
                        <h3>{item.title}</h3>
                        <span className={`status-pill ${item.complete ? 'green' : 'amber'}`}>
                          {item.complete ? 'Resolved' : 'Staff review'}
                        </span>
                      </div>
                      <blockquote>{item.original}</blockquote>
                      <div className="stage-citation">{item.source}</div>
                      <label className="stage-field">
                        Revision evidence / record checked
                        <input
                          value={item.evidence}
                          onChange={(e) =>
                            setComments((previous) =>
                              previous.map((task) =>
                                task.id === item.id
                                  ? { ...task, evidence: e.target.value, complete: false }
                                  : task,
                              ),
                            )
                          }
                          placeholder="File, page / sheet, and what resolves the request"
                        />
                      </label>
                      <div className="comment-actions">
                        <span>
                          {item.sample
                            ? 'Illustrative packet finding'
                            : 'Staff-entered session finding'}{' '}
                          · City applicability unverified
                        </span>
                        <button
                          className="text-button"
                          disabled={!item.complete && !item.evidence.trim()}
                          onClick={() => {
                            setComments((previous) =>
                              previous.map((task) =>
                                task.id === item.id ? { ...task, complete: !task.complete } : task,
                              ),
                            )
                            notify(
                              item.complete
                                ? 'To-do item reopened in this session.'
                                : 'To-do item marked resolved by staff in this session. City record unchanged.',
                            )
                          }}
                        >
                          {item.complete ? 'Reopen item' : 'Mark resolved'}
                          <Mark type={item.complete ? 'arrow' : 'check'} size={13} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
              <section className="card stage-card">
                <div className="section-title">
                  <h2>Resubmission comparison</h2>
                  <span className="count-pill">V1 → V2</span>
                </div>
                <div className="mini-comparison">
                  <div>
                    <span>PREVIOUS PACKET · JUN 5</span>
                    <p>Deck dimensions and covering not stated.</p>
                    <button className="text-button" onClick={() => onOpenDocument(3)}>
                      Read original request
                      <Mark type="arrow" size={13} />
                    </button>
                  </div>
                  <div>
                    <span>REVISED PACKET · JUN 12</span>
                    <p>Dimensions and uncovered scope supplied. New height conflict identified.</p>
                    <button className="text-button" onClick={() => onOpenDocument(1)}>
                      Read revised drawings
                      <Mark type="arrow" size={13} />
                    </button>
                  </div>
                </div>
                <div className="stage-info">
                  Sample comparison: application v1, p. 2 and June 6 note → application v2, p. 2 and
                  sheets A1–A2. Do not request the dimensions or covering clarification again unless
                  a revision changes those findings.
                </div>
              </section>
            </>
          )}

          {stage === 2 && (
            <section className="card stage-card">
              <div className="section-title">
                <div>
                  <h2>Contractor evidence check</h2>
                  <p>
                    Candidate checks from the process concept—not established City requirements.
                  </p>
                </div>
                <span className="status-pill amber">Staff-led</span>
              </div>
              <label className="stage-field contractor-name">
                Contractor / business name
                <input
                  value={contractorName}
                  onChange={(e) => setContractorName(e.target.value)}
                  placeholder="Not provided in the sample packet"
                />
              </label>
              <div className="stage-info">
                Confirm which credentials apply using the current City checklist. Record what you
                checked; a document name, upload, or staff note alone does not verify an active
                license, insurance coverage, or tax standing.
              </div>
              {credentials.map((item, index) => (
                <article className="credential-item" key={item.title}>
                  <div className="section-title">
                    <h3>{item.title}</h3>
                    <span className={`status-pill ${item.recorded ? 'green' : 'amber'}`}>
                      {item.recorded ? 'Observation recorded' : 'Needs technician review'}
                    </span>
                  </div>
                  <div className="stage-field-grid">
                    <label className="stage-field">
                      Applicability
                      <select
                        aria-label="Applicability"
                        value={item.applies}
                        onChange={(e) => updateCredential(index, { applies: e.target.value })}
                      >
                        <option>Not verified</option>
                        <option>Applies — staff-confirmed</option>
                        <option>Does not apply — staff-confirmed</option>
                      </select>
                    </label>
                    <label className="stage-field">
                      City / checklist reference
                      <input
                        value={item.source}
                        onChange={(e) => updateCredential(index, { source: e.target.value })}
                        placeholder="Official page or case checklist item"
                      />
                    </label>
                  </div>
                  <label className="stage-field">
                    Evidence checked
                    <input
                      value={item.evidence}
                      onChange={(e) => updateCredential(index, { evidence: e.target.value })}
                      placeholder="Document + page, or authoritative record + checked date"
                    />
                  </label>
                  {stageFiles.length > 0 && (
                    <label className="stage-field">
                      Link a session document
                      <select
                        aria-label="Link a session document"
                        value=""
                        onChange={(e) => {
                          if (e.target.value)
                            updateCredential(index, {
                              evidence: `${e.target.value} — add page, date checked, and finding`,
                            })
                        }}
                      >
                        <option value="">Select a file to reference…</option>
                        {stageFiles.map((file) => (
                          <option key={file.id} value={file.file.name}>
                            {file.file.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label className="stage-field">
                    Technician observation
                    <textarea
                      rows={2}
                      value={item.observation}
                      onChange={(e) => updateCredential(index, { observation: e.target.value })}
                      placeholder="What was found, relevant dates or limitations, and any mismatch"
                    />
                  </label>
                  <button
                    className="secondary-button"
                    disabled={
                      item.recorded ||
                      item.applies === 'Not verified' ||
                      !item.source.trim() ||
                      !canRecordFinding(item.evidence, item.observation)
                    }
                    onClick={() => {
                      setCredentials((previous) =>
                        previous.map((credential, i) =>
                          i === index ? { ...credential, recorded: true } : credential,
                        ),
                      )
                      notify(
                        `${item.title}: staff observation recorded locally. No external verification or permit claim occurred.`,
                      )
                    }}
                  >
                    <Mark type="check" size={14} />
                    {item.recorded ? 'Recorded in this session' : 'Record observation'}
                  </button>
                </article>
              ))}
            </section>
          )}

          {stage === 3 && (
            <>
              <section className="card stage-card">
                <div className="section-title">
                  <div>
                    <h2>Inspection media readiness</h2>
                    <p>Manual review · computer vision is not connected</p>
                  </div>
                  <span className="status-pill amber">Not an inspection result</span>
                </div>
                {inspectionVideo ? (
                  <div className="inspection-player">
                    <video
                      key={inspectionVideo.id}
                      src={inspectionVideo.url}
                      controls
                      preload="metadata"
                      onError={() =>
                        notify(
                          'This browser could not play the file. Use an MP4/WebM supported by your browser or inspect the original media.',
                        )
                      }
                    />
                    <div>
                      <Mark type="video" size={14} />
                      <span>{inspectionVideo.file.name}</span>
                      <button
                        className="text-button"
                        onClick={() => {
                          setShots((previous) =>
                            previous.map((shot) => ({
                              ...shot,
                              result: 'Not checked',
                              timestamp: '',
                              note: '',
                            })),
                          )
                          const next = files.filter((file) => file.id !== inspectionVideo.id)
                          fileRefs.current = next
                          setFiles(next)
                          URL.revokeObjectURL(inspectionVideo.url)
                          notify(
                            'Media removed; all view observations reset. Add replacement media for a new check.',
                          )
                        }}
                      >
                        Remove media
                      </button>
                    </div>
                  </div>
                ) : (
                  <button className="video-dropzone" onClick={() => fileInput.current?.click()}>
                    <span>
                      <Mark type="video" size={28} />
                    </span>
                    <strong>Add inspection media</strong>
                    <small>MP4 or WebM recommended · stays in this session</small>
                    <em>Upload for a manual visibility and readability check.</em>
                  </button>
                )}
                <div className="media-readiness">
                  <Mark type="clock" size={16} />
                  {summarizeShots(shots, Boolean(inspectionVideo))}
                </div>
                <div className="stage-info">
                  This checks only the media you can see. An authorized inspector determines
                  accepted inspection methods, required views, code compliance, and any inspection
                  outcome. No availability or inspection date is implied.
                </div>
              </section>
              <section className="card stage-card">
                <div className="section-title">
                  <div>
                    <h2>Required views & observations</h2>
                    <p>Enter views from an authorized staff protocol; do not infer requirements.</p>
                  </div>
                  <span className="count-pill">{shots.length}</span>
                </div>
                {!shots.length && (
                  <div className="stage-empty">
                    <Mark type="document" size={25} />
                    <h3>No inspection view list supplied</h3>
                    <p>
                      Ask staff which protocol and exact views apply before evaluating whether the
                      media is complete.
                    </p>
                  </div>
                )}
                {shots.map((shot) => (
                  <article className="shot-item" key={shot.id}>
                    <div className="section-title">
                      <h3>{shot.title}</h3>
                      <button
                        className="icon-button"
                        aria-label={`Remove view ${shot.title}`}
                        onClick={() =>
                          setShots((previous) => previous.filter((item) => item.id !== shot.id))
                        }
                      >
                        <Mark type="close" size={14} />
                      </button>
                    </div>
                    <div className="stage-citation">
                      Protocol reference entered by staff: {shot.source}
                    </div>
                    <div className="stage-field-grid">
                      <label className="stage-field">
                        Media observation
                        <select
                          aria-label="Media observation"
                          disabled={!inspectionVideo}
                          value={shot.result}
                          onChange={(e) =>
                            setShots((previous) =>
                              previous.map((item) =>
                                item.id === shot.id ? { ...item, result: e.target.value } : item,
                              ),
                            )
                          }
                        >
                          <option>Not checked</option>
                          <option>Visible & readable</option>
                          <option>Not visible</option>
                          <option>Unreadable</option>
                          <option>Needs inspector review</option>
                        </select>
                      </label>
                      <label className="stage-field">
                        Video timestamp
                        <input
                          value={shot.timestamp}
                          onChange={(e) =>
                            setShots((previous) =>
                              previous.map((item) =>
                                item.id === shot.id ? { ...item, timestamp: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="e.g. 00:34–00:48"
                          disabled={!inspectionVideo}
                        />
                      </label>
                    </div>
                    <label className="stage-field">
                      Observation / specific retake needed
                      <input
                        value={shot.note}
                        onChange={(e) =>
                          setShots((previous) =>
                            previous.map((item) =>
                              item.id === shot.id ? { ...item, note: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Describe visibility limitations, not structural safety"
                        disabled={!inspectionVideo}
                      />
                    </label>
                  </article>
                ))}
                <form
                  className="stage-form inset-form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    const data = new FormData(event.currentTarget)
                    if (
                      !canRecordFinding(
                        String(data.get('view') || ''),
                        String(data.get('protocol') || ''),
                      )
                    ) {
                      notify(
                        'Enter both the exact view and its protocol or staff-instruction reference.',
                      )
                      return
                    }
                    setShots((previous) => [
                      ...previous,
                      {
                        id: crypto.randomUUID(),
                        title: String(data.get('view')).trim(),
                        source: String(data.get('protocol')).trim(),
                        result: 'Not checked',
                        timestamp: '',
                        note: '',
                      },
                    ])
                    event.currentTarget.reset()
                  }}
                >
                  <label>
                    View to check
                    <input
                      name="view"
                      required
                      maxLength={300}
                      placeholder="Exact view from the applicable staff protocol"
                    />
                  </label>
                  <label>
                    Inspection protocol / staff instruction reference
                    <input
                      name="protocol"
                      required
                      maxLength={500}
                      placeholder="Official protocol item or dated inspector instruction"
                    />
                  </label>
                  <button className="secondary-button" type="submit">
                    <Mark type="plus" size={14} />
                    Add required view
                  </button>
                </form>
              </section>
            </>
          )}

          {stage === 4 && (
            <>
              <section className="card stage-card">
                <div className="section-title">
                  <div>
                    <h2>Close-out checklist</h2>
                    <p>Staff-defined from the case’s official checklist. Nothing assumed.</p>
                  </div>
                  <span className="count-pill">{closeoutTasks.length}</span>
                </div>
                {!closeoutTasks.length ? (
                  <div className="stage-empty">
                    <Mark type="document" size={27} />
                    <h3>Start with the official checklist</h3>
                    <p>
                      No close-out requirements were included in the sample packet. Add only
                      applicable items confirmed by staff, with a source and action owner.
                    </p>
                    <button className="text-button" onClick={onSources}>
                      View source limitations
                      <Mark type="arrow" size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="stage-progress">
                      <div
                        style={{
                          width: `${(closeoutTasks.filter((item) => item.complete).length / closeoutTasks.length) * 100}%`,
                        }}
                      />
                    </div>
                    <div className="stage-progress-label">
                      <span>
                        {closeoutTasks.filter((item) => item.complete).length} staff-marked found
                      </span>
                      <span>{pendingCloseout.length} need review</span>
                    </div>
                    {closeoutTasks.map((task) => (
                      <article className="closeout-item" key={task.id}>
                        <div className="comment-top">
                          <span className={`task-symbol ${task.complete ? 'done' : ''}`}>
                            <Mark type={task.complete ? 'check' : 'clock'} size={14} />
                          </span>
                          <h3>{task.title}</h3>
                          <span className={`status-pill ${task.complete ? 'green' : 'amber'}`}>
                            {task.complete ? 'Found — staff marked' : 'Needs technician review'}
                          </span>
                        </div>
                        <div className="closeout-meta">
                          <span>Next action: {task.owner}</span>
                          <span>Staff-entered source: {task.source}</span>
                        </div>
                        <label className="stage-field">
                          Document evidence
                          <input
                            value={task.evidence}
                            onChange={(event) => {
                              setCloseoutTasks((previous) =>
                                previous.map((item) =>
                                  item.id === task.id
                                    ? { ...item, evidence: event.target.value, complete: false }
                                    : item,
                                ),
                              )
                              setRecordsChecked(false)
                            }}
                            placeholder="File + page, and what satisfies this item"
                          />
                        </label>
                        <div className="comment-actions">
                          <button
                            className="text-button"
                            onClick={() => {
                              setCloseoutTasks((previous) =>
                                previous.filter((item) => item.id !== task.id),
                              )
                              setRecordsChecked(false)
                            }}
                          >
                            Remove local item
                          </button>
                          <button
                            className="text-button"
                            disabled={!task.complete && !task.evidence.trim()}
                            onClick={() => {
                              setCloseoutTasks((previous) =>
                                previous.map((item) =>
                                  item.id === task.id
                                    ? { ...item, complete: !item.complete }
                                    : item,
                                ),
                              )
                              setRecordsChecked(false)
                            }}
                          >
                            {task.complete ? 'Reopen for review' : 'Mark evidence found'}
                            <Mark type={task.complete ? 'arrow' : 'check'} size={13} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </>
                )}
                <form
                  className="stage-form inset-form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    const data = new FormData(event.currentTarget)
                    if (
                      !canRecordFinding(
                        String(data.get('item') || ''),
                        String(data.get('source') || ''),
                      )
                    ) {
                      notify(
                        'Enter the specific document or detail and its official requirement reference.',
                      )
                      return
                    }
                    setCloseoutTasks((previous) => [
                      ...previous,
                      {
                        id: crypto.randomUUID(),
                        title: String(data.get('item')).trim(),
                        owner: String(data.get('owner')) as CloseoutTask['owner'],
                        source: String(data.get('source')).trim(),
                        evidence: '',
                        complete: false,
                      },
                    ])
                    setRecordsChecked(false)
                    event.currentTarget.reset()
                    notify(
                      'Close-out task added locally. This is not a new City requirement or notification.',
                    )
                  }}
                >
                  <label>
                    Applicable document / detail needed
                    <input
                      name="item"
                      required
                      maxLength={300}
                      placeholder="Exact item confirmed by staff"
                    />
                  </label>
                  <div className="stage-field-grid">
                    <label>
                      Who needs to act?
                      <select name="owner" aria-label="Who needs to act?">
                        <option>Technician</option>
                        <option>Applicant</option>
                        <option>Contractor</option>
                      </select>
                    </label>
                    <label>
                      Official requirement / checklist reference
                      <input
                        name="source"
                        required
                        maxLength={500}
                        placeholder="City page or case checklist item"
                      />
                    </label>
                  </div>
                  <button className="secondary-button" type="submit">
                    <Mark type="plus" size={14} />
                    Add checklist item
                  </button>
                  <small>
                    Staff-entered references are not independently verified by this app.
                  </small>
                </form>
              </section>
              <section className="card stage-card">
                <div className="section-title">
                  <div>
                    <h2>Draft the right follow-up</h2>
                    <p>Only outstanding items for the selected person are included.</p>
                  </div>
                  <Mark type="comments" size={20} />
                </div>
                <label className="stage-field">
                  Recipient
                  <select
                    aria-label="Recipient"
                    value={recipient}
                    onChange={(event) => setRecipient(event.target.value as CloseoutTask['owner'])}
                  >
                    <option>Applicant</option>
                    <option>Contractor</option>
                    <option>Technician</option>
                  </select>
                </label>
                <label className="staff-confirmation">
                  <input
                    type="checkbox"
                    checked={recordsChecked}
                    onChange={(event) => setRecordsChecked(event.target.checked)}
                  />
                  <span>
                    I checked existing records and confirmed the listed items apply and are still
                    outstanding. Do not request already-supplied documents.
                  </span>
                </label>
                <button
                  className="primary-button"
                  disabled={!recordsChecked || !recipientPending.length}
                  onClick={() => setDraft(generatedDraft)}
                >
                  Prepare{' '}
                  {recipient === 'Technician'
                    ? 'staff follow-up'
                    : `${recipient.toLowerCase()} message`}
                  <Mark type="arrow" size={15} />
                </button>
                {!recipientPending.length && (
                  <p className="stage-helper">
                    No open items assigned to {recipient.toLowerCase()}. No message is needed.
                  </p>
                )}
                {draft && (
                  <div className="draft-preview">
                    <div className="section-title">
                      <h3>Draft only · not sent</h3>
                      {!draftCurrent && (
                        <span className="status-pill amber">Changed — regenerate</span>
                      )}
                    </div>
                    <pre>{draft}</pre>
                    <button
                      className="secondary-button"
                      disabled={!draftCurrent}
                      onClick={() => {
                        saveText(`DEMO-0248-${recipient.toLowerCase()}-draft.txt`, draft)
                        notify('Draft downloaded for technician review. Nothing was sent.')
                      }}
                    >
                      <Mark type="download" size={14} />
                      Download draft
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
        <aside className="stage-aside">
          <section className="card stage-card">
            <div className="section-title">
              <h2>Stage evidence</h2>
              <span className="count-pill">{stageFiles.length}</span>
            </div>
            <p className="stage-aside-description">
              Files added here stay with this stage for this session.
            </p>
            {stageFiles.length ? (
              <div className="stage-file-list">
                {stageFiles.map((item) => (
                  <button key={item.id} onClick={() => setPreview(item)}>
                    <span className="stage-file-icon">
                      <Mark
                        type={item.file.type.startsWith('video/') ? 'video' : 'document'}
                        size={19}
                      />
                    </span>
                    <span>
                      <strong>{item.file.name}</strong>
                      <small>{(item.file.size / 1024 / 1024).toFixed(2)} MB · Not analyzed</small>
                    </span>
                    <Mark type="arrow" size={13} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="stage-file-empty">
                <Mark type="document" size={22} />
                <span>No stage files supplied</span>
              </div>
            )}
            <button className="upload-button" onClick={() => fileInput.current?.click()}>
              <Mark type="upload" size={15} />
              Add {stage === 3 ? 'inspection media' : 'evidence'}
            </button>
            <span className="upload-note">Local preview only · no automated verification</span>
            {stage === 1 && (
              <button className="stage-packet-link text-button" onClick={() => onOpenDocument(0)}>
                Open sample application
                <Mark type="arrow" size={13} />
              </button>
            )}
          </section>
          <section className="stage-guardrail">
            <span className="stage-guardrail-icon">
              <Mark type="shield" size={21} />
            </span>
            <h3>
              {stage === 1
                ? 'Close the loop, not the review.'
                : stage === 2
                  ? 'A check is not a permit claim.'
                  : stage === 3
                    ? 'Readable is not approved.'
                    : 'A complete list is not a closed permit.'}
            </h3>
            <p>
              {stage === 1
                ? 'Resolving a to-do item does not clear a City review comment. Staff confirm findings in the official workflow.'
                : stage === 2
                  ? 'No licensing, insurance, tax, or OneStopPGH system is connected. Only authorized staff confirm eligibility and permit claiming.'
                  : stage === 3
                    ? 'Computer vision and scheduling are not connected. A technician can inspect the uploaded video; an authorized inspector determines the result.'
                    : 'No inspection dispositions or City case records are connected. Only authorized staff can confirm completion in the official system.'}
            </p>
          </section>
          <section className="card stage-card">
            <div className="eyebrow">QUESTIONS FOR STAFF</div>
            <h3 className="stage-question">
              {stage === 1
                ? 'What still needs clarification?'
                : stage === 2
                  ? 'Which requirements apply to this contractor?'
                  : stage === 3
                    ? 'Which inspection protocol applies?'
                    : 'What remains in the official record?'}
            </h3>
            <p className="stage-aside-description">
              {stage === 1
                ? 'Check the intended deck height, City jurisdiction, and case checklist. Routing and EZ eligibility remain unverified.'
                : stage === 2
                  ? 'Locate the applicable City checklist, authoritative credential records, and accepted formats before contacting the contractor.'
                  : stage === 3
                    ? 'Confirm required views and accepted media with the inspector before deciding whether to request a retake or book an inspection.'
                    : 'Reconcile the official close-out checklist, inspection disposition, and documents already supplied. Confirm the owner of each outstanding action.'}
            </p>
            <button className="text-button" onClick={onSources}>
              City sources & limitations
              <Mark type="arrow" size={13} />
            </button>
          </section>
        </aside>
      </div>
      <input
        className="hidden-input"
        ref={fileInput}
        type="file"
        multiple
        accept={
          stage === 3
            ? 'video/*,.pdf,.txt,.png,.jpg,.jpeg,.webm,.mp4,.mov'
            : '.pdf,.txt,.md,.png,.jpg,.jpeg'
        }
        onChange={(event) => {
          const additions = Array.from(event.target.files || []).map((file) => ({
            id: crypto.randomUUID(),
            file,
            stage,
            url: URL.createObjectURL(file),
          }))
          setFiles((previous) => {
            const next = [...previous, ...additions]
            fileRefs.current = next
            return next
          })
          event.target.value = ''
          notify(
            `${additions.length} file${additions.length === 1 ? '' : 's'} added locally. Contents have not been automatically analyzed.`,
          )
        }}
      />
      {message && (
        <div className="stage-notice" role="status">
          <Mark type="check" size={16} />
          {message}
          <button aria-label="Dismiss notification" onClick={() => setMessage('')}>
            <Mark type="close" size={15} />
          </button>
        </div>
      )}
      {preview && (
        <div className="modal-backdrop" onClick={() => setPreview(null)}>
          <section
            className="modal stage-file-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="file-preview-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <div className="eyebrow">LOCAL FILE · NOT ANALYZED</div>
                <h2 id="file-preview-title">{preview.file.name}</h2>
              </div>
              <button
                className="icon-button"
                aria-label="Close file preview"
                onClick={() => setPreview(null)}
              >
                <Mark type="close" size={20} />
              </button>
            </div>
            {preview.file.type.startsWith('video/') ? (
              <video src={preview.url} controls />
            ) : preview.file.type.startsWith('image/') ? (
              <div className="stage-image-preview">
                <Image
                  src={preview.url}
                  alt={`Uploaded evidence: ${preview.file.name}`}
                  fill
                  sizes="(max-width: 700px) 90vw, 800px"
                  unoptimized
                />
              </div>
            ) : preview.file.type === 'application/pdf' || /\.pdf$/i.test(preview.file.name) ? (
              <iframe title={`PDF evidence: ${preview.file.name}`} src={preview.url} />
            ) : (
              <pre className="document-content">
                {textPreview ||
                  'No text preview available. Open the original file to inspect its contents.'}
              </pre>
            )}
            <a className="secondary-button" href={preview.url} target="_blank" rel="noreferrer">
              Open original file
              <Mark type="arrow" size={14} />
            </a>
            <div className="stage-info">
              This preview is not a finding or a verification. Cite the exact page, sheet, or
              timestamp when recording an observation.
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
