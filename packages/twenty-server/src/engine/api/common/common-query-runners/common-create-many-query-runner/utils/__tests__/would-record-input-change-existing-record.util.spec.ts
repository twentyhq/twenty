import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { wouldRecordInputChangeExistingRecord } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/would-record-input-change-existing-record.util';

describe('wouldRecordInputChangeExistingRecord', () => {
  const existingRecord: PartialObjectRecordWithId = {
    id: 'r1',
    name: { firstName: 'Ada', lastName: 'Lovelace' },
    emails: { primaryEmail: 'ada@example.com', additionalEmails: [] },
    jobTitle: 'Engineer',
    city: null,
    employees: 20,
    companyId: 'c1',
    closeDate: new Date('2026-01-15T00:00:00.000Z'),
    createdBy: { source: 'MANUAL', name: 'Someone' },
    updatedBy: { source: 'MANUAL', name: 'Someone' },
    links: {
      primaryLinkUrl: 'example.com',
      secondaryLinks: [{ url: 'a.com', label: 'A' }],
    },
    deletedAt: null,
  };

  it.each([
    ['the same scalar value', { jobTitle: 'Engineer' }],
    ['a subset of a composite value', { name: { firstName: 'Ada' } }],
    ['an empty value where nothing is stored', { city: '' }],
    [
      'an empty list where an empty list is stored',
      { emails: { primaryEmail: 'ada@example.com', additionalEmails: null } },
    ],
    ['a number written as text', { employees: '20' }],
    ['the same date written as text', { closeDate: '2026-01-15T00:00:00Z' }],
    ['the same relation id', { companyId: 'c1' }],
    [
      'the same list item with its keys in another order',
      { links: { secondaryLinks: [{ label: 'A', url: 'a.com' }] } },
    ],
    ['an undefined value', { jobTitle: undefined }],
    [
      'another author and the id only',
      { id: 'r1', createdBy: { source: 'AGENT', name: 'Assistant' } },
    ],
    [
      'another last editor only',
      { updatedBy: { source: 'AGENT', name: 'Assistant' } },
    ],
  ])('should see no change for %s', (_label, recordInput) => {
    expect(
      wouldRecordInputChangeExistingRecord({ recordInput, existingRecord }),
    ).toBe(false);
  });

  it.each([
    ['another scalar value', { jobTitle: 'Former employee' }],
    ['another composite sub value', { name: { lastName: 'Byron' } }],
    ['a value where nothing is stored', { city: 'London' }],
    ['clearing a stored value', { jobTitle: null }],
    ['another number', { employees: 21 }],
    ['another date', { closeDate: '2026-02-15T00:00:00Z' }],
    ['another relation id', { companyId: 'c2' }],
  ])('should see a change for %s', (_label, recordInput) => {
    expect(
      wouldRecordInputChangeExistingRecord({ recordInput, existingRecord }),
    ).toBe(true);
  });

  it('should see a change when the existing record is deleted', () => {
    expect(
      wouldRecordInputChangeExistingRecord({
        recordInput: { jobTitle: 'Engineer' },
        existingRecord: { ...existingRecord, deletedAt: new Date() },
      }),
    ).toBe(true);
  });
});
