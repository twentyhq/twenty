import { printExpressionNode } from '@/expression/utils/printExpressionNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { type StepFilterConversionEvent } from '@/workflow/types/StepFilterConversionEvent';
import {
  type StepFilter,
  type StepFilterGroup,
  StepLogicalOperator,
} from '@/types/StepFilters';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { buildExpressionFieldPrinter } from '@/utils/expression/buildExpressionFieldPrinter';
import { convertStepFiltersToExpressionNode } from '@/workflow/step-filter-expression/convertStepFiltersToExpressionNode';
import { compileValidationRuleExpressionNode } from '@/utils/validation-rule/compileValidationRuleExpressionNode';

const scalarField = (
  name: string,
  type: FieldMetadataType,
  universalIdentifier = `person-${name}`,
): ExpressionFieldDescriptor => ({ name, type, universalIdentifier });

const FIELDS: ExpressionFieldDescriptor[] = [
  scalarField('name', FieldMetadataType.TEXT),
  scalarField('employees', FieldMetadataType.NUMBER),
  scalarField('score', FieldMetadataType.NUMERIC),
  scalarField('isActive', FieldMetadataType.BOOLEAN),
  scalarField('closeDate', FieldMetadataType.DATE),
  scalarField('createdAt', FieldMetadataType.DATE_TIME),
  scalarField('stage', FieldMetadataType.SELECT),
  scalarField('tags', FieldMetadataType.MULTI_SELECT),
  scalarField('rating', FieldMetadataType.RATING),
  scalarField('payload', FieldMetadataType.RAW_JSON),
  scalarField('fullName', FieldMetadataType.FULL_NAME),
  scalarField('amount', FieldMetadataType.CURRENCY),
  scalarField('createdBy', FieldMetadataType.ACTOR),
  scalarField('owner', FieldMetadataType.MORPH_RELATION),
  {
    ...scalarField('company', FieldMetadataType.RELATION),
    relationType: RelationType.MANY_TO_ONE,
    relationTargetFields: [
      scalarField('id', FieldMetadataType.UUID, 'company-id'),
      scalarField('name', FieldMetadataType.TEXT, 'company-name'),
      scalarField('isPublic', FieldMetadataType.BOOLEAN, 'company-isPublic'),
    ],
  },
];

const UPDATED: StepFilterConversionEvent = {
  kind: 'RECORD_EVENT',
  action: 'updated',
};

type FilterDefinition = {
  type: string;
  path: string;
  operand: ViewFilterOperand;
  value?: string;
  subFieldName?: string;
};

const buildStepFilter = (
  { type, path, operand, value = '', subFieldName }: FilterDefinition,
  stepFilterGroupId = 'root',
): StepFilter => ({
  id: `${path} ${operand} ${value}`,
  type,
  stepOutputKey: `{{trigger.${path}}}`,
  operand,
  value,
  stepFilterGroupId,
  compositeFieldSubFieldName: subFieldName,
});

const convert = ({
  stepFilters,
  stepFilterGroups = [],
  event = UPDATED,
}: {
  stepFilters: StepFilter[];
  stepFilterGroups?: StepFilterGroup[];
  event?: StepFilterConversionEvent;
}) =>
  convertStepFiltersToExpressionNode({
    stepFilters,
    stepFilterGroups,
    fields: event.kind === 'APP_EVENT' ? [] : FIELDS,
    event,
  });

// The condition as its text, which also proves it is one a trigger accepts
const convertToText = (
  filter: FilterDefinition,
  event: StepFilterConversionEvent = UPDATED,
) => {
  const conversion = convert({ stepFilters: [buildStepFilter(filter)], event });

  if (!conversion.isConverted) {
    return conversion.failures.map(({ reason }) => reason).join(', ');
  }

  if (conversion.node === undefined) {
    return 'no condition';
  }

  const fields = event.kind === 'APP_EVENT' ? [] : FIELDS;

  expect(
    compileValidationRuleExpressionNode({
      node: conversion.node,
      fields,
      variableRootNames: ['event'],
      shouldAllowPreviousRelationId: true,
    }),
  ).toEqual(expect.objectContaining({ isValid: true }));

  return printExpressionNode({
    node: conversion.node,
    printField: buildExpressionFieldPrinter({ fields }),
  });
};

