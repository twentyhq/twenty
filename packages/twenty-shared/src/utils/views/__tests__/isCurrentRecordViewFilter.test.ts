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

  it('matches a filter on the current record stored as an object', () => {
    expect(
      isCurrentRecordViewFilter({
        value: {
          isCurrentRecordSelected: true,
          selectedRecordIds: [],
        },
      }),
    ).toBe(true);
  });

  it.each([
    { selectedRecordIds: ['record-id'] },
    { selectedRecordIds: [], isCurrentRecordSelected: false },
  ])('does not match the relation filter object %j', (value) => {
    expect(isCurrentRecordViewFilter({ value })).toBe(false);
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
