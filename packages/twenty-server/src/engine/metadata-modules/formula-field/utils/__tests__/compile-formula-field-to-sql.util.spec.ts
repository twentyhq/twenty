import {
  FieldMetadataType,
  type FormulaFieldMetadataType,
  RelationType,
  type ExpressionFieldDescriptor,
} from 'twenty-shared/types';
import { buildCurrentWorkspaceMemberExpressionFields } from 'twenty-shared/utils';

import { buildFormulaSqlReferenceResolverFromDescriptors } from 'src/engine/metadata-modules/formula-field/utils/build-formula-sql-reference-resolver-from-descriptors.util';
import { compileFormulaFieldToSql } from 'src/engine/metadata-modules/formula-field/utils/compile-formula-field-to-sql.util';

const toDescriptor = ({
  name,
  type,
}: {
  name: string;
  type: FieldMetadataType;
}): ExpressionFieldDescriptor => ({
  name,
  type,
  universalIdentifier: `${name}-uid`,
});

const FIELDS: ExpressionFieldDescriptor[] = [
  toDescriptor({ name: 'name', type: FieldMetadataType.TEXT }),
  toDescriptor({ name: 'price', type: FieldMetadataType.NUMBER }),
  toDescriptor({ name: 'isActive', type: FieldMetadataType.BOOLEAN }),
  toDescriptor({ name: 'createdAt', type: FieldMetadataType.DATE_TIME }),
  toDescriptor({ name: 'dueDate', type: FieldMetadataType.DATE }),
  toDescriptor({ name: 'tags', type: FieldMetadataType.MULTI_SELECT }),
  toDescriptor({ name: 'stage', type: FieldMetadataType.SELECT }),
  toDescriptor({ name: 'amount', type: FieldMetadataType.CURRENCY }),
  toDescriptor({ name: 'payload', type: FieldMetadataType.RAW_JSON }),
  {
    ...toDescriptor({ name: 'supplier', type: FieldMetadataType.RELATION }),
    relationType: RelationType.MANY_TO_ONE,
    relationTargetFields: [
      toDescriptor({ name: 'name', type: FieldMetadataType.TEXT }),
    ],
  },
  {
    ...toDescriptor({ name: 'lines', type: FieldMetadataType.RELATION }),
    relationType: RelationType.ONE_TO_MANY,
    relationTargetFields: [
      toDescriptor({ name: 'name', type: FieldMetadataType.TEXT }),
      toDescriptor({ name: 'price', type: FieldMetadataType.NUMBER }),
      toDescriptor({ name: 'isActive', type: FieldMetadataType.BOOLEAN }),
      toDescriptor({ name: 'dueDate', type: FieldMetadataType.DATE }),
    ],
  },
  ...buildCurrentWorkspaceMemberExpressionFields({
    objectUniversalIdentifier: 'gadget',
    workspaceMemberFields: [],
  }),
];

const LINES_FROM_SQL =
  'FROM "workspace"."line" AS "aggregate_lines" WHERE "aggregate_lines"."gadgetId" = "record"."id" AND "aggregate_lines"."deletedAt" IS NULL';

const compile = ({
  type,
  expression,
  currencyCodeExpression,
}: {
  type: FormulaFieldMetadataType;
  expression: string;
  currencyCodeExpression?: string;
}) =>
  compileFormulaFieldToSql({
    fieldMetadataType: type,
    expression,
    currencyCodeExpression,
    selectEnumSqlType: '"workspace"."gadget_stage_enum"',
    resolveReference: buildFormulaSqlReferenceResolverFromDescriptors({
      fields: FIELDS,
    }),
    resolveAggregationSource: (relationFieldName) =>
      relationFieldName === 'lines'
        ? { tableSql: '"workspace"."line"', joinColumnName: 'gadgetId' }
        : undefined,
  });

