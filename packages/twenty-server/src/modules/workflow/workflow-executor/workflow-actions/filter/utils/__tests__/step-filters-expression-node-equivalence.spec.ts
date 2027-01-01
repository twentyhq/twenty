import {
  isBoolean,
  isNull,
  isNumber,
  isObject,
  isString,
  isUndefined,
} from '@sniptt/guards';
import { type EventOccurrence } from 'twenty-shared/application';
import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { type ObjectRecordBaseEvent } from 'twenty-shared/database-events';
import {
  type ExpressionFieldDescriptor,
  FieldMetadataType,
  RelationType,
  type StepFilter,
  type StepFilterGroup,
  type StepFilterWithPotentiallyDeprecatedOperand,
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
  type StepFilterConversionMode,
} from 'twenty-shared/workflow';

import { filterEventsMatchingDatabaseEventTrigger } from 'src/engine/workspace-event-emitter/utils/filter-events-matching-database-event-trigger.util';
import { evaluateStepFilters } from 'src/modules/workflow/workflow-executor/workflow-actions/filter/utils/evaluate-step-filters.util';

const NOW = '2026-09-23T10:00:00.000Z';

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
  scalarField({ name: 'aliases', type: FieldMetadataType.ARRAY }),
  scalarField({ name: 'rating', type: FieldMetadataType.RATING }),
  scalarField({ name: 'payload', type: FieldMetadataType.RAW_JSON }),
  scalarField({ name: 'externalId', type: FieldMetadataType.UUID }),
  scalarField({ name: 'fullName', type: FieldMetadataType.FULL_NAME }),
  scalarField({ name: 'amount', type: FieldMetadataType.CURRENCY }),
  scalarField({ name: 'emails', type: FieldMetadataType.EMAILS }),
  scalarField({ name: 'phones', type: FieldMetadataType.PHONES }),
  scalarField({ name: 'links', type: FieldMetadataType.LINKS }),
  scalarField({ name: 'address', type: FieldMetadataType.ADDRESS }),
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
        name: 'employees',
        type: FieldMetadataType.NUMBER,
        universalIdentifier: 'company-employees',
      }),
      scalarField({
        name: 'isPublic',
        type: FieldMetadataType.BOOLEAN,
        universalIdentifier: 'company-isPublic',
      }),
      scalarField({
        name: 'address',
        type: FieldMetadataType.ADDRESS,
        universalIdentifier: 'company-address',
      }),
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
  type: string;
  path: string;
  subFieldName?: string;
  leftValues: unknown[];
  values: string[];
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
  '[5, "cm"]',
  '[true, null, {"a":1}, ["Zed"]]',
];
const TEXT_LEFT_VALUES = [
  'Acme',
  'acme corp',
  'Zed',
  '',
  null,
  '2026-09-20T00:00:00.000Z',
  'Suite 5',
  'true or null',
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
const LIST_VALUES = [
  'VIP',
  '["VIP","X"]',
  '["X","Y"]',
  '[]',
  '',
  'EU',
  '[5, "EU"]',
  '[null, true]',
];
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
    values: ['USD', 'US', '["USD","GBP"]', '["GBP"]', '[]', '', '["USD", 5]'],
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
    type: 'number',
    path: 'employees',
    leftValues: [120, 0, -3, null],
    values: NUMBER_VALUES,
  },
  {
    type: 'boolean',
    path: 'isActive',
    leftValues: [true, false, null],
    values: ['true', 'false', '', 'abc'],
  },
  {
    type: 'array',
    path: 'aliases',
    leftValues: LIST_LEFT_VALUES,
    values: LIST_VALUES,
  },
  {
    type: 'FULL_NAME',
    path: 'fullName.lastName',
    subFieldName: 'lastName',
    leftValues: ['Lovelace', '', null],
    values: ['', 'Love', 'Lovelace'],
  },
  ...['primaryPhoneCountryCode', 'primaryPhoneCallingCode'].map(
    (subFieldName) => ({
      type: 'PHONES',
      path: `phones.${subFieldName}`,
      subFieldName,
      leftValues: ['FR', '+33', '', null],
      values: ['', 'FR', '+33', '3'],
    }),
  ),
  {
    type: 'PHONES',
    path: 'phones.additionalPhones',
    subFieldName: 'additionalPhones',
    leftValues: [[{ number: '612345678', callingCode: '+33' }], [], null],
    values: ['', '612345678', '[]'],
  },
  {
    type: 'LINKS',
    path: 'links.primaryLinkLabel',
    subFieldName: 'primaryLinkLabel',
    leftValues: ['Acme', '', null],
    values: ['', 'Ac', 'Acme'],
  },
  {
    type: 'LINKS',
    path: 'links.secondaryLinks',
    subFieldName: 'secondaryLinks',
    leftValues: [[{ url: 'https://b.co', label: 'B' }], [], null],
    values: ['', 'https://b.co', '[]'],
  },
  ...[
    'addressStreet1',
    'addressStreet2',
    'addressState',
    'addressPostcode',
    'addressCountry',
  ].map((subFieldName) => ({
    type: 'ADDRESS',
    path: `address.${subFieldName}`,
    subFieldName,
    leftValues: ['75001', 'Rue 75001', '', null],
    values: ['', '750', '75001'],
  })),
  ...['addressLat', 'addressLng'].map((subFieldName) => ({
    type: 'ADDRESS',
    path: `address.${subFieldName}`,
    subFieldName,
    leftValues: [48.8, 0, null],
    values: ['', '48.8', '48', '0'],
  })),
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
  stepOutputKey = `{{trigger.${path}}}`,
}: {
  id?: string;
  type: string;
  path: string;
  subFieldName?: string;
  operand: ViewFilterOperand;
  value: string;
  stepFilterGroupId?: string;
  stepOutputKey?: string;
}): StepFilter => ({
  id,
  type,
  stepOutputKey,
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
    if (!isObject(value)) {
      return { ...record, company: null, companyId: null };
    }

    // Each record points to its own company, so the related records can differ within a batch
    const company = {
      ...(isObject(record.company) ? record.company : {}),
      ...value,
      id:
        'id' in value && value.id !== 'company-0'
          ? value.id
          : `company-${recordIndex}`,
    };

    return { ...record, company, companyId: company.id ?? null };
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
      ? {
          ...(isObject(record[fieldName]) ? record[fieldName] : {}),
          [subFieldName]: value,
        }
      : value,
  };
};

