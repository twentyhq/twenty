import { isNonEmptyString } from '@sniptt/guards';
import { type JSONSchema7 } from 'json-schema';

import { FILTER_RANGE_HINT } from 'src/engine/core-modules/record-crud/constants/filter-range-hint.constant';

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
  format,
  hasAffixOperators = false,
  hasInOperator = false,
}: {
  format?: string;
  hasAffixOperators?: boolean;
  hasInOperator?: boolean;
} = {}): JSONSchema7 => {
  const equalityOperator: JSONSchema7 = {
    type: 'string',
    ...(isNonEmptyString(format) && { format }),
  };

  return {
    type: 'object',
    properties: {
      eq: equalityOperator,
      neq: equalityOperator,
      ...(hasInOperator && { in: inOperator(STRING_OPERATOR) }),
      like: describedStringOperator('LIKE (% wildcard)'),
      ilike: describedStringOperator('ILIKE (% wildcard, case-insensitive)'),
      ...(hasAffixOperators && {
        startsWith: STRING_OPERATOR,
        endsWith: STRING_OPERATOR,
      }),
      is: NULL_CHECK_REFERENCE,
    },
  };
};

const RANGE_FILTER_DESCRIPTION = `Exactly ONE operator. ${FILTER_RANGE_HINT}`;

const NUMBER_FILTER: JSONSchema7 = {
  description: RANGE_FILTER_DESCRIPTION,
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
    description: RANGE_FILTER_DESCRIPTION,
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
  LinksFilter: {
    type: 'object',
    properties: { primaryLinkUrl: textFilter({ format: 'uri' }) },
  },
  AddressFilter: {
    type: 'object',
    properties: {
      addressStreet1: textFilter(),
      addressCity: textFilter(),
      addressCountry: textFilter(),
    },
  },
  FullNameFilter: {
    type: 'object',
    properties: {
      firstName: textFilter({ hasAffixOperators: true }),
      lastName: textFilter({ hasAffixOperators: true }),
    },
  },
  IconFilter: {
    type: 'object',
    properties: {
      name: { type: 'object', properties: { is: NULL_CHECK_REFERENCE } },
    },
  },
  AvatarFilter: {
    type: 'object',
    properties: {
      iconName: { type: 'object', properties: { is: NULL_CHECK_REFERENCE } },
      emoji: { type: 'object', properties: { is: NULL_CHECK_REFERENCE } },
      files: { type: 'object', properties: { is: NULL_CHECK_REFERENCE } },
    },
  },
  EmailsFilter: {
    type: 'object',
    properties: { primaryEmail: textFilter({ format: 'email' }) },
  },
  PhonesFilter: {
    type: 'object',
    properties: { primaryPhoneNumber: textFilter() },
  },
  RichTextFilter: {
    type: 'object',
    properties: { markdown: textFilter({ hasAffixOperators: true }) },
  },
  CurrencyFilter: {
    type: 'object',
    properties: {
      amountMicros: {
        ...NUMBER_FILTER,
        description: `Currency amount in micros (1 unit = 1,000,000 micros). Multiply the user-provided amount by 1,000,000 to build this filter. ${RANGE_FILTER_DESCRIPTION}`,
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
