import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canPrepareApplicantRequest,
  getIntakeRecommendation,
  getLedgerFindingStatus,
} from '../src/workflow.ts'

test('an unreadable attachment blocks an applicant request until staff reviews it', () => {
  assert.equal(
    canPrepareApplicantRequest({
      hasCitedMissingItem: true,
      unreadableReviewed: false,
    }),
    false,
  )
  assert.equal(
    canPrepareApplicantRequest({
      hasCitedMissingItem: true,
      unreadableReviewed: true,
    }),
    true,
  )
})

test('a corrected packet produces a limited reviewer recommendation', () => {
  assert.equal(
    getIntakeRecommendation(['Found', 'Found', 'Missing', 'Needs staff review']),
    'Hold applicant message for staff review',
  )
  assert.equal(
    getIntakeRecommendation(['Found', 'Found', 'Found', 'Found']),
    'Ready for technician-confirmed intake',
  )
})

test('staff review does not resolve the ledger finding before replacement', () => {
  assert.equal(
    getLedgerFindingStatus({ corrected: false, unreadableReviewed: false }),
    'Unreadable · staff review required',
  )
  assert.equal(
    getLedgerFindingStatus({ corrected: false, unreadableReviewed: true }),
    'Reviewed · replacement required',
  )
  assert.equal(getLedgerFindingStatus({ corrected: true, unreadableReviewed: true }), 'Resolved')
})
