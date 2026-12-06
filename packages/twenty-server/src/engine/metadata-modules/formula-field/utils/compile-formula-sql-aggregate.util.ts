import { FORMULA_JOIN_MAXIMUM_VALUE_COUNT } from 'twenty-shared/constants';
import { type FormulaAggregateFunctionName } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FORMULA_JOIN_SEPARATOR } from 'src/engine/metadata-modules/formula-field/constants/formula-join-separator.constant';
import { FormulaSqlCompilationException } from 'src/engine/metadata-modules/formula-field/exceptions/formula-sql-compilation.exception';
import { type FormulaSqlAggregationSource } from 'src/engine/metadata-modules/formula-field/types/formula-sql-aggregation-source.type';
import { type FormulaSqlValue } from 'src/engine/metadata-modules/formula-field/types/formula-sql-value.type';
import { getFormulaSqlAggregateAlias } from 'src/engine/metadata-modules/formula-field/utils/get-formula-sql-aggregate-alias.util';
import {
  assertFormulaSqlTypeOrThrow,
  describeFormulaSqlType,
  toTextSqlOrThrow,
} from 'src/engine/metadata-modules/formula-field/utils/formula-sql-values.util';
import { quoteColumn } from 'src/engine/twenty-orm/sql/utils/build-select-statement.util';
import { COMPUTED_COLUMN_RECORD_ALIAS } from 'src/engine/twenty-orm/table-shape/constants/computed-column-record-alias.constant';
import {
  escapeIdentifier,
  escapeLiteral,
} from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

const assertAggregatedValueOrThrow = ({
  functionName,
  aggregatedValue,
}: {
  functionName: 'sum' | 'avg' | 'min' | 'max';
  aggregatedValue: FormulaSqlValue;
}): FormulaSqlValue => {
  const usage = `${functionName}()`;

  if (functionName === 'sum' || functionName === 'avg') {
    return assertFormulaSqlTypeOrThrow({
      value: aggregatedValue,
      type: 'number',
      usage,
    });
  }

  if (
    aggregatedValue.type !== 'number' &&
    aggregatedValue.type !== 'date' &&
    aggregatedValue.type !== 'dateTime'
  ) {
    throw new FormulaSqlCompilationException({
      message: `${usage} needs a number or a date, but got ${describeFormulaSqlType(aggregatedValue.type)}`,
    });
  }

  return aggregatedValue;
};

export type FormulaSqlAggregate =
  | { functionName: 'count' }
  | {
      functionName: Exclude<FormulaAggregateFunctionName, 'count'>;
      aggregatedValue: FormulaSqlValue;
    };

type FormulaSqlRelatedValues = {
  alias: string;
  valueTextSql: string;
  nonEmptyFromSql: string;
};

// The aggregates that read related values as text treat an empty text as no value
const getFormulaSqlRelatedValues = ({
  functionName,
  aggregatedValue,
  alias,
  fromSql,
}: {
  functionName: FormulaAggregateFunctionName;
  aggregatedValue: FormulaSqlValue;
  alias: string;
  fromSql: string;
}): FormulaSqlRelatedValues => {
  const valueTextSql = toTextSqlOrThrow({
    value: aggregatedValue,
    usage: `${functionName}()`,
  });

  return {
    alias,
    valueTextSql,
    nonEmptyFromSql: `${fromSql} AND NULLIF(${valueTextSql}, '') IS NOT NULL`,
  };
};

const buildCreationOrderSql = (alias: string, direction: 'ASC' | 'DESC') =>
  `${quoteColumn(alias, 'createdAt')} ${direction}, ${quoteColumn(alias, 'id')} ${direction}`;

