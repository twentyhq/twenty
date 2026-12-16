import { isCurrentRecordViewFilter } from '@/utils/views/isCurrentRecordViewFilter';

describe('isCurrentRecordViewFilter', () => {
  it('matches a filter on the current record', () => {
    expect(
      isCurrentRecordViewFilter({
        value: JSON.stringify({
          selectedRecordIds: [],
          isCurrentRecordSelected: true,
        }),
      }),
    ).toBe(true);
  });

  it('protects mixed selections in the filter editor but rejects them as an exclusive record scope', () => {
    const value = {
      isCurrentRecordSelected: true,
      selectedRecordIds: ['another-record'],
    };
    expect(isCurrentRecordViewFilter({ value: JSON.stringify(value) })).toBe(
      true,
    );
    expect(
      isCurrentRecordViewFilter({ value, isExclusiveSelectionRequired: true }),
    ).toBe(false);
  });

  it.each([
    JSON.stringify({ selectedRecordIds: ['record-id'] }),
    JSON.stringify({
      selectedRecordIds: [],
      isCurrentWorkspaceMemberSelected: true,
    }),
    'Acme',
    '',
  ])('does not match %j', (value) => {
    expect(isCurrentRecordViewFilter({ value })).toBe(false);
  });
});
