import { isObject, isString } from '@sniptt/guards';
import { type EventOccurrence } from 'twenty-shared/application';
import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import {
  type ExpressionFieldDescriptor,
  FieldMetadataType,
  RelationType,
  type StepFilter,
  type StepFilterGroup,
  StepLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';
import {
  compileValidationRuleExpressionNode,
  createValidationRuleExpressionNodeEvaluator,
  isDefined,
} from 'twenty-shared/utils';
import {
  convertStepFiltersToExpressionNode,
  STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND,
  type StepFilterConversionEvent,
} from 'twenty-shared/workflow';

import { filterEventsMatchingDatabaseEventTrigger } from 'src/engine/workspace-event-emitter/utils/filter-events-matching-database-event-trigger.util';
import { evaluateStepFilters } from 'src/modules/workflow/workflow-executor/workflow-actions/filter/utils/evaluate-step-filters.util';

const NOW = '2026-09-23T10:00:00.000Z';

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
  scalarField('aliases', FieldMetadataType.ARRAY),
  scalarField('rating', FieldMetadataType.RATING),
  scalarField('payload', FieldMetadataType.RAW_JSON),
  scalarField('externalId', FieldMetadataType.UUID),
  scalarField('fullName', FieldMetadataType.FULL_NAME),
  scalarField('amount', FieldMetadataType.CURRENCY),
  scalarField('emails', FieldMetadataType.EMAILS),
  scalarField('phones', FieldMetadataType.PHONES),
  scalarField('links', FieldMetadataType.LINKS),
  scalarField('address', FieldMetadataType.ADDRESS),
  scalarField('createdBy', FieldMetadataType.ACTOR),
  scalarField('owner', FieldMetadataType.MORPH_RELATION),
  {
    ...scalarField('company', FieldMetadataType.RELATION),
    relationType: RelationType.MANY_TO_ONE,
    relationTargetFields: [
      scalarField('id', FieldMetadataType.UUID, 'company-id'),
      scalarField('name', FieldMetadataType.TEXT, 'company-name'),
      scalarField('employees', FieldMetadataType.NUMBER, 'company-employees'),
      scalarField('isPublic', FieldMetadataType.BOOLEAN, 'company-isPublic'),
      scalarField('address', FieldMetadataType.ADDRESS, 'company-address'),
    ],
  },
];

const BASE_RECORD: Record<string, unknown> = {
  id: 'person-1',
  name: 'Acme',
  employees: 120,
  score: '4.5',
  isActive: true,
  closeDate: '2026-09-20',
  createdAt: '2026-09-16T08:30:00.000Z',
  stage: 'WON',
  tags: ['VIP', 'EU'],
  aliases: ['acme', 'ac'],
  rating: 'RATING_3',
  payload: { plan: 'Pro', seats: 5 },
  externalId: '20202020-0000-4000-8000-000000000001',
  fullName: { firstName: 'Ada', lastName: 'Lovelace' },
  amount: { amountMicros: 5000000, currencyCode: 'USD' },
  emails: { primaryEmail: 'ada@acme.com', additionalEmails: ['a@b.co'] },
  phones: {
    primaryPhoneNumber: '612345678',
    primaryPhoneCountryCode: 'FR',
    primaryPhoneCallingCode: '+33',
    additionalPhones: [],
  },
  links: {
    primaryLinkUrl: 'https://acme.com',
    primaryLinkLabel: 'Acme',
    secondaryLinks: [],
  },
  address: { addressCity: 'Paris', addressStreet1: '1 rue', addressLat: 48.8 },
  createdBy: { source: 'MANUAL', name: 'Ada', workspaceMemberId: 'member-1' },
  companyId: 'company-0',
  company: {
    id: 'company-0',
    name: 'Parent Co',
    employees: 9,
    isPublic: true,
    address: { addressCity: 'Lyon' },
  },
};

type Subject = {
  // What the filter is declared on: its type decides how the workflow filter compares
  type: string;
  path: string;
  subFieldName?: string;
  leftValues: unknown[];
  values: string[];
  // Kept out of the list of the operands tried when a type refuses most of them the same way
  operands?: ViewFilterOperand[];
};

