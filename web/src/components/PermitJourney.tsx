'use client'

import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Image from 'next/image'
import {
  ArrowRight,
  Check,
  Clock,
  Download,
  FileText,
  MessageSquareText,
  Plus,
  ShieldCheck,
  Upload,
  Video,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { iconSize } from './icon-size'
import { stages, buildCloseoutDraft, canRecordFinding, summarizeShots } from '../workflow'
import type { CloseoutTask } from '../workflow'

const marks = {
  document: FileText,
  comments: MessageSquareText,
  shield: ShieldCheck,
  video: Video,
  check: Check,
  plus: Plus,
  arrow: ArrowRight,
  upload: Upload,
  close: X,
  download: Download,
  clock: Clock,
} satisfies Record<string, LucideIcon>

function Mark({ type, size = 16 }: { type: string; size?: number }) {
  const Glyph = marks[type as keyof typeof marks] ?? Clock
  return <Glyph size={iconSize(size)} strokeWidth={1.75} aria-hidden="true" />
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
          <small>From application to final approval</small>
        </span>
        <Mark type="arrow" size={15} />
      </summary>
      <div className="journey-caption">
        <span>Permit steps</span>
        <span>Click a step to see what to do</span>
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
        Viewing a stage does not change the permit.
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
            setTextPreview('File could not be read.')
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
      title: 'Turn review comments into a to-do list.',
      description: 'Track each comment until it is fixed.',
      next: 'Answer open questions before asking for changes.',
    },
    {
      title: 'Check the contractor.',
      description: 'Record the license, insurance and tax checks.',
      next: 'Confirm which checks apply.',
    },
    {
      title: 'Check the inspection video.',
      description:
        'Make sure the needed views are clear. This is not the inspection result.',
      next: 'Ask the inspector which views are needed.',
    },
    {
      title: 'Finish the permit.',
      description: 'List what is still missing and send a reminder.',
      next: 'Check the final checklist.',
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
        'Fill in all three fields.',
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
                `${item.title}: ${item.complete ? 'Received' : 'Pending'}\nOwner: ${item.owner}\nStaff-entered official source: ${item.source}\nEvidence: ${item.evidence || 'Not supplied'}`,
            )
            .join('\n\n')
        : 'No official close-out checklist supplied; required documents and owners need staff confirmation.'
    saveText(
      `DEMO-0248-${stages[stage].name.toLowerCase()}-handoff.txt`,
      `DEMO ONLY — NOT A CITY RECORD\n${stages[stage].name.toUpperCase()} WORKSPACE\n\nRecommendation: Technician clarification needed. ${stageCopy.next}\n\n${content}\n\nSession files:\n${stageFiles.map((item) => item.file.name).join('\n') || 'None'}\n\nLive case stage, outstanding recorded action, assigned reviewer, and routing are unavailable. Staff-entered references have not been independently verified. No messages, notifications, permit claims, bookings, or case updates have been sent.`,
    )
    notify('Summary downloaded.')
  }

  return (
    <div className="stage-workspace" hidden={hidden}>
      <div className="stage-toolbar">
        <div>
          <span className="eyebrow">
            Step {stage + 1} · {stages[stage].name}
          </span>
          <h2>{stageCopy.title}</h2>
          <p>{stageCopy.description}</p>
        </div>
        <button className="secondary-button" onClick={exportStage}>
          <Mark type="download" size={15} />
          Download summary
        </button>
      </div>
      <div className="stage-layout">
        <div className="stage-main">
          <section className="stage-recommendation">
            <span className="stage-rec-icon">
              <Mark type="clock" size={21} />
            </span>
            <div>
              <div className="eyebrow">Next step</div>
              <h3>{stageCopy.next}</h3>
              <p>
                {stage === 1
                  ? `${openComments.length} open to-do item${openComments.length === 1 ? '' : 's'}.`
                  : stage === 2
                    ? 'No contractor documents yet.'
                    : stage === 3
                      ? 'No inspection video yet.'
                      : 'No final checklist yet.'}
              </p>
            </div>
          </section>

          {stage === 1 && (
            <>
              <section className="card stage-card">
                <div className="section-title">
                  <div>
                    <h2>To-do list</h2>
                    <p>Review comments and what was done about them.</p>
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
                      Comment
                      <textarea name="original" required maxLength={2000} rows={2} />
                    </label>
                    <label>
                      What to do
                      <input
                        name="action"
                        required
                        maxLength={300}
                        placeholder="What needs to change"
                      />
                    </label>
                    <label>
                      Source
                      <input
                        name="source"
                        required
                        maxLength={500}
                        placeholder="Date or comment number"
                      />
                    </label>
                    <button className="primary-button" type="submit">
                      Add to to-do list
                      <Mark type="plus" size={15} />
                    </button>
                    <small>
                      Entered by staff.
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
                        Where it was fixed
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
                          placeholder="File and page"
                        />
                      </label>
                      <div className="comment-actions">
                        <span>
                          {item.sample
                            ? 'Sample'
                            : 'Added by you'}{' '}
                          · not checked yet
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
                                ? 'Reopened.'
                                : 'Marked as done.',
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
                  <h2>What changed</h2>
                  <span className="count-pill">V1 → V2</span>
                </div>
                <div className="mini-comparison">
                  <div>
                    <span>First version · Jun 5</span>
                    <p>Deck dimensions and covering not stated.</p>
                    <button className="text-button" onClick={() => onOpenDocument(3)}>
                      Read original request
                      <Mark type="arrow" size={13} />
                    </button>
                  </div>
                  <div>
                    <span>New version · Jun 12</span>
                    <p>Size added. The deck height does not match.</p>
                    <button className="text-button" onClick={() => onOpenDocument(1)}>
                      Read revised drawings
                      <Mark type="arrow" size={13} />
                    </button>
                  </div>
                </div>
                <div className="stage-info">
                  Sample data. Do not ask for the size again.
                </div>
              </section>
            </>
          )}

          {stage === 2 && (
            <section className="card stage-card">
              <div className="section-title">
                <div>
                  <h2>Contractor check</h2>
                  <p>
                    Sample checks, not City rules.
                  </p>
                </div>
                <span className="status-pill amber">Staff only</span>
              </div>
              <label className="stage-field contractor-name">
                Contractor name
                <input
                  value={contractorName}
                  onChange={(e) => setContractorName(e.target.value)}
                  placeholder="Not provided"
                />
              </label>
              <div className="stage-info">
                Check which items apply, then note what you found.
              </div>
              {credentials.map((item, index) => (
                <article className="credential-item" key={item.title}>
                  <div className="section-title">
                    <h3>{item.title}</h3>
                    <span className={`status-pill ${item.recorded ? 'green' : 'amber'}`}>
                      {item.recorded ? 'Saved' : 'Pending review'}
                    </span>
                  </div>
                  <div className="stage-field-grid">
                    <label className="stage-field">
                      Applies?
                      <select
                        aria-label="Applies?"
                        value={item.applies}
                        onChange={(e) => updateCredential(index, { applies: e.target.value })}
                      >
                        <option>Not checked</option>
                        <option>Yes</option>
                        <option>No</option>
                      </select>
                    </label>
                    <label className="stage-field">
                      Checklist item
                      <input
                        value={item.source}
                        onChange={(e) => updateCredential(index, { source: e.target.value })}
                        placeholder="Checklist item"
                      />
                    </label>
                  </div>
                  <label className="stage-field">
                    Document checked
                    <input
                      value={item.evidence}
                      onChange={(e) => updateCredential(index, { evidence: e.target.value })}
                      placeholder="Document and date"
                    />
                  </label>
                  {stageFiles.length > 0 && (
                    <label className="stage-field">
                      Attach a file
                      <select
                        aria-label="Attach a file"
                        value=""
                        onChange={(e) => {
                          if (e.target.value)
                            updateCredential(index, {
                              evidence: `${e.target.value} — add page, date checked, and finding`,
                            })
                        }}
                      >
                        <option value="">Choose a file</option>
                        {stageFiles.map((file) => (
                          <option key={file.id} value={file.file.name}>
                            {file.file.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label className="stage-field">
                    Notes
                    <textarea
                      rows={2}
                      value={item.observation}
                      onChange={(e) => updateCredential(index, { observation: e.target.value })}
                      placeholder="What you found"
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
                    {item.recorded ? 'Saved' : 'Save'}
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
                    <h2>Inspection video</h2>
                    <p>Checked by staff</p>
                  </div>
                  <span className="status-pill amber">Not the inspection result</span>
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
                          'This video cannot play here. Try an MP4 file.',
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
                            'Video removed.',
                          )
                        }}
                      >
                        Remove video
                      </button>
                    </div>
                  </div>
                ) : (
                  <button className="video-dropzone" onClick={() => fileInput.current?.click()}>
                    <span>
                      <Mark type="video" size={28} />
                    </span>
                    <strong>Upload video</strong>
                    <small>MP4 recommended</small>
                    <em>Staff will check that it is clear.</em>
                  </button>
                )}
                <div className="media-readiness">
                  <Mark type="clock" size={16} />
                  {summarizeShots(shots, Boolean(inspectionVideo))}
                </div>
                <div className="stage-info">
                  The inspector makes the final call.
                </div>
              </section>
              <section className="card stage-card">
                <div className="section-title">
                  <div>
                    <h2>Views to check</h2>
                    <p>Add the views the inspector needs.</p>
                  </div>
                  <span className="count-pill">{shots.length}</span>
                </div>
                {!shots.length && (
                  <div className="stage-empty">
                    <Mark type="document" size={25} />
                    <h3>No views added yet</h3>
                    <p>
                      Ask the inspector which views are needed.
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
                      Source: {shot.source}
                    </div>
                    <div className="stage-field-grid">
                      <label className="stage-field">
                        Result
                        <select
                          aria-label="Result"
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
                          <option>Clear</option>
                          <option>Not visible</option>
                          <option>Unreadable</option>
                          <option>Ask inspector</option>
                        </select>
                      </label>
                      <label className="stage-field">
                        Time in video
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
                      Notes
                      <input
                        value={shot.note}
                        onChange={(e) =>
                          setShots((previous) =>
                            previous.map((item) =>
                              item.id === shot.id ? { ...item, note: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="What is unclear"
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
                        'Enter the view and where it comes from.',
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
                    View
                    <input
                      name="view"
                      required
                      maxLength={300}
                      placeholder="For example: deck footing"
                    />
                  </label>
                  <label>
                    Source
                    <input
                      name="protocol"
                      required
                      maxLength={500}
                      placeholder="Inspector note"
                    />
                  </label>
                  <button className="secondary-button" type="submit">
                    <Mark type="plus" size={14} />
                    Add view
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
                    <h2>Final checklist</h2>
                    <p>What is still needed before the permit is closed.</p>
                  </div>
                  <span className="count-pill">{closeoutTasks.length}</span>
                </div>
                {!closeoutTasks.length ? (
                  <div className="stage-empty">
                    <Mark type="document" size={27} />
                    <h3>No items yet</h3>
                    <p>
                      Add the items from the City checklist.
                    </p>
                    <button className="text-button" onClick={onSources}>
                      About this demo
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
                            {task.complete ? 'Received' : 'Pending'}
                          </span>
                        </div>
                        <div className="closeout-meta">
                          <span>Next action: {task.owner}</span>
                          <span>Staff-entered source: {task.source}</span>
                        </div>
                        <label className="stage-field">
                          Document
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
                            placeholder="File and page"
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
                            Remove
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
                            {task.complete ? 'Reopen' : 'Mark as received'}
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
                        'Enter the item and where it comes from.',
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
                      'Item added.',
                    )
                  }}
                >
                  <label>
                    Item needed
                    <input
                      name="item"
                      required
                      maxLength={300}
                      placeholder="For example: final survey"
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
                      Checklist item
                      <input
                        name="source"
                        required
                        maxLength={500}
                        placeholder="Checklist item"
                      />
                    </label>
                  </div>
                  <button className="secondary-button" type="submit">
                    <Mark type="plus" size={14} />
                    Add item
                  </button>
                  <small>
                    Entered by staff.
                  </small>
                </form>
              </section>
              <section className="card stage-card">
                <div className="section-title">
                  <div>
                    <h2>Send a reminder</h2>
                    <p>Only lists items still missing.</p>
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
                    I checked that these items are still missing.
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
                      <h3>Draft, not sent</h3>
                      {!draftCurrent && (
                        <span className="status-pill amber">Changed, refresh</span>
                      )}
                    </div>
                    <pre>{draft}</pre>
                    <button
                      className="secondary-button"
                      disabled={!draftCurrent}
                      onClick={() => {
                        saveText(`DEMO-0248-${recipient.toLowerCase()}-draft.txt`, draft)
                        notify('Draft downloaded. Nothing was sent.')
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
              <h2>Files</h2>
              <span className="count-pill">{stageFiles.length}</span>
            </div>
            <p className="stage-aside-description">
              Files stay in this browser only.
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
                <span>No files yet</span>
              </div>
            )}
            <button className="upload-button" onClick={() => fileInput.current?.click()}>
              <Mark type="upload" size={15} />
              Add {stage === 3 ? 'inspection media' : 'evidence'}
            </button>
            <span className="upload-note">Preview only</span>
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
                ? 'Done here is not done in the City system.'
                : stage === 2
                  ? 'A check is not an approval.'
                  : stage === 3
                    ? 'Clear is not approved.'
                    : 'A full list is not a closed permit.'}
            </h3>
            <p>
              {stage === 1
                ? 'Staff still confirm it in the City system.'
                : stage === 2
                  ? 'Only staff can confirm it.'
                  : stage === 3
                    ? 'The inspector decides the result.'
                    : 'Only staff can close a permit.'}
            </p>
          </section>
          <section className="card stage-card">
            <div className="eyebrow">Open questions</div>
            <h3 className="stage-question">
              {stage === 1
                ? 'What is still unclear?'
                : stage === 2
                  ? 'What does this contractor need?'
                  : stage === 3
                    ? 'Which views are needed?'
                    : 'What is still missing?'}
            </h3>
            <p className="stage-aside-description">
              {stage === 1
                ? 'Check the deck height.'
                : stage === 2
                  ? 'Find the City checklist first.'
                  : stage === 3
                    ? 'Ask the inspector before booking.'
                    : 'Compare the checklist with what you have.'}
            </p>
            <button className="text-button" onClick={onSources}>
              About this demo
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
                <div className="eyebrow">File preview</div>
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
                  'No preview. Open the file.'}
              </pre>
            )}
            <a className="secondary-button" href={preview.url} target="_blank" rel="noreferrer">
              Open original file
              <Mark type="arrow" size={14} />
            </a>
            <div className="stage-info">
              Preview only.
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
