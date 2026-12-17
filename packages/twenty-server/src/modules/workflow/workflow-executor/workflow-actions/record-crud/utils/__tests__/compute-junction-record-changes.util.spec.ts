import { computeJunctionRecordChanges } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/compute-junction-record-changes.util';

const NOTE_ID = 'note-id';

const linkTo = ({
  targetPersonId = null,
  targetCompanyId = null,
}: {
  targetPersonId?: string | null;
  targetCompanyId?: string | null;
}) => ({ noteId: NOTE_ID, targetPersonId, targetCompanyId });

describe('computeJunctionRecordChanges', () => {
  it('keeps links that stay, deletes dropped ones and creates new ones', () => {
    expect(
      computeJunctionRecordChanges({
        existingJunctionRecords: [
          { id: 'kept', ...linkTo({ targetPersonId: 'person-1' }) },
          { id: 'dropped', ...linkTo({ targetCompanyId: 'company-1' }) },
        ],
        desiredJunctionRecords: [
          linkTo({ targetPersonId: 'person-1' }),
          linkTo({ targetCompanyId: 'company-2' }),
        ],
      }),
    ).toEqual({
      junctionRecordIdsToDelete: ['dropped'],
      junctionRecordsToCreate: [linkTo({ targetCompanyId: 'company-2' })],
    });
  });

  it('deletes every link when no record is desired', () => {
    expect(
      computeJunctionRecordChanges({
        existingJunctionRecords: [
          { id: 'first', ...linkTo({ targetPersonId: 'person-1' }) },
          { id: 'second', ...linkTo({ targetPersonId: 'person-2' }) },
        ],
        desiredJunctionRecords: [],
      }),
    ).toEqual({
      junctionRecordIdsToDelete: ['first', 'second'],
      junctionRecordsToCreate: [],
    });
  });

  it('creates a link listed twice only once', () => {
    expect(
      computeJunctionRecordChanges({
        existingJunctionRecords: [],
        desiredJunctionRecords: [
          linkTo({ targetPersonId: 'person-1' }),
          linkTo({ targetPersonId: 'person-1' }),
        ],
      }).junctionRecordsToCreate,
    ).toEqual([linkTo({ targetPersonId: 'person-1' })]);
  });

  it('compares only the columns the desired records set', () => {
    expect(
      computeJunctionRecordChanges({
        existingJunctionRecords: [
          {
            id: 'kept',
            ...linkTo({ targetPersonId: 'person-1' }),
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        desiredJunctionRecords: [linkTo({ targetPersonId: 'person-1' })],
      }),
    ).toEqual({ junctionRecordIdsToDelete: [], junctionRecordsToCreate: [] });
  });
});