const TEXT_VALUES = [
  '',
  'Acme',
  'acme',
  'cm',
  'null',
  '["Acme","Zed"]',
  '["cm"]',
  '[]',
  '2026-09-20',
];
const TEXT_LEFT_VALUES = [
  'Acme',
  'acme corp',
  'Zed',
  '',
  null,
  '2026-09-20T00:00:00.000Z',
];
const NUMBER_VALUES = ['', '0', '120', '120.5', '-3', 'abc', ' 12 ', '1e2'];
const DATE_VALUES = [
  '',
  'garbage',
  '2026-09-20',
  '2026-09-20T00:00:00.000Z',
  '2026-09-20T15:00:00.000Z',
  '2026-09-23',
  '2026-09-23T10:00:00.000Z',
  '2026-09-20T02:00:00.000+05:00',
  '{"start":"2026-09-20","end":"2026-09-23"}',
  '{"start":"2026-09-23","end":"2026-09-20"}',
  '{"direction":"PAST","amount":1,"unit":"WEEK"}',
  '{"direction":"PAST","amount":3,"unit":"DAY"}',
  '{"direction":"PAST","unit":"DAY"}',
  '{"direction":"NEXT","amount":2,"unit":"DAY"}',
  '{"direction":"NEXT","amount":1,"unit":"MONTH"}',
  '{"direction":"THIS","unit":"DAY"}',
  '{"direction":"THIS","unit":"MONTH"}',
  '{"direction":"THIS","unit":"WEEK"}',
  '{"direction":"THIS","unit":"WEEK","firstDayOfTheWeek":"SUNDAY"}',
  '{"direction":"THIS","unit":"WEEK","firstDayOfTheWeek":"MONDAY"}',
  '{"direction":"THIS","unit":"WEEK","firstDayOfTheWeek":"SATURDAY"}',
  '{"direction":"PAST","amount":1,"unit":"WEEK","firstDayOfTheWeek":"SUNDAY","timezone":"Europe/Paris"}',
  '{"direction":"NEXT","amount":1,"unit":"WEEK","firstDayOfTheWeek":"SATURDAY"}',
];
const DATE_LEFT_VALUES = [
  '2026-09-12',
  '2026-09-13',
  '2026-09-19',
  '2026-09-20',
  '2026-09-21',
  '2026-09-22',
  '2026-09-23',
  '2026-09-24',
  '2026-09-25',
  '2026-09-26',
  '2026-09-27',
  '2026-09-30',
  '2026-10-01',
  '2026-10-31',
  '2026-08-31',
  null,
];
const DATE_TIME_LEFT_VALUES = [
  '2026-09-13T00:00:00.000Z',
  '2026-09-19T23:59:59.999Z',
  '2026-09-20T00:00:00.000Z',
  '2026-09-20T14:59:59.999Z',
  '2026-09-20T15:00:00.000Z',
  '2026-09-20T15:00:00.001Z',
  '2026-09-20T23:59:59.999Z',
  '2026-09-21T00:00:00.000Z',
  '2026-09-22T23:59:59.999Z',
  '2026-09-23T00:00:00.000Z',
  '2026-09-23T09:59:59.999Z',
  '2026-09-23T10:00:00.000Z',
  '2026-09-23T10:00:00.001Z',
  '2026-09-23T23:59:59.999Z',
  '2026-09-24T00:00:00.000Z',
  '2026-09-25T23:59:59.999Z',
  '2026-09-26T00:00:00.000Z',
  '2026-09-27T00:00:00.000Z',
  '2026-10-01T00:00:00.000Z',
  '2026-09-01T00:00:00.000Z',
  '2026-08-31T23:59:59.999Z',
  null,
];
const LIST_VALUES = ['VIP', '["VIP","X"]', '["X","Y"]', '[]', '', 'EU'];
const LIST_LEFT_VALUES = [['VIP', 'EU'], ['EU'], ['X'], [], null];

