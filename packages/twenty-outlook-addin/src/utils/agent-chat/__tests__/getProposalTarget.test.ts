import { describe, expect, it } from 'vitest';

import { formatTargetRecords } from '../formatTargetRecords';
import { getProposalFields } from '../getProposalFields';
import { getProposalTarget } from '../getProposalTarget';

const recordId = 'd4759253-de06-415b-bca6-ede94a586804';

describe('getProposalTarget', () => {
  it('reads the record an update applies to, and shows its changes flat', () => {
    const proposalArguments = {
      objectName: 'person',
      id: recordId,
      data: { jobTitle: null },
    };

    expect(getProposalTarget({ proposalArguments })).toEqual({
      type: 'ids',
      ids: [recordId],
    });
    expect(getProposalFields(proposalArguments)).toMatchObject([
      { name: 'jobTitle', value: 'Empty', isEmpty: true },
    ]);
  });

  it('reads the filter of a delete and the ids of a merge', () => {
    const filter = { id: { in: [recordId] } };

    expect(
      getProposalTarget({
        proposalArguments: { objectName: 'person', filter },
      }),
    ).toEqual({
      type: 'filter',
      filter,
    });
    expect(
      getProposalTarget({
        proposalArguments: { objectName: 'person', ids: [recordId, recordId] },
      }),
    ).toEqual({ type: 'ids', ids: [recordId, recordId] });
    expect(getProposalFields({ objectName: 'person', filter })).toEqual([]);
  });

  it('falls back to the record the proposal itself names', () => {
    expect(
      getProposalTarget({
        proposalArguments: { objectName: 'person' },
        proposalRecordId: recordId,
      }),
    ).toEqual({ type: 'ids', ids: [recordId] });
  });

  it('has no target when creating', () => {
    expect(
      getProposalTarget({
        proposalArguments: { objectName: 'person', records: [{ name: 'Ada' }] },
      }),
    ).toBeNull();
  });
});

describe('formatTargetRecords', () => {
  it('names the first records and counts the rest', () => {
    expect(
      formatTargetRecords({
        labels: ['Grace Hopper', 'Ada Lovelace'],
        totalCount: 5,
      }),
    ).toBe('Grace Hopper, Ada Lovelace and 3 more');
    expect(formatTargetRecords({ labels: [], totalCount: 0 })).toBe(
      'No matching records',
    );
  });
});