// The values past the cap are only counted, so a large relation is never collected in full
const compileJoinSql = ({
  alias,
  valueTextSql,
  nonEmptyFromSql,
}: FormulaSqlRelatedValues): string => {
  const separatorSql = escapeLiteral(FORMULA_JOIN_SEPARATOR);
  const joinedValuesSql = `array_to_string(ARRAY(SELECT ${valueTextSql} ${nonEmptyFromSql} ORDER BY ${buildCreationOrderSql(alias, 'ASC')} LIMIT ${FORMULA_JOIN_MAXIMUM_VALUE_COUNT}), ${separatorSql})`;
  const leftOutCountSql = `(SELECT '+' || (COUNT(*) - ${FORMULA_JOIN_MAXIMUM_VALUE_COUNT})::text ${nonEmptyFromSql} HAVING COUNT(*) > ${FORMULA_JOIN_MAXIMUM_VALUE_COUNT})`;

  return `NULLIF(CONCAT_WS(${separatorSql}, ${joinedValuesSql}, ${leftOutCountSql}), '')`;
};

export const compileFormulaSqlAggregateOrThrow = ({
  aggregate,
  relationFieldName,
  aggregationSource,
  condition,
}: {
  aggregate: FormulaSqlAggregate;
  relationFieldName: string;
  aggregationSource: FormulaSqlAggregationSource;
  condition?: FormulaSqlValue;
}): FormulaSqlValue => {
  const { functionName } = aggregate;
  const alias = getFormulaSqlAggregateAlias(relationFieldName);
  const conditionSql = isDefined(condition)
    ? ` AND (${
        assertFormulaSqlTypeOrThrow({
          value: condition,
          type: 'boolean',
          usage: `The condition of ${functionName}()`,
        }).sql
      })`
    : '';
  const fromSql = `FROM ${aggregationSource.tableSql} AS ${escapeIdentifier(alias)} WHERE ${quoteColumn(alias, aggregationSource.joinColumnName)} = ${quoteColumn(COMPUTED_COLUMN_RECORD_ALIAS, 'id')} AND ${quoteColumn(alias, 'deletedAt')} IS NULL${conditionSql}`;

  switch (aggregate.functionName) {
    case 'count':
      return {
        sql: `(SELECT COUNT(*)::numeric ${fromSql})`,
        type: 'number',
        isNeverNull: true,
      };
    case 'join':
      return {
        sql: compileJoinSql(
          getFormulaSqlRelatedValues({
            functionName,
            aggregatedValue: aggregate.aggregatedValue,
            alias,
            fromSql,
          }),
        ),
        type: 'text',
      };
    case 'countUnique': {
      const { valueTextSql, nonEmptyFromSql } = getFormulaSqlRelatedValues({
        functionName,
        aggregatedValue: aggregate.aggregatedValue,
        alias,
        fromSql,
      });

      return {
        sql: `(SELECT COUNT(DISTINCT ${valueTextSql})::numeric ${nonEmptyFromSql})`,
        type: 'number',
        isNeverNull: true,
      };
    }
    case 'first':
    case 'last': {
      const { aggregatedValue } = aggregate;
      const { nonEmptyFromSql } = getFormulaSqlRelatedValues({
        functionName,
        aggregatedValue,
        alias,
        fromSql,
      });
      const direction = aggregate.functionName === 'first' ? 'ASC' : 'DESC';
      const sql = `(SELECT ${aggregatedValue.sql} ${nonEmptyFromSql} ORDER BY ${buildCreationOrderSql(alias, direction)} LIMIT 1)`;

      // A formula boolean is never NULL, so a record without related values reads false
      return {
        sql:
          aggregatedValue.type === 'boolean' ? `COALESCE(${sql}, FALSE)` : sql,
        type: aggregatedValue.type,
      };
    }
    default: {
      const { sql, type } = assertAggregatedValueOrThrow({
        functionName: aggregate.functionName,
        aggregatedValue: aggregate.aggregatedValue,
      });

      return {
        sql: `(SELECT ${aggregate.functionName.toUpperCase()}(${sql}) ${fromSql})`,
        type,
      };
    }
  }
};