const SUBJECTS: Subject[] = [
  {
    type: 'TEXT',
    path: 'name',
    leftValues: TEXT_LEFT_VALUES,
    values: TEXT_VALUES,
  },
  {
    type: 'NUMBER',
    path: 'employees',
    leftValues: [120, 0, -3, 120.5, 12, 100, null],
    values: NUMBER_VALUES,
  },
  {
    type: 'NUMERIC',
    path: 'score',
    leftValues: ['120', '0', '-3', '120.5', '12', 100, 0, null],
    values: NUMBER_VALUES,
  },
  {
    type: 'BOOLEAN',
    path: 'isActive',
    leftValues: [true, false, null],
    values: ['true', 'false', '', 'abc'],
  },
  {
    type: 'DATE',
    path: 'closeDate',
    leftValues: DATE_LEFT_VALUES,
    values: DATE_VALUES,
  },
  {
    type: 'DATE_TIME',
    path: 'createdAt',
    leftValues: DATE_TIME_LEFT_VALUES,
    values: DATE_VALUES,
  },
  {
    type: 'SELECT',
    path: 'stage',
    leftValues: ['WON', 'NEW', '', null],
    values: ['WON', 'LOST', '["WON","LOST"]', '["LOST",""]', '', '[]', '[""]'],
  },
  {
    type: 'MULTI_SELECT',
    path: 'tags',
    leftValues: LIST_LEFT_VALUES,
    values: LIST_VALUES,
  },
  {
    type: 'ARRAY',
    path: 'aliases',
    leftValues: LIST_LEFT_VALUES,
    values: LIST_VALUES,
  },
  {
    type: 'RATING',
    path: 'rating',
    leftValues: ['RATING_1', 'RATING_3', 'RATING_5', null],
    values: ['RATING_3', '3', 'RATING_1', 'RATING_5', '', 'abc', '0', '9'],
  },
  {
    type: 'RAW_JSON',
    path: 'payload',
    leftValues: [{ plan: 'Pro', seats: 5 }, { a: null }, ['pro'], {}, null],
    values: ['pro', 'PRO', 'seats', '5', '', 'null', 'zzz'],
  },
  {
    type: 'UUID',
    path: 'externalId',
    leftValues: [
      '20202020-0000-4000-8000-000000000001',
      '20202020-0000-4000-8000-000000000002',
      null,
    ],
    values: ['20202020-0000-4000-8000-000000000001', 'other', ''],
  },
  {
    type: 'RELATION',
    path: 'company',
    leftValues: [{ id: 'company-0' }, { id: 'company-9' }, null],
    values: ['company-0', 'other', ''],
  },
  {
    type: 'RELATION',
    path: 'companyId',
    leftValues: ['company-0', 'company-9', null],
    values: ['company-0', 'other', ''],
  },
  {
    type: 'UUID',
    path: 'company.id',
    leftValues: [{ id: 'company-0' }, { id: 'company-9' }, null],
    values: ['company-0', 'other', ''],
  },
  {
    type: 'FULL_NAME',
    path: 'fullName.firstName',
    subFieldName: 'firstName',
    leftValues: TEXT_LEFT_VALUES,
    values: TEXT_VALUES,
  },
  {
    type: 'EMAILS',
    path: 'emails.primaryEmail',
    subFieldName: 'primaryEmail',
    leftValues: ['ada@acme.com', '', null],
    values: ['', 'acme', 'ada@acme.com', '["acme","zed"]'],
  },
  {
    type: 'EMAILS',
    path: 'emails.additionalEmails',
    subFieldName: 'additionalEmails',
    leftValues: [['a@b.co', 'c@d.co'], [], null],
    values: ['', 'a@b.co', '["a@b.co","zed"]', '[]', 'a@'],
  },
  {
    type: 'PHONES',
    path: 'phones.primaryPhoneNumber',
    subFieldName: 'primaryPhoneNumber',
    leftValues: ['612345678', '', null],
    values: ['', '6123', '612345678'],
  },
  {
    type: 'LINKS',
    path: 'links.primaryLinkUrl',
    subFieldName: 'primaryLinkUrl',
    leftValues: ['https://acme.com', '', null],
    values: ['', 'acme', 'https://acme.com'],
  },
  {
    type: 'ADDRESS',
    path: 'address.addressCity',
    subFieldName: 'addressCity',
    leftValues: ['Paris', '', null],
    values: ['', 'Par', 'Paris', 'paris'],
  },
  {
    type: 'CURRENCY',
    path: 'amount.amountMicros',
    subFieldName: 'amountMicros',
    leftValues: [5000000, '5000000', 0, null],
    values: ['', '0', '5000000', '4999999', 'abc'],
  },
  {
    type: 'CURRENCY',
    path: 'amount.currencyCode',
    subFieldName: 'currencyCode',
    leftValues: ['USD', 'EUR', '', null],
    values: ['USD', 'US', '["USD","GBP"]', '["GBP"]', '[]', ''],
  },
  {
    type: 'ACTOR',
    path: 'createdBy.name',
    subFieldName: 'name',
    leftValues: ['Ada', '', null],
    values: ['', 'Ad', 'Ada', 'ada'],
  },
  {
    type: 'ACTOR',
    path: 'createdBy.source',
    subFieldName: 'source',
    leftValues: ['MANUAL', 'API', null],
    values: ['MANUAL', '["MANUAL","IMPORT"]', '["IMPORT",""]', ''],
  },
  {
    type: 'ACTOR',
    path: 'createdBy.workspaceMemberId',
    subFieldName: 'workspaceMemberId',
    leftValues: ['member-1', 'member-2', null],
    values: ['member-1', 'other', ''],
  },
  {
    type: 'TEXT',
    path: 'company.name',
    leftValues: [
      { id: 'company-0', name: 'Parent Co' },
      { id: 'company-0', name: '' },
      { id: 'company-0', name: null },
      null,
    ],
    values: ['', 'Parent', 'Parent Co'],
  },
  {
    type: 'NUMBER',
    path: 'company.employees',
    leftValues: [
      { id: 'company-0', employees: 9 },
      { id: 'company-0', employees: 0 },
      { id: 'company-0', employees: null },
      null,
    ],
    values: ['', '0', '9', '10'],
  },
  {
    type: 'BOOLEAN',
    path: 'company.isPublic',
    leftValues: [
      { id: 'company-0', isPublic: true },
      { id: 'company-0', isPublic: false },
      null,
    ],
    values: ['true', 'false'],
  },
  {
    type: 'TEXT',
    path: 'company.address.addressCity',
    subFieldName: 'addressCity',
    leftValues: [
      { id: 'company-0', address: { addressCity: 'Lyon' } },
      { id: 'company-0', address: { addressCity: '' } },
      { id: 'company-0', address: null },
      null,
    ],
    values: ['', 'Ly', 'Lyon'],
  },
];

const ALL_OPERANDS = Object.values(ViewFilterOperand);

const ROOT_GROUP: StepFilterGroup = {
  id: 'root',
  logicalOperator: StepLogicalOperator.AND,
};

const buildStepFilter = ({
  id = 'filter',
  type,
  path,
  subFieldName,
  operand,
  value,
  stepFilterGroupId = ROOT_GROUP.id,
}: {
  id?: string;
  type: string;
  path: string;
  subFieldName?: string;
  operand: ViewFilterOperand;
  value: string;
  stepFilterGroupId?: string;
}): StepFilter => ({
  id,
  type,
  stepOutputKey: `{{trigger.${path}}}`,
  operand,
  value,
  stepFilterGroupId,
  ...(isDefined(subFieldName) && { compositeFieldSubFieldName: subFieldName }),
});

const withFieldValue = ({
  record,
  path,
  value,
  recordIndex,
}: {
  record: Record<string, unknown>;
  path: string;
  value: unknown;
  recordIndex: number;
}): Record<string, unknown> => {
  const [fieldName = '', subFieldName] = path.split('.');

  if (fieldName === 'company') {
    // Each record points to its own company, so the related records can differ within a batch
    const company = isObject(value)
      ? {
          ...(record.company as object),
          ...value,
          id:
            'id' in value && value.id !== 'company-0'
              ? value.id
              : `company-${recordIndex}`,
        }
      : null;

    return { ...record, company, companyId: company?.id ?? null };
  }

  if (fieldName === 'companyId') {
    return {
      ...record,
      companyId: value,
      company: isDefined(value) ? { id: value } : null,
    };
  }

  return {
    ...record,
    [fieldName]: isDefined(subFieldName)
      ? { ...(record[fieldName] as object), [subFieldName]: value }
      : value,
  };
};

const buildRecordEvent = (
  properties: Record<string, unknown>,
  recordId: string,
): ObjectRecordEvent =>
  ({
    recordId,
    userId: 'user-1',
    workspaceMemberId: 'member-1',
    properties,
  }) as ObjectRecordEvent;

type Outcome = 'MATCH' | 'NO_MATCH' | 'FAILURE';

