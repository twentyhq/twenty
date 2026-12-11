import { getRecordPositionInView } from '@/object-record/record-show/utils/getRecordPositionInView';

it('keeps the previous complete position only for the same record', () => {
  const record = { objectNameSingular: 'company', objectRecordId: 'one' };
  const position = getRecordPositionInView({
    record,
    previous: null,
    countBefore: 2,
    totalCount: 5,
  });
  expect(position).toEqual({ ...record, rankInView: 2, totalCount: 5 });
  expect(
    getRecordPositionInView({ record, previous: position, countBefore: 1 }),
  ).toBe(position);
  expect(
    getRecordPositionInView({
      record: { ...record, objectRecordId: 'two' },
      previous: position,
    }),
  ).toBeNull();
});
