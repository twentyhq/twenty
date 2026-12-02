import { isDefined } from 'twenty-shared/utils';

import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';
import {
  TwentyOrmException,
  TwentyOrmExceptionCode,
} from 'src/engine/twenty-orm/exceptions/twenty-orm.exception';
import { MUTATION_RECORD_VALUES_ALIAS } from 'src/engine/twenty-orm/sql/constants/mutation-record-values-alias.constant';
import { buildColumnResultAlias } from 'src/engine/twenty-orm/sql/utils/build-column-result-alias.util';
import {
  quoteColumn,
  renderWhereExpressionWithRowAccess,
  type WhereClause,
} from 'src/engine/twenty-orm/sql/utils/build-select-statement.util';
import { type WorkspaceTableShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

export type MutationKind = 'update' | 'delete' | 'soft-delete' | 'restore';

export type SetClause = {
  columnName: string;
  valueExpression: string;
};

export type MutationRecordValuesSource = {
  columnNames: string[];
  parameterRows: string[][];
};

export type MutationStatementState = {
  alias: string;
  tableShape: WorkspaceTableShape;
  kind: MutationKind;
  setClauses: SetClause[];
  whereClauses: WhereClause[];
  rowAccessConditions: string[];
  includeDeleted: boolean;
  returningColumns: string[];
  recordValues?: MutationRecordValuesSource;
};

const buildReturningClause = (state: MutationStatementState): string => {
  if (state.returningColumns.length === 0) {
    return '';
  }

  const expressions = state.returningColumns.map(
    (columnName) =>
      `${quoteColumn(state.alias, columnName)} AS ${escapeIdentifier(
        buildColumnResultAlias(state.alias, columnName),
      )}`,
  );

  return `RETURNING ${expressions.join(', ')}`;
};

const buildQuotedTableName = ({
  tableShape,
}: Pick<MutationStatementState, 'tableShape'>): string =>
  `${escapeIdentifier(tableShape.schemaName)}.${escapeIdentifier(
    tableShape.tableName,
  )}`;

const buildTableReference = (state: MutationStatementState): string =>
  `${buildQuotedTableName(state)} AS ${escapeIdentifier(state.alias)}`;

const buildRecordValuesSource = ({
  tableShape,
  recordValues: { columnNames, parameterRows },
}: {
  tableShape: WorkspaceTableShape;
  recordValues: MutationRecordValuesSource;
}): string => {
  const columnIdentifiers = columnNames.map(escapeIdentifier);
  const tableName = buildQuotedTableName({ tableShape });

  // One typed row makes PostgreSQL infer every bound value's physical column type.
  const rows = parameterRows.map((parameterNames, rowIndex) => {
    const values = parameterNames.map((parameterName, columnIndex) =>
      rowIndex === 0
        ? `COALESCE(:${parameterName}, (NULL::${tableName}).${columnIdentifiers[columnIndex]})`
        : `:${parameterName}`,
    );

    return `(${values.join(', ')})`;
  });

  return `FROM (VALUES ${rows.join(', ')}) AS ${escapeIdentifier(MUTATION_RECORD_VALUES_ALIAS)} (${columnIdentifiers.join(', ')})`;
};

const buildSetClause = (state: MutationStatementState): string =>
  `SET ${state.setClauses
    .map(
      (setClause) =>
        `${escapeIdentifier(setClause.columnName)} = ${setClause.valueExpression}`,
    )
    .join(', ')}`;

const buildWhereExpression = (state: MutationStatementState): string => {
  const filterExpression = renderWhereExpressionWithRowAccess({
    whereClauses: state.whereClauses,
    rowAccessConditions: state.rowAccessConditions,
  });
  const shouldSkipTrashedRows =
    state.kind === 'soft-delete' &&
    !state.includeDeleted &&
    state.tableShape.hasDeletedAtColumn;

  if (!shouldSkipTrashedRows) {
    return filterExpression;
  }

  const liveRowPredicate = `${quoteColumn(state.alias, 'deletedAt')} IS NULL`;

  return filterExpression.length > 0
    ? `(${filterExpression}) AND ${liveRowPredicate}`
    : liveRowPredicate;
};

const buildUpdateFromAndWhereClauses = (
  state: MutationStatementState,
): string => {
  const whereExpression = buildWhereExpression(state);
  const whereClause =
    whereExpression.length > 0 ? `WHERE ${whereExpression}` : '';

  if (!isDefined(state.recordValues)) {
    return whereClause;
  }

  const targetId = quoteColumn(state.alias, 'id');
  const recordValuesAlias = escapeIdentifier(MUTATION_RECORD_VALUES_ALIAS);
  const matchById = `${targetId} = ${quoteColumn(MUTATION_RECORD_VALUES_ALIAS, 'id')}`;

  // Overlapping batches must acquire target row locks in the same order.
  return [
    `FROM (SELECT ${recordValuesAlias}.*`,
    buildRecordValuesSource({
      tableShape: state.tableShape,
      recordValues: state.recordValues,
    }),
    `JOIN ${buildTableReference(state)} ON ${matchById}`,
    whereClause,
    `ORDER BY ${targetId} FOR NO KEY UPDATE OF ${escapeIdentifier(state.alias)}) AS ${recordValuesAlias}`,
    `WHERE ${matchById}`,
  ]
    .filter((part) => part.length > 0)
    .join(' ');
};

export const buildMutationStatement = (
  state: MutationStatementState,
): string => {
  const returningClause = buildReturningClause(state);

  if (state.kind === 'delete') {
    const whereExpression = buildWhereExpression(state);

    return [
      `DELETE FROM ${buildTableReference(state)}`,
      whereExpression.length > 0 ? `WHERE ${whereExpression}` : '',
      returningClause,
    ]
      .filter((part) => part.length > 0)
      .join(' ');
  }

  if (state.setClauses.length === 0) {
    throw new TwentyOrmException(
      `An UPDATE on "${state.tableShape.nameSingular}" needs at least one column to set`,
      TwentyOrmExceptionCode.INVALID_QUERY,
    );
  }

  return [
    `UPDATE ${buildTableReference(state)}`,
    buildSetClause(state),
    buildUpdateFromAndWhereClauses(state),
    returningClause,
  ]
    .filter((part) => part.length > 0)
    .join(' ');
};