type ConditionOutcome = Outcome | 'NOT_CONVERTED';

type FilterCase = {
  type: string;
  subFieldName?: string;
  operand: ViewFilterOperand;
  // The value as the filter stores it, a text or a variable
  value: string;
  leftValue: unknown;
  // What a variable value resolves to
  variableValue?: unknown;
};

type DeliberateDifference = {
  name: string;
  isExplaining: (filterCase: FilterCase) => boolean;
};

const CONTAINMENT_OPERANDS = [
  ViewFilterOperand.CONTAINS,
  ViewFilterOperand.DOES_NOT_CONTAIN,
];
const EQUALITY_OPERANDS = [ViewFilterOperand.IS, ViewFilterOperand.IS_NOT];
const EMPTINESS_OPERANDS = [
  ViewFilterOperand.IS_EMPTY,
  ViewFilterOperand.IS_NOT_EMPTY,
];
const ORDERING_OPERANDS = [
  ViewFilterOperand.GREATER_THAN_OR_EQUAL,
  ViewFilterOperand.LESS_THAN_OR_EQUAL,
];
const UNTYPED_TYPES = ['string', 'unknown', 'object'];

const isVariableValue = ({ value }: FilterCase) => value.includes('{{');

const isLoneVariableValue = ({ value }: FilterCase) =>
  /^\{\{[^{}]+\}\}$/.test(value);

// Compared to a variable holding nothing, a filter asks whether its own value is empty
const getAskedOperand = (filterCase: FilterCase) =>
  isLoneVariableValue(filterCase) && filterCase.variableValue === null
    ? (STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND[filterCase.operand] ??
      filterCase.operand)
    : filterCase.operand;

const isEmptyListOrObject = (value: unknown) =>
  isObject(value) && Object.keys(value).length === 0;

// Every way a converted condition is allowed to match differently from its step filter
const DELIBERATE_DIFFERENCES: DeliberateDifference[] = [
  {
    // "Contains" turned what is not a text into one, nothing into "null", and looked for any item of a list variable
    name: 'a value that is not a text is no longer searched as its text',
    isExplaining: (filterCase) => {
      const { type, subFieldName, leftValue, variableValue } = filterCase;
      const askedOperand = getAskedOperand(filterCase);

      return (
        (CONTAINMENT_OPERANDS.includes(askedOperand) ||
          (type === 'CURRENCY' &&
            subFieldName === 'currencyCode' &&
            EQUALITY_OPERANDS.includes(askedOperand))) &&
        ((!isString(leftValue) && !Array.isArray(leftValue)) ||
          (isVariableValue(filterCase) &&
            isDefined(variableValue) &&
            !isString(variableValue)))
      );
    },
  },
  {
    name: 'two texts that write the same date are equal',
    isExplaining: ({ operand, leftValue, value, variableValue }) =>
      EQUALITY_OPERANDS.includes(operand) &&
      isString(leftValue) &&
      /^\d{4}-\d{2}-\d{2}/.test(leftValue) &&
      /^\d{4}-\d{2}-\d{2}/.test(String(variableValue ?? value)),
  },
  {
    name: 'a currency code is matched whole, not as a part of a code',
    isExplaining: ({ type, subFieldName, operand, leftValue, value }) =>
      type === 'CURRENCY' &&
      subFieldName === 'currencyCode' &&
      EQUALITY_OPERANDS.includes(operand) &&
      isString(leftValue) &&
      !value.startsWith('['),
  },
  {
    name: 'an untyped value that is not a text or a list is not empty',
    isExplaining: (filterCase) =>
      [...UNTYPED_TYPES, 'array'].includes(filterCase.type) &&
      EMPTINESS_OPERANDS.includes(getAskedOperand(filterCase)) &&
      isDefined(filterCase.leftValue) &&
      !isString(filterCase.leftValue) &&
      !Array.isArray(filterCase.leftValue),
  },
  {
    name: 'nothing is not ordered as zero',
    isExplaining: ({ type, operand, leftValue }) =>
      UNTYPED_TYPES.includes(type) &&
      ORDERING_OPERANDS.includes(operand) &&
      leftValue === null,
  },
  {
    name: 'an empty list or object is no number',
    isExplaining: ({ type, leftValue }) =>
      type === 'number' && isEmptyListOrObject(leftValue),
  },
  {
    name: 'a variable holding an empty text is compared as a text',
    isExplaining: ({ type, subFieldName, operand, variableValue }) =>
      (type === 'SELECT' || (type === 'ACTOR' && subFieldName === 'source')) &&
      EQUALITY_OPERANDS.includes(operand) &&
      variableValue === '',
  },
  {
    name: 'the texts "true" and "false" are not booleans when compared to a variable',
    isExplaining: (filterCase) =>
      filterCase.type === 'boolean' &&
      isVariableValue(filterCase) &&
      [filterCase.leftValue, filterCase.variableValue].some(
        (value) => value === 'true' || value === 'false',
      ),
  },
  {
    name: 'a variable missing from the event reads as one holding nothing',
    isExplaining: (filterCase) =>
      isLoneVariableValue(filterCase) && filterCase.variableValue === undefined,
  },
  {
    name: 'a text with variables leaves out the ones holding nothing',
    isExplaining: (filterCase) =>
      isVariableValue(filterCase) &&
      !isLoneVariableValue(filterCase) &&
      !isDefined(filterCase.variableValue),
  },
];

const explainedDifferenceCounts = new Map<string, number>();

type Comparison = {
  filterCase: FilterCase;
  description: string;
  stepFilterOutcome: Outcome;
  conditionOutcome: ConditionOutcome;
};