type RecordSnapshot = Record<string, unknown>;

type RecordEvent = ObjectRecordBaseEvent<RecordSnapshot> & {
  properties: { after: RecordSnapshot };
};

const buildRecordEvent = ({
  properties,
  recordId,
  userId = 'user-1',
}: {
  properties: RecordEvent['properties'];
  recordId: string;
  userId?: string | null;
}): RecordEvent => ({
  eventId: `event-${recordId}`,
  recordId,
  ...(isDefined(userId) && { userId }),
  workspaceMemberId: 'member-1',
  properties,
});

// Reads own keys only and stops at nothing, as a workflow variable does
const readPath = ({
  container,
  path,
}: {
  container: unknown;
  path: string;
}): unknown =>
  path.split('.').reduce<unknown>((value, key) => {
    if (!isDefined(value)) {
      return value;
    }

    return Object.prototype.hasOwnProperty.call(Object(value), key)
      ? Reflect.get(Object(value), key)
      : undefined;
  }, container);

type Outcome = 'MATCH' | 'NO_MATCH' | 'FAILURE';

type ConditionOutcome = Outcome | 'NOT_CONVERTED';

type FilterCase = {
  type: string;
  subFieldName?: string;
  operand: ViewFilterOperand;
  value: string;
  leftValue: unknown;
  variableValue?: unknown;
  storedValue?: unknown;
  isOnPlainText?: boolean;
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

const isVariableValue = ({ value }: Pick<FilterCase, 'value'>) =>
  value.includes('{{');

const isLoneVariableValue = ({ value }: Pick<FilterCase, 'value'>) =>
  /^\{\{[^{}]+\}\}$/.test(value);

// Compared to a variable holding nothing, a filter asks whether its own value is empty
const getAskedOperand = (
  filterCase: Pick<FilterCase, 'operand' | 'value' | 'variableValue'>,
) => {
  if (!isLoneVariableValue(filterCase) || !isNull(filterCase.variableValue)) {
    return filterCase.operand;
  }

  return (
    STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND[filterCase.operand] ??
    filterCase.operand
  );
};

const isEmptyListOrObject = (value: unknown) =>
  isObject(value) && Object.keys(value).length === 0;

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
    name: 'a number inside a composite field is not empty',
    isExplaining: (filterCase) =>
      isDefined(filterCase.subFieldName) &&
      EMPTINESS_OPERANDS.includes(getAskedOperand(filterCase)) &&
      isNumber(filterCase.leftValue),
  },
  {
    name: 'nothing is not ordered as zero',
    isExplaining: ({ type, operand, leftValue }) =>
      UNTYPED_TYPES.includes(type) &&
      ORDERING_OPERANDS.includes(operand) &&
      isNull(leftValue),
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
      isLoneVariableValue(filterCase) && isUndefined(filterCase.variableValue),
  },
  {
    name: 'a text with variables leaves out the ones holding nothing',
    isExplaining: (filterCase) =>
      isVariableValue(filterCase) &&
      !isLoneVariableValue(filterCase) &&
      !isDefined(filterCase.variableValue),
  },
];

