import { type JSONSchema7 } from 'json-schema';

const NULL_CHECK_REFERENCE: JSONSchema7 = { $ref: '#/$defs/NullCheck' };

const STRING_OPERATOR: JSONSchema7 = { type: 'string' };
const NUMBER_OPERATOR: JSONSchema7 = { type: 'number' };
const DATE_TIME_OPERATOR: JSONSchema7 = { type: 'string', format: 'date-time' };
const UUID_OPERATOR: JSONSchema7 = { type: 'string', format: 'uuid' };

const describedStringOperator = (description: string): JSONSchema7 => ({
  description,
  type: 'string',
});

const inOperator = (items: JSONSchema7): JSONSchema7 => ({
  type: 'array',
  items,
});

const textFilter = ({
  hasAffixOperators = false,
  hasInOperator = false,
}: {
  hasAffixOperators?: boolean;
  hasInOperator?: boolean;
} = {}): JSONSchema7 => ({
  type: 'object',
  properties: {
    eq: STRING_OPERATOR,
    neq: STRING_OPERATOR,
    ...(hasInOperator && { in: inOperator(STRING_OPERATOR) }),
    like: describedStringOperator('LIKE (% wildcard)'),
    ilike: describedStringOperator('ILIKE (% wildcard, case-insensitive)'),
    ...(hasAffixOperators && {
      startsWith: STRING_OPERATOR,
      endsWith: STRING_OPERATOR,
    }),
    is: NULL_CHECK_REFERENCE,
  },
});

const NUMBER_FILTER: JSONSchema7 = {
  type: 'object',
  properties: {
    eq: NUMBER_OPERATOR,
    neq: NUMBER_OPERATOR,
    gt: NUMBER_OPERATOR,
    gte: NUMBER_OPERATOR,
    lt: NUMBER_OPERATOR,
    lte: NUMBER_OPERATOR,
    in: inOperator(NUMBER_OPERATOR),
    is: NULL_CHECK_REFERENCE,
  },
};

export const SHARED_FILTER_JSON_SCHEMAS = {
  NullCheck: {
    description: 'Is null or not null',
    type: 'string',
    enum: ['NULL', 'NOT_NULL'],
  },
  TextFilter: textFilter({ hasAffixOperators: true, hasInOperator: true }),
  NumberFilter: NUMBER_FILTER,
  DateFilter: {
    type: 'object',
    properties: {
      eq: DATE_TIME_OPERATOR,
      neq: DATE_TIME_OPERATOR,
      gt: DATE_TIME_OPERATOR,
      gte: DATE_TIME_OPERATOR,
      lt: DATE_TIME_OPERATOR,
      lte: DATE_TIME_OPERATOR,
      in: inOperator(DATE_TIME_OPERATOR),
      is: NULL_CHECK_REFERENCE,
    },
  },
  BooleanFilter: {
    type: 'object',
    properties: {
      eq: { type: 'boolean' },
      is: NULL_CHECK_REFERENCE,
    },
  },
  UuidFilter: {
    type: 'object',
    properties: {
      eq: UUID_OPERATOR,
      neq: UUID_OPERATOR,
      in: inOperator(UUID_OPERATOR),
      is: NULL_CHECK_REFERENCE,
    },
  },
  DefaultFilter: textFilter(),
  RawJsonFilter: {
    type: 'object',
    properties: {
      like: describedStringOperator('LIKE on the JSON text (% wildcard)'),
      ilike: describedStringOperator(
        'ILIKE on the JSON text (% wildcard, case-insensitive)',
      ),
      is: NULL_CHECK_REFERENCE,
    },
  },
  ArrayFilter: {
    type: 'object',
    properties: {
      containsIlike: describedStringOperator(
        'Contains case-insensitive substring',
      ),
      is: NULL_CHECK_REFERENCE,
      isEmptyArray: { type: 'boolean' },
    },
  },
  CurrencyFilter: {
    type: 'object',
    properties: {
      amountMicros: {
        description:
          'Currency amount in micros (1 unit = 1,000,000 micros). Multiply the user-provided amount by 1,000,000 to build this filter.',
        ...NUMBER_FILTER,
      },
      currencyCode: {
        type: 'object',
        properties: {
          eq: STRING_OPERATOR,
          neq: STRING_OPERATOR,
          in: inOperator(STRING_OPERATOR),
          is: NULL_CHECK_REFERENCE,
        },
      },
    },
  },
} satisfies Record<string, JSONSchema7>;