// A filter that fails lets nothing through, as a condition that fails, matches nothing or cannot be written
const isSameOutcome = ({ stepFilterOutcome, conditionOutcome }: Comparison) =>
  (stepFilterOutcome === 'MATCH') === (conditionOutcome === 'MATCH');

const listUnexplainedDifferences = (comparisons: Comparison[]): string[] =>
  comparisons.flatMap((comparison) => {
    if (isSameOutcome(comparison)) {
      return [];
    }

    const { filterCase, description, stepFilterOutcome, conditionOutcome } =
      comparison;
    const deliberateDifference =
      conditionOutcome === 'NOT_CONVERTED'
        ? undefined
        : DELIBERATE_DIFFERENCES.find(({ isExplaining }) =>
            isExplaining(filterCase),
          );

    if (!isDefined(deliberateDifference)) {
      return [
        `${description}: filter ${stepFilterOutcome}, condition ${conditionOutcome}`,
      ];
    }

    explainedDifferenceCounts.set(
      deliberateDifference.name,
      (explainedDifferenceCounts.get(deliberateDifference.name) ?? 0) + 1,
    );

    return [];
  });

const evaluateWithStepFilters = ({
  stepFilters,
  stepFilterGroups,
  payload,
}: {
  stepFilters: StepFilter[];
  stepFilterGroups: StepFilterGroup[];
  payload: unknown;
}): Outcome => {
  try {
    return evaluateStepFilters({
      stepFilters,
      stepFilterGroups,
      context: { trigger: payload },
    })
      ? 'MATCH'
      : 'NO_MATCH';
  } catch {
    return 'FAILURE';
  }
};

const findRelatedRecordsAmong =
  (events: ObjectRecordEvent[]) =>
  async ({ recordIds }: { recordIds: string[] }) => ({
    relatedRecords: events
      .flatMap(({ properties }) => {
        const { before, after } = properties as {
          before?: Record<string, unknown>;
          after?: Record<string, unknown>;
        };

        return [before?.company, after?.company];
      })
      .filter(
        (company): company is Record<string, unknown> =>
          isObject(company) &&
          'id' in company &&
          recordIds.includes(String(company.id)),
      ),
  });

type RecordEventAction = (StepFilterConversionEvent & {
  kind: 'RECORD_EVENT';
})['action'];

const evaluateOnRecordEvents = async ({
  stepFilters,
  stepFilterGroups = [ROOT_GROUP],
  events,
  action = 'updated',
}: {
  stepFilters: StepFilter[];
  stepFilterGroups?: StepFilterGroup[];
  events: ObjectRecordEvent[];
  action?: RecordEventAction;
}): Promise<
  { stepFilterOutcome: Outcome; conditionOutcome: ConditionOutcome }[]
> => {
  const conversion = convertStepFiltersToExpressionNode({
    stepFilters,
    stepFilterGroups,
    fields: FIELDS,
    event: { kind: 'RECORD_EVENT', action },
  });
  const matchingEvents =
    conversion.isConverted && isDefined(conversion.node)
      ? await filterEventsMatchingDatabaseEventTrigger({
          events,
          eventName: `person.${action}`,
          conditionTree: conversion.node,
          fields: FIELDS,
          findRelatedRecords: findRelatedRecordsAmong(events),
        })
      : { events, conditionErrorMessage: undefined };

  return events.map((event) => ({
    stepFilterOutcome: evaluateWithStepFilters({
      stepFilters,
      stepFilterGroups,
      payload: event,
    }),
    conditionOutcome: !conversion.isConverted
      ? 'NOT_CONVERTED'
      : matchingEvents.events.includes(event)
        ? 'MATCH'
        : isDefined(matchingEvents.conditionErrorMessage)
          ? 'FAILURE'
          : 'NO_MATCH',
  }));
};

const evaluateOnAppEvent = ({
  stepFilters,
  stepFilterGroups = [ROOT_GROUP],
  occurrence,
}: {
  stepFilters: StepFilter[];
  stepFilterGroups?: StepFilterGroup[];
  occurrence: EventOccurrence;
}): { stepFilterOutcome: Outcome; conditionOutcome: ConditionOutcome } => {
  const stepFilterOutcome = evaluateWithStepFilters({
    stepFilters,
    stepFilterGroups,
    payload: occurrence,
  });
  const conversion = convertStepFiltersToExpressionNode({
    stepFilters,
    stepFilterGroups,
    fields: [],
    event: { kind: 'APP_EVENT' },
  });

  if (!conversion.isConverted) {
    return { stepFilterOutcome, conditionOutcome: 'NOT_CONVERTED' };
  }

  if (!isDefined(conversion.node)) {
    return { stepFilterOutcome, conditionOutcome: 'MATCH' };
  }

  const variableRootNames = [EXPRESSION_EVENT_VARIABLE_NAME];
  const compilation = compileValidationRuleExpressionNode({
    node: conversion.node,
    fields: [],
    variableRootNames,
  });
  const evaluation = createValidationRuleExpressionNodeEvaluator({
    node: conversion.node,
    fields: [],
    variableRootNames,
  })({
    now: NOW,
    variables: { [EXPRESSION_EVENT_VARIABLE_NAME]: occurrence },
  });

  return {
    stepFilterOutcome,
    conditionOutcome:
      !compilation.isValid || evaluation.status === 'errored'
        ? 'FAILURE'
        : evaluation.status === 'passed'
          ? 'MATCH'
          : 'NO_MATCH',
  };
};

const describeCase = ({
  type,
  path,
  operand,
  value,
  leftValue,
  variableValue,
}: FilterCase & { path: string }) =>
  `${type} ${path} ${operand} ${JSON.stringify(value)} on ${JSON.stringify(leftValue)}${
    value.includes('{{') ? ` with ${JSON.stringify(variableValue)}` : ''
  }`;