const after = (fieldPath: string) => `properties.after.${fieldPath}`;
const before = (fieldPath: string) => `properties.before.${fieldPath}`;

const {
  IS,
  IS_NOT,
  IS_EMPTY,
  IS_NOT_EMPTY,
  CONTAINS,
  DOES_NOT_CONTAIN,
  GREATER_THAN_OR_EQUAL,
  LESS_THAN_OR_EQUAL,
  IS_BEFORE,
  IS_AFTER,
  IS_BETWEEN,
  IS_IN_PAST,
  IS_IN_FUTURE,
  IS_TODAY,
  IS_RELATIVE,
} = ViewFilterOperand;

describe('convertStepFiltersToExpressionNode', () => {
  it.each<[FilterDefinition, string]>([
    [
      { type: 'TEXT', path: after('name'), operand: IS, value: 'Acme' },
      'name == "Acme"',
    ],
    [
      { type: 'TEXT', path: after('name'), operand: IS_NOT, value: 'Acme' },
      'name != "Acme"',
    ],
    [{ type: 'TEXT', path: after('name'), operand: IS_EMPTY }, 'isEmpty(name)'],
    [
      { type: 'TEXT', path: after('name'), operand: IS_NOT_EMPTY },
      'not isEmpty(name)',
    ],
    [
      { type: 'TEXT', path: after('name'), operand: CONTAINS, value: 'cm' },
      'includes(name, "cm")',
    ],
    [
      { type: 'TEXT', path: after('name'), operand: CONTAINS, value: '' },
      'isEmpty(name) or includes(name, "")',
    ],
    [
      {
        type: 'TEXT',
        path: after('name'),
        operand: DOES_NOT_CONTAIN,
        value: 'cm',
      },
      'not includes(name, "cm")',
    ],
    [
      {
        type: 'TEXT',
        path: after('name'),
        operand: DOES_NOT_CONTAIN,
        value: '',
      },
      'not isEmpty(name)',
    ],
    [
      {
        type: 'TEXT',
        path: after('name'),
        operand: CONTAINS,
        value: '["a","b"]',
      },
      'includes(name, "a") or includes(name, "b")',
    ],
    [
      {
        type: 'FULL_NAME',
        path: after('fullName.firstName'),
        subFieldName: 'firstName',
        operand: DOES_NOT_CONTAIN,
        value: '',
      },
      'not isEmpty(fullName.firstName)',
    ],
    [
      {
        type: 'ACTOR',
        path: after('createdBy.name'),
        subFieldName: 'name',
        operand: IS,
        value: 'Ada',
      },
      'createdBy.name == "Ada"',
    ],
    [
      {
        type: 'ACTOR',
        path: after('createdBy.source'),
        subFieldName: 'source',
        operand: IS,
        value: '["MANUAL","API"]',
      },
      'createdBy.source in ["MANUAL", "API"]',
    ],
    [
      {
        type: 'ACTOR',
        path: after('createdBy.workspaceMemberId'),
        subFieldName: 'workspaceMemberId',
        operand: IS_EMPTY,
      },
      'isEmpty(createdBy.workspaceMemberId)',
    ],
    [
      {
        type: 'NUMBER',
        path: after('employees'),
        operand: GREATER_THAN_OR_EQUAL,
        value: '10',
      },
      'employees >= 10',
    ],
    [
      {
        type: 'NUMBER',
        path: after('employees'),
        operand: LESS_THAN_OR_EQUAL,
        value: '10',
      },
      'employees <= 10',
    ],
    [
      { type: 'NUMBER', path: after('employees'), operand: IS, value: '10' },
      'employees == 10',
    ],
    [
      {
        type: 'NUMBER',
        path: after('employees'),
        operand: IS_NOT,
        value: '10',
      },
      'employees != 10',
    ],
    [
      { type: 'NUMBER', path: after('employees'), operand: IS, value: 'abc' },
      'false',
    ],
    [
      {
        type: 'NUMBER',
        path: after('employees'),
        operand: IS_NOT,
        value: 'abc',
      },
      'no condition',
    ],
    [
      { type: 'NUMERIC', path: after('score'), operand: IS, value: '4.5' },
      'not isEmpty(score) and +score == 4.5',
    ],
    [
      {
        type: 'CURRENCY',
        path: after('amount.amountMicros'),
        subFieldName: 'amountMicros',
        operand: LESS_THAN_OR_EQUAL,
        value: '5000000',
      },
      'not isEmpty(amount.amountMicros) and amount.amountMicros <= 5000000',
    ],
    [
      {
        type: 'CURRENCY',
        path: after('amount.currencyCode'),
        subFieldName: 'currencyCode',
        operand: IS,
        value: '["USD","EUR"]',
      },
      'amount.currencyCode in ["USD", "EUR"]',
    ],
    [
      {
        type: 'CURRENCY',
        path: after('amount.currencyCode'),
        subFieldName: 'currencyCode',
        operand: IS_NOT,
        value: 'USD',
      },
      'amount.currencyCode != "USD"',
    ],
    [
      { type: 'BOOLEAN', path: after('isActive'), operand: IS, value: 'true' },
      'isActive == true',
    ],
    [
      { type: 'BOOLEAN', path: after('isActive'), operand: IS, value: 'false' },
      'isActive == false and isDefined(event.properties.after.isActive)',
    ],
    [
      {
        type: 'BOOLEAN',
        path: before('isActive'),
        operand: IS,
        value: 'false',
      },
      'previous.isActive == false and isDefined(event.properties.before.isActive)',
    ],
    [
      {
        type: 'BOOLEAN',
        path: after('company.isPublic'),
        operand: IS,
        value: 'false',
      },
      'company.isPublic == false and isDefined(company.id)',
    ],
    [
      { type: 'SELECT', path: after('stage'), operand: IS, value: 'WON' },
      'stage == "WON"',
    ],
    [
      {
        type: 'SELECT',
        path: after('stage'),
        operand: IS,
        value: '["WON","LOST"]',
      },
      'stage in ["WON", "LOST"]',
    ],
    [
      {
        type: 'SELECT',
        path: after('stage'),
        operand: IS,
        value: '["WON",""]',
      },
      'stage == "WON" or not isDefined(stage)',
    ],
    [
      { type: 'SELECT', path: after('stage'), operand: IS_NOT, value: '' },
      'isDefined(stage)',
    ],
    [
      {
        type: 'MULTI_SELECT',
        path: after('tags'),
        operand: CONTAINS,
        value: '["VIP","EU"]',
      },
      'includes(tags, "VIP") or includes(tags, "EU")',
    ],
    [
      {
        type: 'MULTI_SELECT',
        path: after('tags'),
        operand: DOES_NOT_CONTAIN,
        value: 'VIP',
      },
      'not includes(tags, "VIP")',
    ],
    [
      { type: 'RATING', path: after('rating'), operand: IS, value: '3' },
      'rating == "RATING_3"',
    ],
    [
      {
        type: 'RATING',
        path: after('rating'),
        operand: GREATER_THAN_OR_EQUAL,
        value: 'RATING_3',
      },
      'rating in ["RATING_3", "RATING_4", "RATING_5"]',
    ],
    [
      {
        type: 'RATING',
        path: after('rating'),
        operand: LESS_THAN_OR_EQUAL,
        value: 'RATING_1',
      },
      'rating == "RATING_1"',
    ],
    [
      {
        type: 'RAW_JSON',
        path: after('payload'),
        operand: CONTAINS,
        value: 'pro',
      },
      'jsonIncludes(payload, "pro")',
    ],
    [
      { type: 'RAW_JSON', path: after('payload'), operand: IS_EMPTY },
      'not jsonIncludes(payload, "")',
    ],
    [
      {
        type: 'RELATION',
        path: after('company'),
        operand: IS,
        value: 'company-1',
      },
      'company.id == "company-1"',
    ],
    [
      { type: 'RELATION', path: after('companyId'), operand: IS_EMPTY },
      'isEmpty(company.id)',
    ],
    [
      {
        type: 'UUID',
        path: before('company.id'),
        operand: IS,
        value: 'company-1',
      },
      'previous.company.id == "company-1"',
    ],
    [
      {
        type: 'TEXT',
        path: after('company.name'),
        operand: CONTAINS,
        value: 'Co',
      },
      'includes(company.name, "Co")',
    ],
    [
      {
        type: 'DATE',
        path: after('closeDate'),
        operand: IS,
        value: '2026-09-20T15:00:00.000Z',
      },
      'closeDate == "2026-09-20"',
    ],
    [
      {
        type: 'DATE',
        path: after('closeDate'),
        operand: IS_BEFORE,
        value: '2026-09-20',
      },
      'closeDate < "2026-09-20"',
    ],
    [
      {
        type: 'DATE',
        path: after('closeDate'),
        operand: IS_BEFORE,
        value: '2026-09-20T15:00:00.000Z',
      },
      'closeDate <= "2026-09-20"',
    ],
    [
      {
        type: 'DATE',
        path: after('closeDate'),
        operand: IS_AFTER,
        value: '2026-09-20T15:00:00.000Z',
      },
      'closeDate > "2026-09-20"',
    ],
    [
      {
        type: 'DATE_TIME',
        path: after('createdAt'),
        operand: IS_AFTER,
        value: '2026-09-20T17:00:00.000+02:00',
      },
      'createdAt > "2026-09-20T15:00:00Z"',
    ],
    [
      { type: 'DATE', path: after('closeDate'), operand: IS_IN_PAST },
      'closeDate <= now',
    ],
    [
      { type: 'DATE_TIME', path: after('createdAt'), operand: IS_IN_PAST },
      'createdAt < now',
    ],
    [
      { type: 'DATE_TIME', path: after('createdAt'), operand: IS_IN_FUTURE },
      'createdAt > now',
    ],
    [
      { type: 'DATE_TIME', path: after('createdAt'), operand: IS_TODAY },
      'isInRelativeDateRange(createdAt, "THIS", 1, "DAY")',
    ],
    [
      {
        type: 'DATE',
        path: after('closeDate'),
        operand: IS_BETWEEN,
        value: '{"start":"2026-09-01","end":"2026-09-23"}',
      },
      'closeDate >= "2026-09-01" and closeDate <= "2026-09-23"',
    ],
    [
      {
        type: 'DATE_TIME',
        path: after('createdAt'),
        operand: IS_RELATIVE,
        value: '{"direction":"PAST","amount":2,"unit":"WEEK"}',
      },
      'isInRelativeDateRange(createdAt, "PAST", 2, "WEEK")',
    ],
    [
      {
        type: 'DATE_TIME',
        path: after('createdAt'),
        operand: IS_RELATIVE,
        value:
          '{"direction":"THIS","unit":"WEEK","firstDayOfTheWeek":"SUNDAY"}',
      },
      'isInRelativeDateRange(createdAt, "THIS", 1, "WEEK", "SUNDAY")',
    ],
    [
      {
        type: 'DATE_TIME',
        path: after('createdAt'),
        operand: IS_RELATIVE,
        value: 'not a period',
      },
      'false',
    ],
    [
      {
        type: 'array',
        path: 'properties.updatedFields',
        operand: CONTAINS,
        value: 'name',
      },
      'includes(event.properties.updatedFields, "name")',
    ],
    [
      { type: 'string', path: 'userId', operand: IS, value: 'user-1' },
      'looseEquals(event.userId, "user-1")',
    ],
    [
      {
        type: 'unknown',
        path: 'properties.diff.name.after',
        operand: GREATER_THAN_OR_EQUAL,
        value: '3',
      },
      'event.properties.diff.name.after >= 3',
    ],
  ])('should convert %o to %s', (filter, expectedText) => {
    expect(convertToText(filter)).toBe(expectedText);
  });

  it.each<[FilterDefinition, string]>([
    [
      {
        type: 'TEXT',
        path: after('name'),
        operand: IS_NOT,
        value: '{{trigger.properties.before.name}}',
      },
      '(isDefined(previous.name) and name != previous.name) or (not isDefined(previous.name) and not isEmpty(name))',
    ],
    [
      {
        type: 'TEXT',
        path: after('name'),
        operand: IS,
        value: 'Hi {{trigger.properties.before.name}}!',
      },
      'name == "Hi " || previous.name || "!"',
    ],
    [
      {
        type: 'NUMBER',
        path: after('employees'),
        operand: GREATER_THAN_OR_EQUAL,
        value: '{{trigger.properties.before.employees}}',
      },
      'employees >= +previous.employees',
    ],
    [
      {
        type: 'RELATION',
        path: after('company'),
        operand: IS,
        value: '{{trigger.properties.before.company}}',
      },
      '(isDefined(previous.company.id) and company.id == previous.company.id) or (not isDefined(previous.company.id) and isEmpty(company.id))',
    ],
    [
      {
        type: 'BOOLEAN',
        path: after('isActive'),
        operand: IS,
        value: '{{trigger.properties.before.isActive}}',
      },
      'isDefined(event.properties.before.isActive) and isDefined(event.properties.after.isActive) and isActive == previous.isActive',
    ],
    [
      {
        type: 'DATE',
        path: after('closeDate'),
        operand: IS_BEFORE,
        value: '{{trigger.properties.before.closeDate}}',
      },
      'closeDate < previous.closeDate',
    ],
    [
      {
        type: 'NUMBER',
        path: after('employees'),
        operand: CONTAINS,
        value: '{{trigger.properties.before.employees}}',
      },
      'not isDefined(previous.employees) and isEmpty(employees)',
    ],
  ])(
    'should convert %o, compared to a variable, to %s',
    (filter, expectedText) => {
      expect(convertToText(filter)).toBe(expectedText);
    },
  );

  it('should read the record an event carries according to what happened to it', () => {
    const afterFilter = {
      type: 'TEXT',
      path: after('name'),
      operand: IS,
      value: 'Acme',
    };
    const beforeFilter = { ...afterFilter, path: before('name') };
    const toTexts = (action: 'created' | 'restored' | 'destroyed') => [
      convertToText(afterFilter, { kind: 'RECORD_EVENT', action }),
      convertToText(beforeFilter, { kind: 'RECORD_EVENT', action }),
    ];

    expect(toTexts('created')).toEqual([
      'name == "Acme"',
      'event.properties.before.name == "Acme"',
    ]);
    expect(toTexts('restored')).toEqual([
      'name == "Acme"',
      'previous.name == "Acme"',
    ]);
    expect(toTexts('destroyed')).toEqual([
      'event.properties.after.name == "Acme"',
      'name == "Acme"',
    ]);
  });

  it('should keep a field read by identifier where the event has no record for it', () => {
    const conversion = convert({
      stepFilters: [
        buildStepFilter({
          type: 'TEXT',
          path: before('fullName.firstName'),
          subFieldName: 'firstName',
          operand: IS_EMPTY,
        }),
      ],
      event: { kind: 'RECORD_EVENT', action: 'created' },
    });

    expect(conversion).toEqual({
      isConverted: true,
      node: {
        type: 'FUNCTION_CALL',
        functionName: 'isEmpty',
        arguments: [
          {
            type: 'FIELD',
            record: 'event.properties.before',
            fieldUniversalIdentifier: 'person-fullName',
            subFieldName: 'firstName',
          },
        ],
      },
    });
  });

  it('should read everything from the event when it is not about a record', () => {
    expect(
      convertToText(
        {
          type: 'unknown',
          path: after('plan'),
          operand: IS,
          value: '{{trigger.properties.before.plan}}',
        },
        { kind: 'APP_EVENT' },
      ),
    ).toBe(
      '(isDefined(event.properties.before.plan) and looseEquals(event.properties.after.plan, event.properties.before.plan)) or (not isDefined(event.properties.before.plan) and isEmpty(event.properties.after.plan))',
    );
    expect(
      convertToText(
        { type: 'number', path: 'properties.seats', operand: IS, value: '5' },
        { kind: 'APP_EVENT' },
      ),
    ).toBe(
      'not isEmpty(event.properties.seats) and +event.properties.seats == 5',
    );
    expect(
      convertToText(
        {
          type: 'boolean',
          path: 'properties.paid',
          operand: IS,
          value: 'true',
        },
        { kind: 'APP_EVENT' },
      ),
    ).toBe('event.properties.paid == true or event.properties.paid == "true"');
  });

  it.each<[FilterDefinition, string]>([
    [
      { type: 'TEXT', path: after('gone'), operand: IS, value: 'x' },
      'UNKNOWN_FIELD',
    ],
    [
      { type: 'TEXT', path: after('company.gone'), operand: IS, value: 'x' },
      'UNKNOWN_FIELD',
    ],
    [
      { type: 'TEXT', path: after('owner'), operand: IS, value: 'x' },
      'UNSUPPORTED_FIELD_PATH',
    ],
    [
      { type: 'TEXT', path: before('company.name'), operand: IS, value: 'x' },
      'UNSUPPORTED_FIELD_PATH',
    ],
    [
      { type: 'RAW_JSON', path: after('payload.plan'), operand: IS_EMPTY },
      'UNSUPPORTED_FIELD_PATH',
    ],
    [
      { type: 'TEXT', path: after('fullName.middleName'), operand: IS_EMPTY },
      'UNSUPPORTED_FIELD_PATH',
    ],
    [
      {
        type: 'TEXT',
        path: after('name'),
        operand: ViewFilterOperand.VECTOR_SEARCH,
        value: 'x',
      },
      'UNSUPPORTED_OPERAND',
    ],
    [
      {
        type: 'TEXT',
        path: after('name'),
        operand: ViewFilterOperand.IS_NOT_NULL,
      },
      'UNSUPPORTED_OPERAND',
    ],
    [
      { type: 'BOOLEAN', path: after('isActive'), operand: IS_NOT, value: 'x' },
      'UNSUPPORTED_OPERAND',
    ],
    [
      { type: 'DATE', path: after('closeDate'), operand: IS_NOT, value: 'x' },
      'UNSUPPORTED_OPERAND',
    ],
    [
      { type: 'NUMBER', path: after('employees'), operand: CONTAINS },
      'UNSUPPORTED_OPERAND',
    ],
    [
      { type: 'unknown', path: 'userId', operand: IS_TODAY },
      'UNSUPPORTED_OPERAND',
    ],
    [
      {
        type: 'NUMBER',
        path: after('employees'),
        operand: IS,
        value: 'Infinity',
      },
      'UNSUPPORTED_VALUE',
    ],
    [
      {
        type: 'MULTI_SELECT',
        path: after('tags'),
        operand: CONTAINS,
        value: '[1, 2]',
      },
      'UNSUPPORTED_VALUE',
    ],
    [
      {
        type: 'MULTI_SELECT',
        path: after('tags'),
        operand: IS,
        value: '{{trigger.properties.before.tags}}',
      },
      'UNSUPPORTED_VALUE',
    ],
    [
      {
        type: 'DATE',
        path: after('closeDate'),
        operand: IS_BETWEEN,
        value: '{{trigger.properties.range}}',
      },
      'UNSUPPORTED_VALUE',
    ],
    [
      {
        type: 'TEXT',
        path: after('name'),
        operand: IS,
        value: '{{previousStep.result}}',
      },
      'UNSUPPORTED_VARIABLE',
    ],
    [
      { type: 'TEXT', path: 'properties.in', operand: IS, value: 'x' },
      'UNSUPPORTED_VARIABLE',
    ],
    [
      { type: 'TEXT', path: 'properties.[0]', operand: IS, value: 'x' },
      'UNSUPPORTED_VARIABLE',
    ],
  ])('should not convert %o: %s', (filter, expectedReason) => {
    expect(convertToText(filter)).toBe(expectedReason);
  });

  it('should not convert a filter on something else than a variable of the trigger', () => {
    expect(
      convert({
        stepFilters: [
          {
            ...buildStepFilter({ type: 'TEXT', path: 'userId', operand: IS }),
            stepOutputKey: 'user {{trigger.userId}}',
          },
        ],
      }),
    ).toEqual({
      isConverted: false,
      failures: [expect.objectContaining({ reason: 'UNSUPPORTED_LEFT_VALUE' })],
    });
  });

  it('should list every filter that cannot be converted', () => {
    const conversion = convert({
      stepFilters: [
        buildStepFilter({ type: 'TEXT', path: after('gone'), operand: IS }),
        buildStepFilter({ type: 'TEXT', path: after('name'), operand: IS }),
        buildStepFilter({ type: 'TEXT', path: after('owner'), operand: IS }),
      ],
    });

    expect(conversion).toEqual({
      isConverted: false,
      failures: [
        {
          stepFilterId: 'properties.after.gone IS ',
          reason: 'UNKNOWN_FIELD',
          message: '"gone" is not a field of the object',
        },
        {
          stepFilterId: 'properties.after.owner IS ',
          reason: 'UNSUPPORTED_FIELD_PATH',
          message: '"owner" cannot be read in a condition',
        },
      ],
    });
  });

  it('should accept the operands filters stored before they were renamed', () => {
    expect(
      convert({
        stepFilters: [
          {
            ...buildStepFilter({
              type: 'NUMBER',
              path: after('employees'),
              operand: IS,
              value: '3',
            }),
            operand: 'greaterThan' as ViewFilterOperand,
          },
        ],
      }),
    ).toEqual(
      convert({
        stepFilters: [
          buildStepFilter({
            type: 'NUMBER',
            path: after('employees'),
            operand: GREATER_THAN_OR_EQUAL,
            value: '3',
          }),
        ],
      }),
    );
  });

  describe('groups', () => {
    const isNamed = (name: string, stepFilterGroupId: string) =>
      buildStepFilter(
        { type: 'TEXT', path: after('name'), operand: IS, value: name },
        stepFilterGroupId,
      );
    const group = (
      id: string,
      logicalOperator: 'AND' | 'OR',
      parentStepFilterGroupId?: string,
    ): StepFilterGroup => ({
      id,
      logicalOperator: StepLogicalOperator[logicalOperator],
      parentStepFilterGroupId,
    });
    const toText = (
      stepFilters: StepFilter[],
      stepFilterGroups: StepFilterGroup[],
    ) => {
      const conversion = convert({ stepFilters, stepFilterGroups });

      return conversion.isConverted && conversion.node !== undefined
        ? printExpressionNode({
            node: conversion.node,
            printField: buildExpressionFieldPrinter({ fields: FIELDS }),
          })
        : conversion;
    };

    it('should give no condition when there is nothing to match', () => {
      expect(toText([], [])).toEqual({ isConverted: true });
      expect(toText([], [group('root', 'OR')])).toEqual({ isConverted: true });
      expect(
        toText([], [group('root', 'AND'), group('child', 'OR', 'root')]),
      ).toEqual({ isConverted: true });
    });

    it('should require every filter when no group is given', () => {
      expect(toText([isNamed('a', 'gone'), isNamed('b', 'gone')], [])).toBe(
        'name == "a" and name == "b"',
      );
    });

    it('should combine the filters of a group with its operator', () => {
      expect(
        toText(
          [isNamed('a', 'root'), isNamed('b', 'root')],
          [group('root', 'OR')],
        ),
      ).toBe('name == "a" or name == "b"');
    });

    it('should require every root group', () => {
      expect(
        toText(
          [
            isNamed('a', 'first'),
            isNamed('b', 'first'),
            isNamed('c', 'second'),
          ],
          [group('first', 'OR'), group('second', 'OR')],
        ),
      ).toBe('(name == "a" or name == "b") and name == "c"');
    });

    it('should nest groups to any depth, an empty one matching everything', () => {
      expect(
        toText(
          [isNamed('a', 'root'), isNamed('b', 'both'), isNamed('c', 'deep')],
          [
            group('root', 'OR'),
            group('both', 'AND', 'root'),
            group('deep', 'OR', 'both'),
            group('deepToo', 'OR', 'both'),
            group('empty', 'AND', 'deepToo'),
          ],
        ),
      ).toBe('name == "a" or (name == "b" and name == "c")');
      expect(
        toText(
          [isNamed('a', 'root')],
          [group('root', 'OR'), group('empty', 'AND', 'root')],
        ),
      ).toEqual({ isConverted: true });
    });

    it('should leave out groups no root group leads to', () => {
      expect(
        toText(
          [isNamed('a', 'root'), isNamed('b', 'orphan'), isNamed('c', 'loop')],
          [
            group('root', 'AND'),
            group('orphan', 'AND', 'gone'),
            group('loop', 'AND', 'loop'),
          ],
        ),
      ).toBe('name == "a"');
    });

    it('should refuse groups the filter evaluation refuses', () => {
      expect(
        toText(
          [isNamed('a', 'root')],
          [group('root', 'AND'), group('root', 'OR')],
        ),
      ).toEqual({
        isConverted: false,
        failures: [
          {
            reason: 'INVALID_FILTER_GROUPS',
            message: 'Filter group ids must be unique',
          },
        ],
      });
      expect(toText([isNamed('a', 'gone')], [group('root', 'AND')])).toEqual({
        isConverted: false,
        failures: [
          expect.objectContaining({ reason: 'INVALID_FILTER_GROUPS' }),
        ],
      });
    });
  });
});
