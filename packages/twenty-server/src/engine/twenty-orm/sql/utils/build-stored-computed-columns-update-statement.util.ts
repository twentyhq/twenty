import { isDefined } from 'twenty-shared/utils';

import { NO_RECORD_READ_RESTRICTIONS } from 'src/engine/permissions/constants/no-record-read-restrictions.constant';
import { buildComputedTableSource } from 'src/engine/twenty-orm/sql/utils/build-computed-table-source.util';
import {
  quoteColumn,
  quoteTable,
} from 'src/engine/twenty-orm/sql/utils/build-select-statement.util';
import {
  type WorkspaceStoredComputedColumnPass,
  type WorkspaceTableShape,
} from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

const TARGET_ALIAS = 'target';
const UPDATED_AT_COLUMN_NAME = 'updatedAt';
const SOURCE_ALIAS = 'source';
const COMPUTED_ALIAS = 'computed';

export const STORED_COMPUTED_COLUMNS_RECORD_IDS_PARAMETER = 'recordIds';

export const buildStoredComputedColumnsUpdateStatement = ({
  tableShape,
  storedComputedColumnPass,
  getTableShape,
  shouldMaintainUpdatedAt,
}: {
  tableShape: WorkspaceTableShape;
  storedComputedColumnPass: WorkspaceStoredComputedColumnPass;
  getTableShape: (objectMetadataId: string) => WorkspaceTableShape;
  shouldMaintainUpdatedAt: boolean;
}): string | undefined => {
  // A stored formula is a value of the record, computed whoever reads it
  const computedTableSource = buildComputedTableSource({
    tableShape: { ...tableShape, ...storedComputedColumnPass },
    getTableShape,
    recordReadRestrictions: NO_RECORD_READ_RESTRICTIONS,
    permissions: undefined,
  });

  if (!isDefined(computedTableSource)) {
    return undefined;
  }

  const columnNames = storedComputedColumnPass.computedColumnShapes.map(
    ({ columnName }) => columnName,
  );
  const renderColumns = (alias: string) =>
    columnNames.map((columnName) => quoteColumn(alias, columnName)).join(', ');

  return [
    `UPDATE ${quoteTable(tableShape)} AS ${escapeIdentifier(TARGET_ALIAS)}`,
    `SET ${[
      ...columnNames.map(
        (columnName) =>
          `${escapeIdentifier(columnName)} = ${quoteColumn(SOURCE_ALIAS, columnName)}`,
      ),
      ...(shouldMaintainUpdatedAt &&
      isDefined(tableShape.columnShapeByColumnName[UPDATED_AT_COLUMN_NAME])
        ? [`${escapeIdentifier(UPDATED_AT_COLUMN_NAME)} = CURRENT_TIMESTAMP`]
        : []),
    ].join(', ')}`,
    // OFFSET 0 keeps the planner from inlining the source, which would compute each expression once to compare and once to write
    `FROM (SELECT * FROM ${computedTableSource} AS ${escapeIdentifier(COMPUTED_ALIAS)}`,
    `WHERE ${quoteColumn(COMPUTED_ALIAS, 'id')} = ANY(:${STORED_COMPUTED_COLUMNS_RECORD_IDS_PARAMETER}) OFFSET 0) AS ${escapeIdentifier(SOURCE_ALIAS)}`,
    `WHERE ${quoteColumn(TARGET_ALIAS, 'id')} = ${quoteColumn(SOURCE_ALIAS, 'id')}`,
    // A deleted record is recomputed when it is restored
    ...(tableShape.hasDeletedAtColumn
      ? [`AND ${quoteColumn(TARGET_ALIAS, 'deletedAt')} IS NULL`]
      : []),
    `AND (${renderColumns(TARGET_ALIAS)}) IS DISTINCT FROM (${renderColumns(SOURCE_ALIAS)})`,
    `RETURNING ${['id', ...columnNames]
      .map(
        (columnName) =>
          `${quoteColumn(TARGET_ALIAS, columnName)} AS ${escapeIdentifier(columnName)}`,
      )
      .join(', ')}`,
  ].join(' ');
};