const buildUpdatedEvents = ({
  subject,
  variableValues,
}: {
  subject: Subject;
  variableValues: unknown[];
}) =>
  subject.leftValues.flatMap((leftValue, leftIndex) =>
    variableValues.map((variableValue, variableIndex) => ({
      leftValue,
      variableValue,
      event: buildRecordEvent(
        {
          before: withFieldValue({
            record: BASE_RECORD,
            path: subject.path,
            value: variableValue,
            recordIndex: 1000 + leftIndex * 100 + variableIndex,
          }),
          after: withFieldValue({
            record: BASE_RECORD,
            path: subject.path,
            value: leftValue,
            recordIndex: leftIndex * 100 + variableIndex,
          }),
          updatedFields: [],
          diff: {},
        },
        `record-${leftIndex}-${variableIndex}`,
      ),
    })),
  );

const compareSubjectOnUpdates = async ({
  subject,
  values,
  variableValues = [null],
}: {
  subject: Subject;
  values: string[];
  variableValues?: unknown[];
}): Promise<Comparison[]> => {
  const eventCases = buildUpdatedEvents({ subject, variableValues });
  const comparisons: Comparison[] = [];

  for (const operand of subject.operands ?? ALL_OPERANDS) {
    for (const value of values) {
      const outcomes = await evaluateOnRecordEvents({
        stepFilters: [
          buildStepFilter({
            type: subject.type,
            path: `properties.after.${subject.path}`,
            subFieldName: subject.subFieldName,
            operand,
            value,
          }),
        ],
        events: eventCases.map(({ event }) => event),
      });

      comparisons.push(
        ...outcomes.map((outcome, eventIndex) => {
          const filterCase: FilterCase = {
            type: subject.type,
            subFieldName: subject.subFieldName,
            operand,
            value,
            leftValue: eventCases[eventIndex]?.leftValue,
            variableValue: eventCases[eventIndex]?.variableValue,
          };

          return {
            ...outcome,
            filterCase,
            description: describeCase({ ...filterCase, path: subject.path }),
          };
        }),
      );
    }
  }

  return comparisons;
};

// A related record is read as it is now, never as it was, and a list is not compared to a list
const SUBJECTS_COMPARED_TO_VARIABLES = SUBJECTS.filter(
  ({ type, path, subFieldName }) =>
    (!path.startsWith('company.') || path === 'company.id') &&
    !['MULTI_SELECT', 'ARRAY', 'RAW_JSON'].includes(type) &&
    subFieldName !== 'additionalEmails',
);

const APP_EVENT_PROPERTY_VALUES = [
  'abc',
  'Acme',
  '',
  '120',
  '5',
  'true',
  0,
  5,
  120,
  -1,
  true,
  false,
  null,
  ['a', 'b'],
  ['120'],
  [],
  { a: 1 },
  {},
];
const APP_EVENT_FILTER_VALUES = [
  '',
  'abc',
  'a',
  'Acme',
  '120',
  '5',
  '0',
  '-1',
  'true',
  'false',
  'null',
  '["a","z"]',
  '{{trigger.properties.other}}',
  'a{{trigger.properties.other}}',
];
const APP_EVENT_VARIABLE_VALUES = [
  'abc',
  'bc',
  '',
  '120',
  5,
  true,
  null,
  ['a', 'z'],
];
const APP_EVENT_TYPES = [
  'string',
  'unknown',
  'object',
  'number',
  'boolean',
  'array',
];

let comparisonCount = 0;

const expectNoUnexplainedDifference = (comparisons: Comparison[]) => {
  comparisonCount += comparisons.length;

  expect(listUnexplainedDifferences(comparisons)).toEqual([]);
};

