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

export type MutationStatementState = {
  alias: string;
  tableShape: WorkspaceTableShape;
  kind: MutationKind;
  setClauses: SetClause[];
  whereClauses: WhereClause[];
  rowAccessConditions: string[];
  includeDeleted: boolean;
  returningColumns: string[];
  recordValuesParameterName?: string;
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
  recordValuesParameterName,
}: Pick<MutationStatementState, 'tableShape'> & {
  recordValuesParameterName: string;
}): string =>
  `FROM jsonb_populate_recordset(NULL::${buildQuotedTableName({ tableShape })}, :${recordValuesParameterName}::jsonb) AS ${escapeIdentifier(MUTATION_RECORD_VALUES_ALIAS)}`;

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

const buildUpdateWhereExpression = (state: MutationStatementState): string => {
  const whereExpression = buildWhereExpression(state);

  if (!isDefined(state.recordValuesParameterName)) {
    return whereExpression;
  }

  const recordValuesJoinPredicate = `${quoteColumn(state.alias, 'id')} = ${quoteColumn(MUTATION_RECORD_VALUES_ALIAS, 'id')}`;

  return whereExpression.length > 0
    ? `(${whereExpression}) AND ${recordValuesJoinPredicate}`
    : recordValuesJoinPredicate;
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

  const whereExpression = buildUpdateWhereExpression(state);

  return [
    `UPDATE ${buildTableReference(state)}`,
    buildSetClause(state),
    isDefined(state.recordValuesParameterName)
      ? buildRecordValuesSource({
          tableShape: state.tableShape,
          recordValuesParameterName: state.recordValuesParameterName,
        })
      : '',
    whereExpression.length > 0 ? `WHERE ${whereExpression}` : '',
    returningClause,
  ]
    .filter((part) => part.length > 0)
    .join(' ');
};
