import { type ObjectRecord } from 'twenty-shared/types';

// The write's RETURNING ran before the passes; a record they left out kept the value it read
export const mergeWrittenComputedColumnValues = ({
  records,
  writtenComputedRecords,
  columnNames,
  formatRecords,
}: {
  records: ObjectRecord[];
  writtenComputedRecords: ObjectRecord[];
  columnNames: string[];
  formatRecords: (rawRecords: Record<string, unknown>[]) => ObjectRecord[];
}): ObjectRecord[] => {
  if (writtenComputedRecords.length === 0) {
    return records;
  }

  const returnedColumnNames = new Set(['id', ...columnNames]);
  const computedRecordById = new Map(
    formatRecords(
      writtenComputedRecords.map((writtenComputedRecord) =>
        Object.fromEntries(
          Object.entries(writtenComputedRecord).filter(([columnName]) =>
            returnedColumnNames.has(columnName),
          ),
        ),
      ),
    ).map((computedRecord) => [computedRecord.id, computedRecord]),
  );

  return records.map((record) => ({
    ...record,
    ...computedRecordById.get(record.id),
  }));
};