// What a filter matched and no condition is written for, each for a reason of its own
const DELIBERATE_REFUSALS: DeliberateDifference[] = [
  {
    name: 'a plain text is not read as the date or the rating a filter of that type looked for in it',
    isExplaining: ({ type, isOnPlainText }) =>
      isOnPlainText === true && ['DATE', 'DATE_TIME', 'RATING'].includes(type),
  },
  {
    name: 'a value that is not a text converts only where the filter read it as its text',
    isExplaining: ({ storedValue }) => !isUndefined(storedValue),
  },
  {
    name: 'a list holding an empty value is not searched in what is not a field',
    isExplaining: (filterCase) =>
      CONTAINMENT_OPERANDS.includes(getAskedOperand(filterCase)) &&
      /^\[.*\bnull\b.*\]$/.test(filterCase.value),
  },
  {
    name: 'a currency code is not looked for among values that are not texts',
    isExplaining: ({ type, subFieldName, value }) =>
      type === 'CURRENCY' &&
      subFieldName === 'currencyCode' &&
      /^\[.*[^"\]]\]$/.test(value),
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
const isSameOutcome = ({
  stepFilterOutcome,
  conditionOutcome,
}: Pick<Comparison, 'stepFilterOutcome' | 'conditionOutcome'>) =>
  (stepFilterOutcome === 'MATCH') === (conditionOutcome === 'MATCH');

const listUnexplainedDifferences = (comparisons: Comparison[]): string[] =>
  comparisons.flatMap((comparison) => {
    if (isSameOutcome(comparison)) {
      return [];
    }

    const { filterCase, description, stepFilterOutcome, conditionOutcome } =
      comparison;
    const deliberateDifference = (
      conditionOutcome === 'NOT_CONVERTED'
        ? DELIBERATE_REFUSALS
        : DELIBERATE_DIFFERENCES
    ).find(({ isExplaining }) => isExplaining(filterCase));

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

const toConditionOutcome = ({
  hasFailed,
  isMatching,
}: {
  hasFailed: boolean;
  isMatching: boolean;
}): ConditionOutcome => {
  if (isMatching) {
    return 'MATCH';
  }

  return hasFailed ? 'FAILURE' : 'NO_MATCH';
};

const findRelatedRecordsAmong =
  (events: RecordEvent[]) =>
  async ({ recordIds }: { recordIds: string[] }) => ({
    relatedRecords: events
      .flatMap(({ properties: { before, after } }) => [
        before?.company,
        after.company,
      ])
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
  mode,
}: {
  stepFilters: StepFilter[];
  stepFilterGroups?: StepFilterGroup[];
  events: RecordEvent[];
  action?: RecordEventAction;
  mode?: StepFilterConversionMode;
}): Promise<
  { stepFilterOutcome: Outcome; conditionOutcome: ConditionOutcome }[]
> => {
  const conversion = convertStepFiltersToExpressionNode({
    stepFilters,
    stepFilterGroups,
    fields: FIELDS,
    event: { kind: 'RECORD_EVENT', action },
    mode,
  });
  const toComparedOutcomes = (
    toEventConditionOutcome: (event: RecordEvent) => ConditionOutcome,
  ) =>
    events.map((event) => ({
      stepFilterOutcome: evaluateWithStepFilters({
        stepFilters,
        stepFilterGroups,
        payload: event,
      }),
      conditionOutcome: toEventConditionOutcome(event),
    }));

  if (!conversion.isConverted) {
    return toComparedOutcomes(() => 'NOT_CONVERTED');
  }

  if (!isDefined(conversion.node)) {
    return toComparedOutcomes(() => 'MATCH');
  }

  const matchingEvents = await filterEventsMatchingDatabaseEventTrigger({
    events,
    eventName: `person.${action}`,
    conditionTree: conversion.node,
    fields: FIELDS,
    findRelatedRecords: findRelatedRecordsAmong(events),
  });

  return toComparedOutcomes((event) =>
    toConditionOutcome({
      hasFailed: isDefined(matchingEvents.conditionErrorMessage),
      isMatching: matchingEvents.events.includes(event),
    }),
  );
};

const evaluateOnAppEvent = ({
  stepFilters,
  stepFilterGroups = [ROOT_GROUP],
  occurrence,
  mode,
}: {
  stepFilters: StepFilter[];
  stepFilterGroups?: StepFilterGroup[];
  occurrence: EventOccurrence;
  mode?: StepFilterConversionMode;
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
    mode,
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
    shouldAllowInternalFunctions: true,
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
    conditionOutcome: toConditionOutcome({
      hasFailed: !compilation.isValid || evaluation.status === 'errored',
      isMatching: compilation.isValid && evaluation.status === 'passed',
    }),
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
      event: buildRecordEvent({
        properties: {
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
        recordId: `record-${leftIndex}-${variableIndex}`,
      }),
    })),
  );

const compareSubjectOnUpdates = async ({
  subject,
  values,
  storedValues = [],
  variableValues = [null],
  mode,
}: {
  subject: Subject;
  values: string[];
  storedValues?: unknown[];
  variableValues?: unknown[];
  mode?: StepFilterConversionMode;
}): Promise<Comparison[]> => {
  const eventCases = buildUpdatedEvents({ subject, variableValues });
  const comparisons: Comparison[] = [];
  const filterValues = [
    ...values.map((value) => ({ value, storedValue: undefined })),
    ...storedValues.map((storedValue) => ({
      value:
        isNumber(storedValue) || isBoolean(storedValue) ? `${storedValue}` : '',
      storedValue,
    })),
  ];

  for (const operand of subject.operands ?? ALL_OPERANDS) {
    for (const { value, storedValue } of filterValues) {
      const stepFilter = buildStepFilter({
        type: subject.type,
        path: `properties.after.${subject.path}`,
        subFieldName: subject.subFieldName,
        operand,
        value,
      });
      const outcomes = await evaluateOnRecordEvents({
        stepFilters: [
          isUndefined(storedValue)
            ? stepFilter
            : toStoredFilter({ ...stepFilter, value: storedValue }),
        ],
        events: eventCases.map(({ event }) => event),
        mode,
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
            ...(!isUndefined(storedValue) && { storedValue }),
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
    !['MULTI_SELECT', 'ARRAY', 'array', 'RAW_JSON'].includes(type) &&
    !['additionalEmails', 'additionalPhones', 'secondaryLinks'].includes(
      subFieldName ?? '',
    ),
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
  '[5, "a"]',
  '[null, "a"]',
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

const PLAIN_TEXT_FILTER_VALUES = [
  '',
  'abc',
  'b',
  '5',
  '0',
  '-1',
  'true',
  '["abc","z"]',
  '2026-09-20',
  '{{trigger.properties.other}}',
];

// What a filter saved before its schema was checked can hold, as the database returns it
const toStoredFilter = (
  storedFilter: Omit<StepFilter, 'value'> & { value: unknown },
): StepFilter => JSON.parse(JSON.stringify(storedFilter));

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
          event: buildRecordEvent({
            properties: {
              ...(action !== 'created' && {
                before: { ...BASE_RECORD, ...before },
              }),
              after: { ...BASE_RECORD, ...after },
            },
            recordId: `record-${beforeIndex}-${afterIndex}`,
          }),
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
                    leftValue: readPath({
                      container: snapshot,
                      path: fieldName === 'company' ? 'companyId' : fieldName,
                    }),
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
    const events = envelopes.map(({ updatedFields, userId }, eventIndex) =>
      buildRecordEvent({
        properties: {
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
        recordId: `record-${eventIndex}`,
        userId,
      }),
    );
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
                leftValue: readPath({ container: event, path }),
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
                      ...(!isUndefined(leftValue) && { plan: leftValue }),
                      ...(!isUndefined(variableValue) && {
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
    const buildGroup = ({
      id,
      logicalOperator,
      parentStepFilterGroupId,
    }: {
      id: string;
      logicalOperator: StepLogicalOperator;
      parentStepFilterGroupId?: string;
    }) => ({
      id,
      logicalOperator,
      ...(isDefined(parentStepFilterGroupId) && { parentStepFilterGroupId }),
    });
    const buildNameFilter = ({
      name,
      stepFilterGroupId,
    }: {
      name: string;
      stepFilterGroupId: string;
    }) =>
      buildStepFilter({
        id: `name-${name}-${stepFilterGroupId}`,
        type: 'TEXT',
        path: 'properties.after.name',
        operand: ViewFilterOperand.IS,
        value: name,
        stepFilterGroupId,
      });
    const buildEmployeesFilter = ({
      minimum,
      stepFilterGroupId,
    }: {
      minimum: string;
      stepFilterGroupId: string;
    }) =>
      buildStepFilter({
        id: `employees-${minimum}-${stepFilterGroupId}`,
        type: 'NUMBER',
        path: 'properties.after.employees',
        operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
        value: minimum,
        stepFilterGroupId,
      });
    const buildStageFilter = ({
      stage,
      stepFilterGroupId,
    }: {
      stage: string;
      stepFilterGroupId: string;
    }) =>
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
      {
        stepFilters: [],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.AND }),
        ],
      },
      {
        stepFilters: [],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.OR }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'gone' }),
          buildEmployeesFilter({ minimum: '100', stepFilterGroupId: 'gone' }),
        ],
        stepFilterGroups: [],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'root' }),
          buildEmployeesFilter({ minimum: '100', stepFilterGroupId: 'root' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.AND }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'root' }),
          buildEmployeesFilter({ minimum: '100', stepFilterGroupId: 'root' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.OR }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'first' }),
          buildEmployeesFilter({ minimum: '100', stepFilterGroupId: 'second' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'first', logicalOperator: StepLogicalOperator.OR }),
          buildGroup({ id: 'second', logicalOperator: StepLogicalOperator.OR }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'root' }),
          buildEmployeesFilter({ minimum: '100', stepFilterGroupId: 'either' }),
          buildStageFilter({ stage: 'WON', stepFilterGroupId: 'either' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.AND }),
          buildGroup({
            id: 'either',
            logicalOperator: StepLogicalOperator.OR,
            parentStepFilterGroupId: 'root',
          }),
        ],
      },
      {
        stepFilters: [
          buildStageFilter({ stage: 'WON', stepFilterGroupId: 'root' }),
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'both' }),
          buildEmployeesFilter({ minimum: '100', stepFilterGroupId: 'both' }),
          buildNameFilter({ name: 'Zed', stepFilterGroupId: 'deep' }),
          buildStageFilter({ stage: 'NEW', stepFilterGroupId: 'deep' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.OR }),
          buildGroup({
            id: 'both',
            logicalOperator: StepLogicalOperator.AND,
            parentStepFilterGroupId: 'root',
          }),
          buildGroup({
            id: 'deep',
            logicalOperator: StepLogicalOperator.OR,
            parentStepFilterGroupId: 'both',
          }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'root' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.AND }),
          buildGroup({
            id: 'empty',
            logicalOperator: StepLogicalOperator.OR,
            parentStepFilterGroupId: 'root',
          }),
          buildGroup({
            id: 'emptyToo',
            logicalOperator: StepLogicalOperator.AND,
            parentStepFilterGroupId: 'empty',
          }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'root' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.OR }),
          buildGroup({
            id: 'empty',
            logicalOperator: StepLogicalOperator.AND,
            parentStepFilterGroupId: 'root',
          }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'root' }),
          buildEmployeesFilter({ minimum: '100', stepFilterGroupId: 'orphan' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.AND }),
          buildGroup({
            id: 'orphan',
            logicalOperator: StepLogicalOperator.AND,
            parentStepFilterGroupId: 'gone',
          }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'loop' }),
        ],
        stepFilterGroups: [
          buildGroup({
            id: 'loop',
            logicalOperator: StepLogicalOperator.AND,
            parentStepFilterGroupId: 'loop',
          }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'root' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.AND }),
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.AND }),
        ],
      },
      {
        stepFilters: [
          buildNameFilter({ name: 'Acme', stepFilterGroupId: 'gone' }),
        ],
        stepFilterGroups: [
          buildGroup({ id: 'root', logicalOperator: StepLogicalOperator.AND }),
        ],
      },
    ];
    const records = ['Acme', 'Zed'].flatMap((name) =>
      [120, 5].flatMap((employees) =>
        ['WON', 'NEW'].map((stage) => ({ name, employees, stage })),
      ),
    );
    const events = records.map((record, recordIndex) =>
      buildRecordEvent({
        properties: {
          before: BASE_RECORD,
          after: { ...BASE_RECORD, ...record },
        },
        recordId: `record-${recordIndex}`,
      }),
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

  it('should match the same app events as a filter on a plain text, when converting as the workflow filters read', () => {
    const filterTypes = [
      ...new Map(
        SUBJECTS.map(({ type, subFieldName }) => [
          `${type} ${subFieldName}`,
          { type, subFieldName },
        ]),
      ).values(),
      ...UNTYPED_TYPES.map((type) => ({ type, subFieldName: undefined })),
    ];
    const comparisons: Comparison[] = [];

    for (const { type, subFieldName } of filterTypes) {
      for (const operand of ALL_OPERANDS) {
        for (const value of PLAIN_TEXT_FILTER_VALUES) {
          for (const leftValue of ['', 'abc', '5', 'true']) {
            for (const variableValue of value.includes('{{')
              ? ['abc', '', 5, null]
              : [undefined]) {
              const filterCase: FilterCase = {
                type,
                subFieldName,
                operand,
                value,
                leftValue,
                variableValue,
                isOnPlainText: true,
              };

              comparisons.push({
                ...evaluateOnAppEvent({
                  stepFilters: [
                    buildStepFilter({
                      type,
                      subFieldName,
                      path: '',
                      stepOutputKey: leftValue,
                      operand,
                      value,
                    }),
                  ],
                  occurrence: {
                    id: 'occurrence-1',
                    type: 'subscription.changed',
                    occurredAt: NOW,
                    properties: { other: variableValue },
                  },
                  mode: 'AS_WORKFLOW_FILTERS_READ',
                }),
                filterCase,
                description: describeCase({ ...filterCase, path: 'no field' }),
              });
            }
          }
        }
      }
    }

    expectNoUnexplainedDifference(comparisons);
  });

  it('should match the same records on a field the object lacks or cannot read, when converting as the workflow filters read', async () => {
    const subjects: Subject[] = [
      ...SUBJECTS.filter(({ path }) => !path.startsWith('company')).map(
        (subject) => ({
          ...subject,
          path: isDefined(subject.subFieldName)
            ? `gone.${subject.subFieldName}`
            : 'gone',
          leftValues: [...subject.leftValues, undefined],
        }),
      ),
      {
        type: 'TEXT',
        path: 'company.gone',
        leftValues: [{ id: 'company-0', gone: 'Acme' }, null],
        values: ['', 'Acme'],
      },
      {
        type: 'TEXT',
        path: 'payload.plan',
        leftValues: ['Pro', '', null, undefined],
        values: ['', 'Pro', 'pro'],
      },
    ];

    for (const subject of subjects) {
      expectNoUnexplainedDifference(
        await compareSubjectOnUpdates({
          subject,
          values: subject.values,
          mode: 'AS_WORKFLOW_FILTERS_READ',
        }),
      );
    }
  });

  it('should match the same records when the value is not a text, when converting as the workflow filters read', async () => {
    for (const subject of SUBJECTS.filter(
      ({ path }) => !path.startsWith('company'),
    )) {
      expectNoUnexplainedDifference(
        await compareSubjectOnUpdates({
          subject,
          values: [],
          storedValues: [5, 0, 120, true, false, null, ['VIP'], { a: 1 }],
          mode: 'AS_WORKFLOW_FILTERS_READ',
        }),
      );
    }
  });

  it('should refuse, unless it converts as the workflow filters read, what an activation has the user fix', () => {
    const toFailureReasons = (
      stepFilter: StepFilterWithPotentiallyDeprecatedOperand,
    ) => {
      const conversion = convertStepFiltersToExpressionNode({
        stepFilters: [stepFilter],
        stepFilterGroups: [ROOT_GROUP],
        fields: FIELDS,
        event: { kind: 'RECORD_EVENT', action: 'updated' },
      });

      return conversion.isConverted
        ? []
        : conversion.failures.map(({ reason }) => reason);
    };
    const nameFilter = buildStepFilter({
      type: 'TEXT',
      path: 'properties.after.name',
      operand: ViewFilterOperand.IS,
      value: '',
    });

    expect(toFailureReasons({ ...nameFilter, stepOutputKey: '' })).toEqual([
      'UNSUPPORTED_LEFT_VALUE',
    ]);
    expect(
      toFailureReasons({
        ...nameFilter,
        stepOutputKey: '{{trigger.properties.after.gone}}',
      }),
    ).toEqual(['UNKNOWN_FIELD']);
    expect(
      toFailureReasons({
        ...nameFilter,
        stepOutputKey: '{{trigger.properties.after.payload.plan}}',
      }),
    ).toEqual(['UNSUPPORTED_FIELD_PATH']);
    expect(
      toFailureReasons(toStoredFilter({ ...nameFilter, value: 5 })),
    ).toEqual(['UNSUPPORTED_VALUE']);
  });

  it('should match the same app events on keys a path cannot write', () => {
    const keyReads: {
      path: string;
      toProperties: (value: unknown) => Record<string, unknown>;
    }[] = [
      {
        path: 'properties.[plan name]',
        toProperties: (value) => ({ 'plan name': value }),
      },
      { path: 'properties.length', toProperties: (length) => ({ length }) },
      { path: 'properties.in', toProperties: (value) => ({ in: value }) },
      {
        path: 'properties.items.0.not',
        toProperties: (not) => ({ items: [{ not }] }),
      },
      {
        path: 'properties.plan.length',
        toProperties: (plan) => ({ plan }),
      },
    ];
    const comparisons: Comparison[] = [];

    for (const { path, toProperties } of keyReads) {
      for (const type of ['string', 'number', 'array']) {
        for (const operand of ALL_OPERANDS) {
          for (const value of ['', 'abc', '5', '2', '["a","z"]']) {
            for (const leftValue of [...APP_EVENT_PROPERTY_VALUES, undefined]) {
              const filterCase: FilterCase = {
                type,
                operand,
                value,
                leftValue: readPath({
                  container: { properties: toProperties(leftValue) },
                  path: path.replace('[plan name]', 'plan name'),
                }),
              };

              comparisons.push({
                ...evaluateOnAppEvent({
                  stepFilters: [
                    buildStepFilter({ type, path, operand, value }),
                  ],
                  occurrence: {
                    id: 'occurrence-1',
                    type: 'subscription.changed',
                    occurredAt: NOW,
                    properties: toProperties(leftValue),
                  },
                }),
                filterCase,
                description: describeCase({ ...filterCase, path }),
              });
            }
          }
        }
      }
    }

    expect(
      comparisons.filter(
        ({ filterCase, conditionOutcome }) =>
          filterCase.operand === ViewFilterOperand.IS &&
          conditionOutcome === 'NOT_CONVERTED',
      ),
    ).toEqual([]);
    expectNoUnexplainedDifference(comparisons);
  });

  it('should need every difference it allows', () => {
    expect(
      [...DELIBERATE_DIFFERENCES, ...DELIBERATE_REFUSALS]
        .map(({ name }) => name)
        .filter((name) => !explainedDifferenceCounts.has(name)),
    ).toEqual([]);
    expect(comparisonCount).toBeGreaterThan(100000);
  });
});