describe('compileFormulaFieldToSql', () => {
  it.each<{ type: FormulaFieldMetadataType; expression: string; sql: string }>([
    {
      type: FieldMetadataType.BOOLEAN,
      expression: 'price > 10 and not isActive',
      sql: '(COALESCE("record"."price"::numeric > 10::numeric, FALSE) AND (NOT COALESCE("record"."isActive", FALSE)))',
    },
    {
      type: FieldMetadataType.BOOLEAN,
      expression: 'name == supplier.name',
      sql: '("record"."name" IS NOT DISTINCT FROM "lookup"."name")',
    },
    {
      type: FieldMetadataType.BOOLEAN,
      expression: 'isDefined(supplier) and stage in ["WON", "LOST"]',
      sql: `(("record"."supplierId" IS NOT NULL) AND COALESCE("record"."stage"::text = 'WON'::text OR "record"."stage"::text = 'LOST'::text, FALSE))`,
    },
    {
      type: FieldMetadataType.BOOLEAN,
      expression:
        'isDefined($currentWorkspaceMember) and supplier == $currentWorkspaceMember',
      sql: '((:formulaCurrentWorkspaceMemberId::uuid IS NOT NULL) AND ("record"."supplierId" IS NOT DISTINCT FROM :formulaCurrentWorkspaceMemberId::uuid))',
    },
    {
      type: FieldMetadataType.BOOLEAN,
      expression: 'dueDate < "2024-01-01" and includes(tags, "vip")',
      sql: `(COALESCE("record"."dueDate" < '2024-01-01'::date, FALSE) AND COALESCE('vip'::text = ANY("record"."tags"::text[]), FALSE))`,
    },
    {
      type: FieldMetadataType.BOOLEAN,
      expression: 'createdAt > dueDate',
      sql: `COALESCE((("record"."createdAt") AT TIME ZONE 'UTC')::date > ("record"."dueDate"), FALSE)`,
    },
    {
      type: FieldMetadataType.TEXT,
      expression: `if(isActive, name, "it's off")`,
      sql: `(CASE WHEN COALESCE("record"."isActive", FALSE) THEN "record"."name" ELSE 'it''s off'::text END)`,
    },
    {
      type: FieldMetadataType.DATE,
      expression: 'dateAdd(dueDate, 2, "QUARTER")',
      sql: `(CASE WHEN (((CASE WHEN ("record"."dueDate")::timestamp BETWEEN '0001-01-01'::timestamp AND '9999-12-31 23:59:59.999'::timestamp THEN ("record"."dueDate")::timestamp END) + make_interval(months => ((CASE WHEN trunc(2::numeric) BETWEEN -16000 AND 16000 THEN trunc(2::numeric) END) * 3)::integer))::date) BETWEEN '0001-01-01'::date AND '9999-12-31'::date THEN (((CASE WHEN ("record"."dueDate")::timestamp BETWEEN '0001-01-01'::timestamp AND '9999-12-31 23:59:59.999'::timestamp THEN ("record"."dueDate")::timestamp END) + make_interval(months => ((CASE WHEN trunc(2::numeric) BETWEEN -16000 AND 16000 THEN trunc(2::numeric) END) * 3)::integer))::date) END)`,
    },
    {
      type: FieldMetadataType.SELECT,
      expression: 'if(price > 100, "WON", "LOST")',
      sql: `(enum_range(NULL::"workspace"."gadget_stage_enum")::text[])[array_position(enum_range(NULL::"workspace"."gadget_stage_enum")::text[], (CASE WHEN COALESCE("record"."price"::numeric > 100::numeric, FALSE) THEN 'WON'::text ELSE 'LOST'::text END))]`,
    },
  ])('should compile $expression', ({ type, expression, sql }) => {
    expect(compile({ type, expression })).toEqual({
      isValid: true,
      expressions: [{ expression: sql }],
    });
  });

  it.each<{ type: FormulaFieldMetadataType; expression: string; sql: string }>([
    {
      type: FieldMetadataType.NUMBER,
      expression: 'count(lines)',
      sql: `(SELECT COUNT(*)::numeric ${LINES_FROM_SQL})`,
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'sum(lines.price, lines.isActive and price > 0)',
      sql: `(SELECT SUM("aggregate_lines"."price"::numeric) ${LINES_FROM_SQL} AND ((COALESCE("aggregate_lines"."isActive", FALSE) AND COALESCE("record"."price"::numeric > 0::numeric, FALSE))))`,
    },
    {
      type: FieldMetadataType.DATE,
      expression: 'max(lines.dueDate)',
      sql: `(SELECT MAX("aggregate_lines"."dueDate") ${LINES_FROM_SQL})`,
    },
  ])(
    'should aggregate the related records for $expression',
    ({ type, expression, sql }) => {
      const compilation = compile({ type, expression });

      expect(compilation.isValid).toBe(true);
      expect(
        compilation.isValid && compilation.expressions[0].expression,
      ).toContain(sql);
    },
  );

  it('should join the related values oldest first, skipping empty ones and counting those past the cap', () => {
    expect(
      compile({
        type: FieldMetadataType.TEXT,
        expression: 'join(lines.name, lines.isActive)',
      }),
    ).toEqual({
      isValid: true,
      expressions: [
        {
          expression: `NULLIF(CONCAT_WS(', ', array_to_string(ARRAY(SELECT "aggregate_lines"."name" ${LINES_FROM_SQL} AND (COALESCE("aggregate_lines"."isActive", FALSE)) AND NULLIF("aggregate_lines"."name", '') IS NOT NULL ORDER BY "aggregate_lines"."createdAt" ASC, "aggregate_lines"."id" ASC LIMIT 50), ', '), (SELECT '+' || (COUNT(*) - 50)::text ${LINES_FROM_SQL} AND (COALESCE("aggregate_lines"."isActive", FALSE)) AND NULLIF("aggregate_lines"."name", '') IS NOT NULL HAVING COUNT(*) > 50)), '')`,
        },
      ],
    });
  });

  it('should count the different related values, leaving out empty ones', () => {
    const compilation = compile({
      type: FieldMetadataType.NUMBER,
      expression: 'countUnique(lines.name, lines.isActive)',
    });

    expect(
      compilation.isValid && compilation.expressions[0].expression,
    ).toContain(
      `(SELECT COUNT(DISTINCT "aggregate_lines"."name")::numeric ${LINES_FROM_SQL} AND (COALESCE("aggregate_lines"."isActive", FALSE)) AND NULLIF("aggregate_lines"."name", '') IS NOT NULL)`,
    );
  });

  it.each([
    { functionName: 'first', direction: 'ASC' },
    { functionName: 'last', direction: 'DESC' },
  ])(
    'should read the $functionName related value that is not empty',
    ({ functionName, direction }) => {
      expect(
        compile({
          type: FieldMetadataType.TEXT,
          expression: `${functionName}(lines.name, lines.isActive)`,
        }),
      ).toEqual({
        isValid: true,
        expressions: [
          {
            expression: `(SELECT "aggregate_lines"."name" ${LINES_FROM_SQL} AND (COALESCE("aggregate_lines"."isActive", FALSE)) AND NULLIF("aggregate_lines"."name", '') IS NOT NULL ORDER BY "aggregate_lines"."createdAt" ${direction}, "aggregate_lines"."id" ${direction} LIMIT 1)`,
          },
        ],
      });
    },
  );

  it('should read false from last() of a boolean when no related record has one', () => {
    expect(
      compile({
        type: FieldMetadataType.BOOLEAN,
        expression: 'last(lines.isActive)',
      }),
    ).toEqual({
      isValid: true,
      expressions: [
        {
          expression: `COALESCE((SELECT COALESCE("aggregate_lines"."isActive", FALSE) ${LINES_FROM_SQL} AND NULLIF((CASE WHEN COALESCE("aggregate_lines"."isActive", FALSE) THEN 'true' ELSE 'false' END), '') IS NOT NULL ORDER BY "aggregate_lines"."createdAt" DESC, "aggregate_lines"."id" DESC LIMIT 1), FALSE)`,
        },
      ],
    });
  });

  it('should keep max of plain values a scalar function', () => {
    const compilation = compile({
      type: FieldMetadataType.NUMBER,
      expression: 'max(price, 0)',
    });

    expect(
      compilation.isValid && compilation.expressions[0].expression,
    ).toContain('GREATEST(');
  });

  it.each<{
    type: FormulaFieldMetadataType;
    expression: string;
    errorMessage: string;
  }>([
    {
      type: FieldMetadataType.NUMBER,
      expression: 'sum(lines.isActive)',
      errorMessage: 'sum() needs a number, but got true or false',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'count(supplier)',
      errorMessage:
        'count() needs a relation, for example count(tasks) or sum(deals.amount)',
    },
    {
      type: FieldMetadataType.TEXT,
      expression: 'join(lines)',
      errorMessage:
        'join() needs a relation, for example count(tasks) or sum(deals.amount)',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'join(lines.price)',
      errorMessage: 'This field needs a number, but got text',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'countUnique(lines)',
      errorMessage:
        'countUnique() needs a relation, for example count(tasks) or sum(deals.amount)',
    },
    {
      type: FieldMetadataType.BOOLEAN,
      expression: 'countUnique(lines.name)',
      errorMessage: 'This field needs true or false, but got a number',
    },
    {
      type: FieldMetadataType.TEXT,
      expression: 'first(lines)',
      errorMessage:
        'first() needs a relation, for example count(tasks) or sum(deals.amount)',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'last(lines.name)',
      errorMessage: 'This field needs a number, but got text',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'count(lines, lines.price)',
      errorMessage:
        'The condition of count() needs true or false, but got a number',
    },
  ])(
    'should refuse the aggregate $expression',
    ({ type, expression, errorMessage }) => {
      expect(compile({ type, expression })).toEqual({
        isValid: false,
        errorMessage,
      });
    },
  );

  it('should read an empty number as 0 and a division by zero as empty', () => {
    expect(
      compile({ type: FieldMetadataType.CURRENCY, expression: 'price / 0' }),
    ).toEqual({
      isValid: false,
      errorMessage: 'A currency formula needs a currency code expression',
    });
    expect(
      compile({
        type: FieldMetadataType.CURRENCY,
        expression: 'price / 0',
        currencyCodeExpression: 'amount.currencyCode',
      }),
    ).toMatchObject({
      isValid: true,
      expressions: [
        {
          compositePropertyName: 'amountMicros',
          expression: expect.stringContaining(
            'THEN floor((COALESCE("record"."price"::numeric, 0) / NULLIF(0::numeric, 0)) + 0.5) END',
          ),
        },
        {
          compositePropertyName: 'currencyCode',
          expression: expect.stringContaining('"record"."amountCurrencyCode"'),
        },
      ],
    });
  });

  it.each<{
    type: FormulaFieldMetadataType;
    expression: string;
    errorMessage: string;
  }>([
    {
      type: FieldMetadataType.NUMBER,
      expression: 'name',
      errorMessage: 'This field needs a number, but got text',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'name * 2',
      errorMessage: '"*" needs a number, but got text',
    },
    {
      type: FieldMetadataType.BOOLEAN,
      expression: 'price == name',
      errorMessage: '"==" cannot mix a number and text',
    },
    {
      type: FieldMetadataType.BOOLEAN,
      expression: 'price and isActive',
      errorMessage: '"and" needs true or false, but got a number',
    },
    {
      type: FieldMetadataType.TEXT,
      expression: 'if(isActive, name, price)',
      errorMessage: 'if cannot mix text and a number',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'dateDiff(createdAt, now, name)',
      errorMessage:
        'dateDiff needs one of "MINUTE", "HOUR", "DAY", "WEEK", "MONTH", "QUARTER", "YEAR"',
    },
    {
      type: FieldMetadataType.DATE,
      expression: 'dateAdd(name, 1, "DAY")',
      errorMessage: 'dateAdd needs a date, but got text',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'dateDiff("0000-01-01", now, "DAY")',
      errorMessage: 'dateDiff needs a date, but got text',
    },
    {
      type: FieldMetadataType.TEXT,
      expression: 'payload',
      errorMessage: '"payload" cannot be read by a formula',
    },
    {
      type: FieldMetadataType.TEXT,
      expression: 'amount',
      errorMessage: '"amount" cannot be read by a formula',
    },
    {
      type: FieldMetadataType.NUMBER,
      expression: 'roundTo(price)',
      errorMessage: 'roundTo takes 2 argument(s), but got 1',
    },
    {
      type: FieldMetadataType.TEXT,
      expression: '(coalesce(name, "")).firstName',
      errorMessage: '".firstName" can only follow a field',
    },
  ])(
    'should refuse $expression as $type',
    ({ type, expression, errorMessage }) => {
      expect(compile({ type, expression })).toEqual({
        isValid: false,
        errorMessage,
      });
    },
  );

  it('should refuse a formula whose SQL grows past the size limit', () => {
    const nestedDateDifference = Array.from({ length: 11 }).reduce<string>(
      (expression) =>
        `dateDiff(now, dateAdd(now, ${expression}, "YEAR"), "MONTH")`,
      '1',
    );

    expect(
      compile({
        type: FieldMetadataType.NUMBER,
        expression: nestedDateDifference,
      }),
    ).toEqual({ isValid: false, errorMessage: 'This formula is too complex' });
  });

  it('should refuse a first day of the week, which SQL cannot compute alike', () => {
    expect(
      compile({
        type: FieldMetadataType.BOOLEAN,
        expression:
          'isInRelativeDateRange(dueDate, "THIS", 1, "WEEK", "SUNDAY")',
      }),
    ).toEqual({
      isValid: false,
      errorMessage:
        'isInRelativeDateRange with a first day of the week cannot be used in a formula',
    });
  });

  it.each(['jsonIncludes(name, "pro")', 'looseEquals(price, "5")'])(
    'should not know the internal function of %s',
    (expression) => {
      expect(compile({ type: FieldMetadataType.BOOLEAN, expression })).toEqual({
        isValid: false,
        errorMessage: expect.stringContaining('Unknown function'),
      });
    },
  );
});
