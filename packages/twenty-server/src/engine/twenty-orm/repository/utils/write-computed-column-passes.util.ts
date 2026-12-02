import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  buildStoredComputedColumnsUpdateStatement,
  STORED_COMPUTED_COLUMNS_RECORD_IDS_PARAMETER,
} from 'src/engine/twenty-orm/sql/utils/build-stored-computed-columns-update-statement.util';
import {
  type WorkspaceStoredComputedColumnPass,
  type WorkspaceTableShape,
} from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

// Returns, per record, the columns the passes changed; a record no pass changed is left out
export const writeComputedColumnPasses = async ({
  tableShape,
  getTableShape,
  computedColumnPasses,
  recordIds,
  shouldMaintainUpdatedAt,
  executeRaw,
}: {
  tableShape: WorkspaceTableShape;
  getTableShape: (objectMetadataId: string) => WorkspaceTableShape;
  computedColumnPasses: WorkspaceStoredComputedColumnPass[];
  recordIds: string[];
  shouldMaintainUpdatedAt: boolean;
  executeRaw: (
    sql: string,
    parameters: Record<string, unknown>,
  ) => Promise<ObjectRecord[]>;
}): Promise<ObjectRecord[]> => {
  const writtenRecordById = new Map<string, ObjectRecord>();

  if (recordIds.length === 0) {
    return [];
  }

  for (const storedComputedColumnPass of computedColumnPasses) {
    const sql = buildStoredComputedColumnsUpdateStatement({
      tableShape,
      storedComputedColumnPass,
      getTableShape,
      shouldMaintainUpdatedAt,
    });

    if (!isDefined(sql)) {
      continue;
    }

    const writtenRecords = await executeRaw(sql, {
      [STORED_COMPUTED_COLUMNS_RECORD_IDS_PARAMETER]: recordIds,
    });

    for (const writtenRecord of writtenRecords) {
      writtenRecordById.set(writtenRecord.id, {
        ...writtenRecordById.get(writtenRecord.id),
        ...writtenRecord,
      });
    }
  }

  return [...writtenRecordById.values()];
};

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
