import { type FormulaAggregateFunctionName } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FORMULA_JOIN_MAXIMUM_VALUE_COUNT } from 'src/engine/metadata-modules/formula-field/constants/formula-join-maximum-value-count.constant';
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
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

const assertAggregatedValueOrThrow = ({
  functionName,
  aggregatedValue,
}: {
  functionName: Exclude<
    FormulaAggregateFunctionName,
    'count' | 'countUnique' | 'join'
  >;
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

// Oldest related record first, empty values skipped, and the values past the cap counted as "+N"
const compileJoinSql = ({
  aggregatedValue,
  alias,
  fromSql,
}: {
  aggregatedValue: FormulaSqlValue;
  alias: string;
  fromSql: string;
}): string => {
  const valueSql = toTextSqlOrThrow({
    value: aggregatedValue,
    usage: 'join()',
  });
  const valuesSql = `${escapeIdentifier(`${alias}_values`)}."values"`;
  const separatorSql = `'${FORMULA_JOIN_SEPARATOR}'`;
  const maximumValueCount = FORMULA_JOIN_MAXIMUM_VALUE_COUNT;

  return `(SELECT NULLIF(CONCAT_WS(${separatorSql}, array_to_string(trim_array(${valuesSql}, GREATEST(cardinality(${valuesSql}) - ${maximumValueCount}, 0)), ${separatorSql}), CASE WHEN cardinality(${valuesSql}) > ${maximumValueCount} THEN '+' || (cardinality(${valuesSql}) - ${maximumValueCount})::text END), '') FROM (SELECT array_remove(array_remove(ARRAY_AGG(${valueSql} ORDER BY ${quoteColumn(alias, 'createdAt')}, ${quoteColumn(alias, 'id')}), NULL), '') AS "values" ${fromSql}) AS ${escapeIdentifier(`${alias}_values`)})`;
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

  if (aggregate.functionName === 'count') {
    return {
      sql: `(SELECT COUNT(*)::numeric ${fromSql})`,
      type: 'number',
      isNeverNull: true,
    };
  }

  const { functionName: valueFunctionName, aggregatedValue } = aggregate;

  if (valueFunctionName === 'join') {
    return {
      sql: compileJoinSql({ aggregatedValue, alias, fromSql }),
      type: 'text',
    };
  }

  if (valueFunctionName === 'countUnique') {
    // Compared as text, as join() lists them, so an empty text is not counted as a value
    const valueSql = toTextSqlOrThrow({
      value: aggregatedValue,
      usage: 'countUnique()',
    });

    return {
      sql: `(SELECT COUNT(DISTINCT NULLIF(${valueSql}, ''))::numeric ${fromSql})`,
      type: 'number',
      isNeverNull: true,
    };
  }

  const { sql, type } = assertAggregatedValueOrThrow({
    functionName: valueFunctionName,
    aggregatedValue,
  });

  return {
    sql: `(SELECT ${valueFunctionName.toUpperCase()}(${sql}) ${fromSql})`,
    type,
  };
};
