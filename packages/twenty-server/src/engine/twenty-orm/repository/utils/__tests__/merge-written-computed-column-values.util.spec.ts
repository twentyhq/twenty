import { mergeWrittenComputedColumnValues } from 'src/engine/twenty-orm/repository/utils/merge-written-computed-column-values.util';

describe('mergeWrittenComputedColumnValues', () => {
  const formatRecords = jest.fn((rawRecords) =>
    rawRecords.map((record: Record<string, unknown>) => ({
      ...record,
      formatted: true,
    })),
  );

  it('should overlay the returned columns of written records only', () => {
    const records = mergeWrittenComputedColumnValues({
      records: [
        { id: 'one', name: 'Acme', total: 0 },
        { id: 'two', name: 'Globex', total: 5 },
      ],
      writtenComputedRecords: [{ id: 'one', total: 1, hidden: 'secret' }],
      columnNames: ['name', 'total'],
      formatRecords,
    });

    expect(records).toEqual([
      { id: 'one', name: 'Acme', total: 1, formatted: true },
      { id: 'two', name: 'Globex', total: 5 },
    ]);
  });

  it('should return the records unchanged when nothing was written', () => {
    const records = [{ id: 'one', total: 0 }];

    expect(
      mergeWrittenComputedColumnValues({
        records,
        writtenComputedRecords: [],
        columnNames: ['total'],
        formatRecords,
      }),
    ).toBe(records);
  });
});
