import { printExpressionNode } from '@/expression/utils/printExpressionNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { type StepFilterConversionEvent } from '@/workflow/types/StepFilterConversionEvent';
import { type StepFilterConversionMode } from '@/workflow/types/StepFilterConversionMode';
import {
  type StepFilter,
  type StepFilterGroup,
  type StepFilterWithPotentiallyDeprecatedOperand,
  StepLogicalOperator,
} from '@/types/StepFilters';
import { ViewFilterOperandDeprecated } from '@/types/ViewFilterOperandDeprecated';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { buildExpressionFieldPrinter } from '@/utils/expression/buildExpressionFieldPrinter';
import { convertStepFiltersToExpressionNode } from '@/workflow/step-filter-expression/convertStepFiltersToExpressionNode';
import { isDefined } from '@/utils/validation/isDefined';
import { compileValidationRuleExpressionNode } from '@/utils/validation-rule/compileValidationRuleExpressionNode';

const scalarField = ({
  name,
  type,
  universalIdentifier = `person-${name}`,
}: {
  name: string;
  type: FieldMetadataType;
  universalIdentifier?: string;
}): ExpressionFieldDescriptor => ({ name, type, universalIdentifier });

const FIELDS: ExpressionFieldDescriptor[] = [
  scalarField({ name: 'name', type: FieldMetadataType.TEXT }),
  scalarField({ name: 'employees', type: FieldMetadataType.NUMBER }),
  scalarField({ name: 'score', type: FieldMetadataType.NUMERIC }),
  scalarField({ name: 'isActive', type: FieldMetadataType.BOOLEAN }),
  scalarField({ name: 'closeDate', type: FieldMetadataType.DATE }),
  scalarField({ name: 'createdAt', type: FieldMetadataType.DATE_TIME }),
  scalarField({ name: 'stage', type: FieldMetadataType.SELECT }),
  scalarField({ name: 'tags', type: FieldMetadataType.MULTI_SELECT }),
  scalarField({ name: 'rating', type: FieldMetadataType.RATING }),
  scalarField({ name: 'payload', type: FieldMetadataType.RAW_JSON }),
  scalarField({ name: 'fullName', type: FieldMetadataType.FULL_NAME }),
  scalarField({ name: 'amount', type: FieldMetadataType.CURRENCY }),
  scalarField({ name: 'createdBy', type: FieldMetadataType.ACTOR }),
  scalarField({ name: 'owner', type: FieldMetadataType.MORPH_RELATION }),
  {
    ...scalarField({ name: 'company', type: FieldMetadataType.RELATION }),
    relationType: RelationType.MANY_TO_ONE,
    relationTargetFields: [
      scalarField({
        name: 'id',
        type: FieldMetadataType.UUID,
        universalIdentifier: 'company-id',
      }),
      scalarField({
        name: 'name',
        type: FieldMetadataType.TEXT,
        universalIdentifier: 'company-name',
      }),
      scalarField({
        name: 'isPublic',
        type: FieldMetadataType.BOOLEAN,
        universalIdentifier: 'company-isPublic',
      }),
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

const buildStepFilter = ({
  type,
  path,
  operand,
  value = '',
  subFieldName,
  stepFilterGroupId = 'root',
}: FilterDefinition & { stepFilterGroupId?: string }): StepFilter => ({
  id: `${path} ${operand} ${value}`,
  type,
  stepOutputKey: `{{trigger.${path}}}`,
  operand,
  value,
  stepFilterGroupId,
  compositeFieldSubFieldName: subFieldName,
});

const getEventFields = ({ kind }: Pick<StepFilterConversionEvent, 'kind'>) =>
  kind === 'APP_EVENT' ? [] : FIELDS;

const convert = ({
  stepFilters,
  stepFilterGroups = [],
  event = UPDATED,
  mode,
}: {
  stepFilters: StepFilterWithPotentiallyDeprecatedOperand[];
  stepFilterGroups?: StepFilterGroup[];
  event?: StepFilterConversionEvent;
  mode?: StepFilterConversionMode;
}) =>
  convertStepFiltersToExpressionNode({
    stepFilters,
    stepFilterGroups,
    fields: getEventFields(event),
    event,
    mode,
  });

const toText = ({
  conversion,
  event = UPDATED,
}: {
  conversion: ReturnType<typeof convert>;
  event?: StepFilterConversionEvent;
}) => {
  if (!conversion.isConverted) {
    return conversion.failures.map(({ reason }) => reason).join(', ');
  }

  if (!isDefined(conversion.node)) {
    return 'no condition';
  }

  const fields = getEventFields(event);

  expect(
    compileValidationRuleExpressionNode({
      node: conversion.node,
      fields,
      variableRootNames: ['event'],
      shouldAllowPreviousRelationId: true,
      shouldAllowInternalFunctions: true,
    }),
  ).toEqual(expect.objectContaining({ isValid: true }));

  return printExpressionNode({
    node: conversion.node,
    printField: buildExpressionFieldPrinter({ fields }),
  });
};

const convertToText = ({
  filter,
  event = UPDATED,
}: {
  filter: FilterDefinition;
  event?: StepFilterConversionEvent;
}) =>
  toText({
    conversion: convert({ stepFilters: [buildStepFilter(filter)], event }),
    event,
  });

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
    expect(convertToText({ filter })).toBe(expectedText);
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
      expect(convertToText({ filter })).toBe(expectedText);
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
      convertToText({
        filter: afterFilter,
        event: { kind: 'RECORD_EVENT', action },
      }),
      convertToText({
        filter: beforeFilter,
        event: { kind: 'RECORD_EVENT', action },
      }),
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
      convertToText({
        filter: {
          type: 'unknown',
          path: after('plan'),
          operand: IS,
          value: '{{trigger.properties.before.plan}}',
        },
        event: { kind: 'APP_EVENT' },
      }),
    ).toBe(
      '(isDefined(event.properties.before.plan) and looseEquals(event.properties.after.plan, event.properties.before.plan)) or (not isDefined(event.properties.before.plan) and isEmpty(event.properties.after.plan))',
    );
    expect(
      convertToText({
        filter: {
          type: 'number',
          path: 'properties.seats',
          operand: IS,
          value: '5',
        },
        event: { kind: 'APP_EVENT' },
      }),
    ).toBe(
      'not isEmpty(event.properties.seats) and +event.properties.seats == 5',
    );
    expect(
      convertToText({
        filter: {
          type: 'boolean',
          path: 'properties.paid',
          operand: IS,
          value: 'true',
        },
        event: { kind: 'APP_EVENT' },
      }),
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
      { type: 'TEXT', path: 'properties.constructor', operand: IS, value: 'x' },
      'UNSUPPORTED_VARIABLE',
    ],
    [
      { type: 'TEXT', path: 'properties.items.0', operand: IS, value: 'x' },
      'UNSUPPORTED_VARIABLE',
    ],
    [
      { type: 'TEXT', path: 'properties.a b', operand: IS, value: 'x' },
      'UNSUPPORTED_VARIABLE',
    ],
    [
      {
        type: 'unknown',
        path: 'properties.tags',
        operand: CONTAINS,
        value: '[null]',
      },
      'UNSUPPORTED_VALUE',
    ],
  ])('should not convert %o: %s', (filter, expectedReason) => {
    expect(convertToText({ filter })).toBe(expectedReason);
  });

  it('should read a key no path can write through the event', () => {
    expect(
      convertToText({
        filter: {
          type: 'TEXT',
          path: 'properties.[plan name].length',
          operand: IS,
          value: 'x',
        },
      }),
    ).toBe('readPath(event, "properties", "plan name", "length") == "x"');
    expect(
      convertToText({
        filter: {
          type: 'TEXT',
          path: 'properties.items.0.in',
          operand: IS_EMPTY,
        },
      }),
    ).toBe('isEmpty(readPath(event, "properties", "items", "0", "in"))');
  });

  it('should look for what is not a text as a text in a text, and as itself in a list', () => {
    expect(
      convertToText({
        filter: {
          type: 'TEXT',
          path: after('name'),
          operand: CONTAINS,
          value: '[1, "a", true, null, {}]',
        },
      }),
    ).toBe(
      'includes(name, 1) or (isNonEmptyString(name) and includes(name, "1")) or includes(name, "a") or includes(name, true) or (isNonEmptyString(name) and includes(name, "true")) or (isNonEmptyString(name) and includes(name, "null")) or (isNonEmptyString(name) and includes(name, "[object Object]"))',
    );
  });

  describe('converting as the workflow filters read', () => {
    const convertLeniently = (
      stepFilter: StepFilterWithPotentiallyDeprecatedOperand,
    ) =>
      toText({
        conversion: convert({
          stepFilters: [stepFilter],
          mode: 'AS_WORKFLOW_FILTERS_READ',
        }),
      });
    const nameFilter = buildStepFilter({
      type: 'TEXT',
      path: after('name'),
      operand: IS,
      value: 'x',
    });

    it('should compare a text that is not a variable as that text', () => {
      expect(
        convertLeniently({
          ...nameFilter,
          type: 'unknown',
          stepOutputKey: '',
          value: '',
        }),
      ).toBe('looseEquals("", "")');
      expect(convertLeniently({ ...nameFilter, stepOutputKey: 'name' })).toBe(
        '"name" == "x"',
      );
    });

    it('should ask whether a text that is not a variable is empty where a date is expected', () => {
      const dateFilter = { ...nameFilter, type: 'DATE_TIME', value: '' };

      expect(
        convertLeniently({
          ...dateFilter,
          stepOutputKey: 'lastContactAt',
          operand: IS_NOT_EMPTY,
        }),
      ).toBe('not isEmpty("lastContactAt")');
      expect(
        convertLeniently({
          ...dateFilter,
          type: 'DATE',
          stepOutputKey: '',
          operand: IS_EMPTY,
        }),
      ).toBe('isEmpty("")');
      expect(
        convertLeniently({ ...dateFilter, stepOutputKey: 'lastContactAt' }),
      ).toBe('UNSUPPORTED_LEFT_VALUE');
      expect(
        convertLeniently({
          ...dateFilter,
          type: 'RATING',
          stepOutputKey: 'rating',
          operand: IS_NOT_EMPTY,
        }),
      ).toBe('UNSUPPORTED_LEFT_VALUE');
    });

    it('should read a field the object lacks, or a path inside a field, from the event', () => {
      expect(
        convertLeniently(
          buildStepFilter({
            type: 'TEXT',
            path: after('gone'),
            operand: IS_EMPTY,
          }),
        ),
      ).toBe('isEmpty(event.properties.after.gone)');
      expect(
        convertLeniently(
          buildStepFilter({
            type: 'TEXT',
            path: after('company.gone'),
            operand: IS_EMPTY,
          }),
        ),
      ).toBe('isEmpty(event.properties.after.company.gone)');
      expect(
        convertLeniently(
          buildStepFilter({
            type: 'TEXT',
            path: after('payload.plan'),
            operand: IS,
            value: 'pro',
          }),
        ),
      ).toBe('event.properties.after.payload.plan == "pro"');
    });

    // What a filter saved before its schema was checked can hold, as the database returns it
    const parseStoredFilter = (
      storedFilter: string,
    ): StepFilterWithPotentiallyDeprecatedOperand => ({
      ...nameFilter,
      ...JSON.parse(storedFilter),
    });

    it.each([
      [
        '{"type":"NUMBER","operand":"IS","value":5}',
        'not isEmpty(name) and +name == 5',
      ],
      [
        '{"type":"BOOLEAN","operand":"IS","value":true}',
        'name == true or name == "true"',
      ],
      ['{"type":"TEXT","operand":"IS_EMPTY","value":null}', 'isEmpty(name)'],
      ['{"type":"TEXT","operand":"IS","value":5}', 'UNSUPPORTED_VALUE'],
      ['{"type":"NUMBER","operand":"IS","value":true}', 'UNSUPPORTED_VALUE'],
      ['{"type":"TEXT","operand":"IS","value":null}', 'UNSUPPORTED_VALUE'],
      ['{"stepOutputKey":5}', 'UNSUPPORTED_LEFT_VALUE'],
    ])(
      'should read the value of %s as its text where the filter did: %s',
      (storedFilter, expectedText) => {
        expect(convertLeniently(parseStoredFilter(storedFilter))).toBe(
          expectedText,
        );
      },
    );

    it('should keep refusing all of it by default', () => {
      expect(
        [
          { ...nameFilter, stepOutputKey: '' },
          buildStepFilter({ type: 'TEXT', path: after('gone'), operand: IS }),
          parseStoredFilter('{"value":5}'),
        ].map((stepFilter) =>
          toText({ conversion: convert({ stepFilters: [stepFilter] }) }),
        ),
      ).toEqual([
        'UNSUPPORTED_LEFT_VALUE',
        'UNKNOWN_FIELD',
        'UNSUPPORTED_VALUE',
      ]);
    });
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
            operand: ViewFilterOperandDeprecated.GreaterThanOrEqual,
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
    const buildNameFilter = ({
      name,
      stepFilterGroupId,
    }: {
      name: string;
      stepFilterGroupId: string;
    }) =>
      buildStepFilter({
        type: 'TEXT',
        path: after('name'),
        operand: IS,
        value: name,
        stepFilterGroupId,
      });
    const buildGroup = ({
      id,
      logicalOperator,
      parentStepFilterGroupId,
    }: {
      id: string;
      logicalOperator: 'AND' | 'OR';
      parentStepFilterGroupId?: string;
    }): StepFilterGroup => ({
      id,
      logicalOperator: StepLogicalOperator[logicalOperator],
      parentStepFilterGroupId,
    });
    const toGroupsText = ({
      stepFilters,
      stepFilterGroups,
    }: {
      stepFilters: StepFilter[];
      stepFilterGroups: StepFilterGroup[];
    }) => {
      const conversion = convert({ stepFilters, stepFilterGroups });

      if (!conversion.isConverted || !isDefined(conversion.node)) {
        return conversion;
      }

      return printExpressionNode({
        node: conversion.node,
        printField: buildExpressionFieldPrinter({ fields: FIELDS }),
      });
    };

    it('should give no condition when there is nothing to match', () => {
      expect(toGroupsText({ stepFilters: [], stepFilterGroups: [] })).toEqual({
        isConverted: true,
      });
      expect(
        toGroupsText({
          stepFilters: [],
          stepFilterGroups: [buildGroup({ id: 'root', logicalOperator: 'OR' })],
        }),
      ).toEqual({
        isConverted: true,
      });
      expect(
        toGroupsText({
          stepFilters: [],
          stepFilterGroups: [
            buildGroup({ id: 'root', logicalOperator: 'AND' }),
            buildGroup({
              id: 'child',
              logicalOperator: 'OR',
              parentStepFilterGroupId: 'root',
            }),
          ],
        }),
      ).toEqual({ isConverted: true });
    });

    it('should require every filter when no group is given', () => {
      expect(
        toGroupsText({
          stepFilters: [
            buildNameFilter({ name: 'a', stepFilterGroupId: 'gone' }),
            buildNameFilter({ name: 'b', stepFilterGroupId: 'gone' }),
          ],
          stepFilterGroups: [],
        }),
      ).toBe('name == "a" and name == "b"');
    });

    it('should combine the filters of a group with its operator', () => {
      expect(
        toGroupsText({
          stepFilters: [
            buildNameFilter({ name: 'a', stepFilterGroupId: 'root' }),
            buildNameFilter({ name: 'b', stepFilterGroupId: 'root' }),
          ],
          stepFilterGroups: [buildGroup({ id: 'root', logicalOperator: 'OR' })],
        }),
      ).toBe('name == "a" or name == "b"');
    });

    it('should require every root group', () => {
      expect(
        toGroupsText({
          stepFilters: [
            buildNameFilter({ name: 'a', stepFilterGroupId: 'first' }),
            buildNameFilter({ name: 'b', stepFilterGroupId: 'first' }),
            buildNameFilter({ name: 'c', stepFilterGroupId: 'second' }),
          ],
          stepFilterGroups: [
            buildGroup({ id: 'first', logicalOperator: 'OR' }),
            buildGroup({ id: 'second', logicalOperator: 'OR' }),
          ],
        }),
      ).toBe('(name == "a" or name == "b") and name == "c"');
    });

    it('should nest groups to any depth, an empty one matching everything', () => {
      expect(
        toGroupsText({
          stepFilters: [
            buildNameFilter({ name: 'a', stepFilterGroupId: 'root' }),
            buildNameFilter({ name: 'b', stepFilterGroupId: 'both' }),
            buildNameFilter({ name: 'c', stepFilterGroupId: 'deep' }),
          ],
          stepFilterGroups: [
            buildGroup({ id: 'root', logicalOperator: 'OR' }),
            buildGroup({
              id: 'both',
              logicalOperator: 'AND',
              parentStepFilterGroupId: 'root',
            }),
            buildGroup({
              id: 'deep',
              logicalOperator: 'OR',
              parentStepFilterGroupId: 'both',
            }),
            buildGroup({
              id: 'deepToo',
              logicalOperator: 'OR',
              parentStepFilterGroupId: 'both',
            }),
            buildGroup({
              id: 'empty',
              logicalOperator: 'AND',
              parentStepFilterGroupId: 'deepToo',
            }),
          ],
        }),
      ).toBe('name == "a" or (name == "b" and name == "c")');
      expect(
        toGroupsText({
          stepFilters: [
            buildNameFilter({ name: 'a', stepFilterGroupId: 'root' }),
          ],
          stepFilterGroups: [
            buildGroup({ id: 'root', logicalOperator: 'OR' }),
            buildGroup({
              id: 'empty',
              logicalOperator: 'AND',
              parentStepFilterGroupId: 'root',
            }),
          ],
        }),
      ).toEqual({ isConverted: true });
    });

    it('should leave out groups no root group leads to', () => {
      expect(
        toGroupsText({
          stepFilters: [
            buildNameFilter({ name: 'a', stepFilterGroupId: 'root' }),
            buildNameFilter({ name: 'b', stepFilterGroupId: 'orphan' }),
            buildNameFilter({ name: 'c', stepFilterGroupId: 'loop' }),
          ],
          stepFilterGroups: [
            buildGroup({ id: 'root', logicalOperator: 'AND' }),
            buildGroup({
              id: 'orphan',
              logicalOperator: 'AND',
              parentStepFilterGroupId: 'gone',
            }),
            buildGroup({
              id: 'loop',
              logicalOperator: 'AND',
              parentStepFilterGroupId: 'loop',
            }),
          ],
        }),
      ).toBe('name == "a"');
    });

    it('should refuse groups the filter evaluation refuses', () => {
      expect(
        toGroupsText({
          stepFilters: [
            buildNameFilter({ name: 'a', stepFilterGroupId: 'root' }),
          ],
          stepFilterGroups: [
            buildGroup({ id: 'root', logicalOperator: 'AND' }),
            buildGroup({ id: 'root', logicalOperator: 'OR' }),
          ],
        }),
      ).toEqual({
        isConverted: false,
        failures: [
          {
            reason: 'INVALID_FILTER_GROUPS',
            message: 'Filter group ids must be unique',
          },
        ],
      });
      expect(
        toGroupsText({
          stepFilters: [
            buildNameFilter({ name: 'a', stepFilterGroupId: 'gone' }),
          ],
          stepFilterGroups: [
            buildGroup({ id: 'root', logicalOperator: 'AND' }),
          ],
        }),
      ).toEqual({
        isConverted: false,
        failures: [
          expect.objectContaining({ reason: 'INVALID_FILTER_GROUPS' }),
        ],
      });
    });
  });
});
