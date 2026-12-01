import { describe, expect, it } from 'vitest';

import { formatTargetRecords } from '../formatTargetRecords';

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

  it('counts records it could not name', () => {
    expect(formatTargetRecords({ labels: [], totalCount: 3 })).toBe(
      '3 records',
    );
  });
});
