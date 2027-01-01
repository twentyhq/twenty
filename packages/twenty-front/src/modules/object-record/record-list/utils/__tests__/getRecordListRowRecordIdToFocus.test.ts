import { getRecordListRowRecordIdToFocus } from '@/object-record/record-list/utils/getRecordListRowRecordIdToFocus';

describe('getRecordListRowRecordIdToFocus', () => {
  const recordIds = ['first', 'second', 'third'];

  it('returns nothing for an empty list', () => {
    expect(
      getRecordListRowRecordIdToFocus({
        recordIds: [],
        focusedRecordId: null,
        direction: 'down',
      }),
    ).toBeUndefined();
  });

  it.each([null, 'no-longer-in-the-list'])(
    'starts from the first row when the focused record is %s',
    (focusedRecordId) => {
      expect(
        getRecordListRowRecordIdToFocus({
          recordIds,
          focusedRecordId,
          direction: 'up',
        }),
      ).toBe('first');
    },
  );

  it.each([
    { focusedRecordId: 'second', direction: 'down', expected: 'third' },
    { focusedRecordId: 'second', direction: 'up', expected: 'first' },
    { focusedRecordId: 'third', direction: 'down', expected: 'third' },
    { focusedRecordId: 'first', direction: 'up', expected: 'first' },
  ] as const)(
    'moves $direction from $focusedRecordId to $expected',
    ({ focusedRecordId, direction, expected }) => {
      expect(
        getRecordListRowRecordIdToFocus({
          recordIds,
          focusedRecordId,
          direction,
        }),
      ).toBe(expected);
    },
  );
});
