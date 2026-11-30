export const stages = [
  { name: 'Submit', action: 'Check the packet', icon: 'document' },
  { name: 'Review', action: 'Turn comments into tasks', icon: 'comments' },
  { name: 'Contractor', action: 'Record credential checks', icon: 'shield' },
  { name: 'Inspections', action: 'Review inspection evidence', icon: 'video' },
  { name: 'Complete', action: 'Prepare close-out', icon: 'check' },
] as const

export type CloseoutTask = {
  id: string
  title: string
  owner: 'Technician' | 'Applicant' | 'Contractor'
  source: string
  evidence: string
  complete: boolean
}

export function buildCloseoutDraft(tasks: CloseoutTask[], owner: CloseoutTask['owner']) {
  const pending = tasks.filter((task) => task.owner === owner && !task.complete)
  if (!pending.length) return ''
  return `DRAFT ONLY — technician review required; not sent.\n\nHello,\n\nFor demo case DEMO-0248, please provide the following:\n\n${pending.map((task) => `• ${task.title}\n  Checklist / City reference entered by staff: ${task.source}`).join('\n\n')}\n\nProviding these items will allow staff to review the outstanding close-out information. This is not a notice of approval or completion. Please do not resend items already provided.\n\nThank you,\nPLI application technician`
}

export function canRecordFinding(evidence: string, observation: string) {
  return Boolean(evidence.trim() && observation.trim())
}

export function summarizeShots(shots: { result: string }[], hasVideo: boolean) {
  if (!hasVideo) return 'Attach inspection media for a manual readiness check.'
  if (!shots.length) return 'Add required views from a staff-confirmed inspection protocol.'
  const open = shots.filter((shot) => shot.result !== 'Visible & readable').length
  return open
    ? `${open} of ${shots.length} views need staff attention.`
    : `All ${shots.length} listed views are marked visible and readable by the technician. This is not an inspection result.`
}

export function canPrepareApplicantRequest({
  hasCitedMissingItem,
  unreadableReviewed,
}: {
  hasCitedMissingItem: boolean
  unreadableReviewed: boolean
}) {
  return hasCitedMissingItem && unreadableReviewed
}

export function getIntakeRecommendation(statuses: string[]) {
  if (statuses.length > 0 && statuses.every((status) => status === 'Found')) {
    return 'Ready for technician-confirmed intake'
  }
  if (statuses.includes('Needs staff review')) {
    return 'Hold applicant message for staff review'
  }
  return 'Correction request may be prepared'
}

export function getLedgerFindingStatus({
  corrected,
  unreadableReviewed,
}: {
  corrected: boolean
  unreadableReviewed: boolean
}) {
  if (corrected) return 'Resolved'
  return unreadableReviewed
    ? 'Reviewed · replacement required'
    : 'Unreadable · staff review required'
}