describe('a step filter and the condition it converts to', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should match the same records for every operand of every field type', async () => {
    for (const subject of SUBJECTS) {
      expectNoUnexplainedDifference(
        await compareSubjectOnUpdates({ subject, values: subject.values }),
      );
    }
  });

  it('should match the same records when the value is a variable, holding something or nothing', async () => {
    for (const subject of SUBJECTS_COMPARED_TO_VARIABLES) {
      expectNoUnexplainedDifference(
        await compareSubjectOnUpdates({
          subject,
          values: [`{{trigger.properties.before.${subject.path}}}`],
          variableValues: subject.leftValues,
        }),
      );
    }
  });

  it('should match the same records when the value is a text with a variable in it', async () => {
    const subject: Subject = {
      type: 'TEXT',
      path: 'name',
      leftValues: ['Acme Corp', 'Acme', ' Corp', 'null Corp', '', null],
      values: [],
    };

    expectNoUnexplainedDifference(
      await compareSubjectOnUpdates({
        subject,
        values: [
          '{{trigger.properties.before.name}} Corp',
          'x{{trigger.properties.before.name}}',
          '{{trigger.properties.before.name}}{{trigger.properties.before.stage}}',
        ],
        variableValues: ['Acme', '', null],
      }),
    );
  });

  it.each<RecordEventAction>([
    'created',
    'updated',
    'upserted',
    'restored',
    'deleted',
    'destroyed',
  ])(
    'should read the record and the one before it as the %s event carries them',
    async (action) => {
      const snapshots = [
        { name: 'Acme', isActive: false, companyId: 'company-0' },
        { name: 'Zed', isActive: null, companyId: null },
      ].map((snapshot) => ({
        ...snapshot,
        company: isDefined(snapshot.companyId)
          ? { id: snapshot.companyId }
          : null,
      }));
      const eventCases = snapshots.flatMap((before, beforeIndex) =>
        snapshots.map((after, afterIndex) => ({
          before: action === 'created' ? undefined : before,
          after,
          event: buildRecordEvent(
            {
              ...(action !== 'created' && {
                before: { ...BASE_RECORD, ...before },
              }),
              after: { ...BASE_RECORD, ...after },
            },
            `record-${beforeIndex}-${afterIndex}`,
          ),
        })),
      );
      const filters = [
        { type: 'TEXT', fieldName: 'name', values: ['Acme', ''] },
        { type: 'BOOLEAN', fieldName: 'isActive', values: ['true', 'false'] },
        { type: 'RELATION', fieldName: 'companyId', values: ['company-0'] },
        { type: 'RELATION', fieldName: 'company', values: ['company-0'] },
      ];
      const comparisons: Comparison[] = [];

      for (const { type, fieldName, values } of filters) {
        for (const snapshotName of ['before', 'after']) {
          for (const operand of [...EQUALITY_OPERANDS, ...EMPTINESS_OPERANDS]) {
            for (const value of values) {
              const outcomes = await evaluateOnRecordEvents({
                stepFilters: [
                  buildStepFilter({
                    type,
                    path: `properties.${snapshotName}.${fieldName}`,
                    operand,
                    value,
                  }),
                ],
                events: eventCases.map(({ event }) => event),
                action,
              });

              comparisons.push(
                ...outcomes.map((outcome, eventIndex) => {
                  const snapshot =
                    eventCases[eventIndex]?.[
                      snapshotName === 'before' ? 'before' : 'after'
                    ];
                  const filterCase: FilterCase = {
                    type,
                    operand,
                    value,
                    leftValue:
                      fieldName === 'company'
                        ? snapshot?.companyId
                        : snapshot?.[fieldName as keyof typeof snapshot],
                  };

                  return {
                    ...outcome,
                    filterCase,
                    description: `${action}: ${describeCase({ ...filterCase, path: `${snapshotName}.${fieldName}` })}`,
                  };
                }),
              );
            }
          }
        }
      }

      expectNoUnexplainedDifference(comparisons);
    },
  );

  it('should match the same events on what an event carries beside the record', async () => {
    const envelopes: { updatedFields: string[]; userId: string | null }[] = [
      { updatedFields: ['name', 'stage'], userId: 'user-1' },
      { updatedFields: ['stage'], userId: 'user-2' },
      { updatedFields: [], userId: null },
    ];
    const events = envelopes.map(({ updatedFields, userId }, eventIndex) => ({
      ...buildRecordEvent(
        {
          before: BASE_RECORD,
          after: BASE_RECORD,
          updatedFields,
          diff: Object.fromEntries(
            updatedFields.map((fieldName) => [
              fieldName,
              { before: 'Zed', after: 'Acme' },
            ]),
          ),
        },
        `record-${eventIndex}`,
      ),
      userId,
    })) as ObjectRecordEvent[];
    const filters = [
      {
        type: 'array',
        path: 'properties.updatedFields',
        values: ['name', '["name","tags"]', 'tags'],
      },
      { type: 'string', path: 'userId', values: ['user-1', ''] },
      { type: 'UUID', path: 'userId', values: ['user-1', ''] },
      { type: 'string', path: 'recordId', values: ['record-0'] },
      { type: 'string', path: 'workspaceMemberId', values: ['member-1'] },
      {
        type: 'TEXT',
        path: 'properties.diff.name.after',
        values: ['Acme', '{{trigger.properties.diff.name.before}}'],
      },
      { type: 'unknown', path: 'properties.diff.name', values: [''] },
    ];
    const comparisons: Comparison[] = [];

    for (const { type, path, values } of filters) {
      for (const operand of ALL_OPERANDS) {
        for (const value of values) {
          const outcomes = await evaluateOnRecordEvents({
            stepFilters: [buildStepFilter({ type, path, operand, value })],
            events,
          });

          comparisons.push(
            ...outcomes.map((outcome, eventIndex) => {
              const event = events[eventIndex];
              const filterCase: FilterCase = {
                type,
                operand,
                value,
                leftValue: path
                  .split('.')
                  .reduce<unknown>(
                    (container, key) =>
                      isObject(container)
                        ? (container as Record<string, unknown>)[key]
                        : undefined,
                    event,
                  ),
                variableValue: envelopes[eventIndex]?.updatedFields.includes(
                  'name',
                )
                  ? 'Zed'
                  : undefined,
              };

              return {
                ...outcome,
                filterCase,
                description: describeCase({ ...filterCase, path }),
              };
            }),
          );
        }
      }
    }

    expectNoUnexplainedDifference(comparisons);
  });

  it('should match the same app events on values of any kind', () => {
    const comparisons: Comparison[] = [];

    for (const type of APP_EVENT_TYPES) {
      for (const operand of ALL_OPERANDS) {
        for (const value of APP_EVENT_FILTER_VALUES) {
          for (const leftValue of [...APP_EVENT_PROPERTY_VALUES, undefined]) {
            for (const variableValue of value.includes('{{')
              ? [...APP_EVENT_VARIABLE_VALUES, undefined]
              : [undefined]) {
              const filterCase: FilterCase = {
                type,
                operand,
                value,
                leftValue,
                variableValue,
              };

              comparisons.push({
                ...evaluateOnAppEvent({
                  stepFilters: [
                    buildStepFilter({
                      type,
                      path: 'properties.plan',
                      operand,
                      value,
                    }),
                  ],
                  occurrence: {
                    id: 'occurrence-1',
                    type: 'subscription.changed',
                    occurredAt: NOW,
                    properties: {
                      ...(leftValue !== undefined && { plan: leftValue }),
                      ...(variableValue !== undefined && {
                        other: variableValue,
                      }),
                    },
                  },
                }),
                filterCase,
                description: describeCase({
                  ...filterCase,
                  path: 'properties.plan',
                }),
              });
            }
          }
        }
      }
    }

    expectNoUnexplainedDifference(comparisons);
  });

  it('should match the same records for filters combined in groups', async () => {
    const orGroup = (id: string, parentStepFilterGroupId?: string) => ({
      id,
      logicalOperator: StepLogicalOperator.OR,
      ...(isDefined(parentStepFilterGroupId) && { parentStepFilterGroupId }),
    });
    const andGroup = (id: string, parentStepFilterGroupId?: string) => ({
      id,
      logicalOperator: StepLogicalOperator.AND,
      ...(isDefined(parentStepFilterGroupId) && { parentStepFilterGroupId }),
    });
    const isNamed = (name: string, stepFilterGroupId: string) =>
      buildStepFilter({
        id: `name-${name}-${stepFilterGroupId}`,
        type: 'TEXT',
        path: 'properties.after.name',
        operand: ViewFilterOperand.IS,
        value: name,
        stepFilterGroupId,
      });
    const hasEmployees = (minimum: string, stepFilterGroupId: string) =>
      buildStepFilter({
        id: `employees-${minimum}-${stepFilterGroupId}`,
        type: 'NUMBER',
        path: 'properties.after.employees',
        operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
        value: minimum,
        stepFilterGroupId,
      });
    const isStage = (stage: string, stepFilterGroupId: string) =>
      buildStepFilter({
        id: `stage-${stage}-${stepFilterGroupId}`,
        type: 'SELECT',
        path: 'properties.after.stage',
        operand: ViewFilterOperand.IS,
        value: stage,
        stepFilterGroupId,
      });
    const filterSets: {
      stepFilters: StepFilter[];
      stepFilterGroups: StepFilterGroup[];
    }[] = [
      { stepFilters: [], stepFilterGroups: [] },
      { stepFilters: [], stepFilterGroups: [andGroup('root')] },
      { stepFilters: [], stepFilterGroups: [orGroup('root')] },
      {
        stepFilters: [isNamed('Acme', 'gone'), hasEmployees('100', 'gone')],
        stepFilterGroups: [],
      },
      {
        stepFilters: [isNamed('Acme', 'root'), hasEmployees('100', 'root')],
        stepFilterGroups: [andGroup('root')],
      },
      {
        stepFilters: [isNamed('Acme', 'root'), hasEmployees('100', 'root')],
        stepFilterGroups: [orGroup('root')],
      },
      {
        stepFilters: [isNamed('Acme', 'first'), hasEmployees('100', 'second')],
        stepFilterGroups: [orGroup('first'), orGroup('second')],
      },
      {
        stepFilters: [
          isNamed('Acme', 'root'),
          hasEmployees('100', 'either'),
          isStage('WON', 'either'),
        ],
        stepFilterGroups: [andGroup('root'), orGroup('either', 'root')],
      },
      {
        stepFilters: [
          isStage('WON', 'root'),
          isNamed('Acme', 'both'),
          hasEmployees('100', 'both'),
          isNamed('Zed', 'deep'),
          isStage('NEW', 'deep'),
        ],
        stepFilterGroups: [
          orGroup('root'),
          andGroup('both', 'root'),
          orGroup('deep', 'both'),
        ],
      },
      {
        stepFilters: [isNamed('Acme', 'root')],
        stepFilterGroups: [
          andGroup('root'),
          orGroup('empty', 'root'),
          andGroup('emptyToo', 'empty'),
        ],
      },
      {
        stepFilters: [isNamed('Acme', 'root')],
        stepFilterGroups: [orGroup('root'), andGroup('empty', 'root')],
      },
      {
        stepFilters: [isNamed('Acme', 'root'), hasEmployees('100', 'orphan')],
        stepFilterGroups: [andGroup('root'), andGroup('orphan', 'gone')],
      },
      {
        stepFilters: [isNamed('Acme', 'loop')],
        stepFilterGroups: [andGroup('loop', 'loop')],
      },
      {
        stepFilters: [isNamed('Acme', 'root')],
        stepFilterGroups: [andGroup('root'), andGroup('root')],
      },
      {
        stepFilters: [isNamed('Acme', 'gone')],
        stepFilterGroups: [andGroup('root')],
      },
    ];
    const records = ['Acme', 'Zed'].flatMap((name) =>
      [120, 5].flatMap((employees) =>
        ['WON', 'NEW'].map((stage) => ({ name, employees, stage })),
      ),
    );
    const events = records.map((record, recordIndex) =>
      buildRecordEvent(
        { before: BASE_RECORD, after: { ...BASE_RECORD, ...record } },
        `record-${recordIndex}`,
      ),
    );
    const comparisons: Comparison[] = [];

    for (const [filterSetIndex, filterSet] of filterSets.entries()) {
      const outcomes = await evaluateOnRecordEvents({ ...filterSet, events });

      comparisons.push(
        ...outcomes.map((outcome, eventIndex) => ({
          ...outcome,
          filterCase: {
            type: 'GROUPS',
            operand: ViewFilterOperand.IS,
            value: '',
            leftValue: null,
          },
          description: `filter set #${filterSetIndex} on ${JSON.stringify(records[eventIndex])}`,
        })),
      );
    }

    expectNoUnexplainedDifference(comparisons);
  });

  it('should need every difference it allows', () => {
    expect(
      DELIBERATE_DIFFERENCES.map(({ name }) => name).filter(
        (name) => !explainedDifferenceCounts.has(name),
      ),
    ).toEqual([]);
    expect(comparisonCount).toBeGreaterThan(100000);
  });
});
