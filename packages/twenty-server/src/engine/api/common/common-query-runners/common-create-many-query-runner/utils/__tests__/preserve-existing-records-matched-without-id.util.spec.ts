import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { preserveExistingRecordsMatchedWithoutId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/preserve-existing-records-matched-without-id.util';

describe('preserveExistingRecordsMatchedWithoutId', () => {
  const existingRecords: PartialObjectRecordWithId[] = [
    {
      id: 'r1',
      emails: { primaryEmail: 'alpha@example.com', additionalEmails: [] },
      jobTitle: 'Head of Sales',
      deletedAt: null,
    },
    {
      id: 'r2',
      emails: { primaryEmail: 'beta@example.com', additionalEmails: [] },
      jobTitle: 'Engineer',
      deletedAt: null,
    },
    {
      id: 'r3',
      emails: { primaryEmail: 'gamma@example.com', additionalEmails: [] },
      jobTitle: 'Designer',
      deletedAt: null,
    },
  ];

  const matchedRecords: PartialObjectRecordWithId[] = [
    {
      id: 'r1',
      emails: { primaryEmail: 'alpha@example.com' },
      jobTitle: 'Former employee',
    },
    {
      id: 'r2',
      emails: { primaryEmail: 'beta@example.com' },
      jobTitle: 'Engineer',
    },
    { id: 'r3', jobTitle: 'Lead designer' },
  ];

  it('should update every matched record when preservation is off', () => {
    expect(
      preserveExistingRecordsMatchedWithoutId({
        shouldPreserve: false,
        matchedRecords,
        existingRecords,
        existingRecordIdsMatchedWithoutId: ['r1', 'r2'],
      }),
    ).toEqual({
      recordsToUpdate: matchedRecords,
      preservedExistingRecords: [],
    });
  });

  it('should not update records matched through a unique field and say which would have changed', () => {
    const { recordsToUpdate, preservedExistingRecords } =
      preserveExistingRecordsMatchedWithoutId({
        shouldPreserve: true,
        matchedRecords,
        existingRecords,
        existingRecordIdsMatchedWithoutId: ['r1', 'r2'],
      });

    expect(recordsToUpdate).toEqual([{ id: 'r3', jobTitle: 'Lead designer' }]);
    expect(preservedExistingRecords).toEqual([
      { existingRecord: existingRecords[0], wouldHaveChanged: true },
      { existingRecord: existingRecords[1], wouldHaveChanged: false },
    ]);
  });

  it('should still update records addressed by their id', () => {
    const { recordsToUpdate, preservedExistingRecords } =
      preserveExistingRecordsMatchedWithoutId({
        shouldPreserve: true,
        matchedRecords,
        existingRecords,
        existingRecordIdsMatchedWithoutId: [],
      });

    expect(recordsToUpdate).toEqual(matchedRecords);
    expect(preservedExistingRecords).toEqual([]);
  });
});
