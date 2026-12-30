import { type JSONSchema7 } from 'json-schema';
import { TAG_COLORS } from 'twenty-shared/constants';

import { FILES_VALUE_JSON_SCHEMA } from 'src/engine/core-modules/record-crud/json-schemas/files-value.json-schema';

const STRING: JSONSchema7 = { type: 'string' };
const NUMBER: JSONSchema7 = { type: 'number' };
const TAG_COLOR: JSONSchema7 = { type: 'string', enum: [...TAG_COLORS] };

const GLYPH_AND_COLOR_VALUE_PROPERTIES = {
  iconName: {
    description:
      'Tabler icon name in PascalCase with the "Icon" prefix, for example "IconBug"',
    type: 'string',
  },
  iconColor: TAG_COLOR,
  emoji: {
    description: 'One emoji character, for example "🚀", not a shortcode',
    type: 'string',
  },
  backgroundColor: TAG_COLOR,
} as const;

const buildGlyphOrImageValueJsonSchema = ({
  description,
  filesDescription,
}: {
  description: string;
  filesDescription: string;
}) =>
  ({
    type: 'object',
    description,
    properties: {
      ...GLYPH_AND_COLOR_VALUE_PROPERTIES,
      files: {
        ...FILES_VALUE_JSON_SCHEMA,
        description: filesDescription,
        maxItems: 1,
      },
    },
  }) satisfies JSONSchema7;

export const SHARED_VALUE_JSON_SCHEMAS = {
  UuidValue: { type: 'string', format: 'uuid' },
  LinksValue: {
    type: 'object',
    properties: {
      primaryLinkLabel: STRING,
      primaryLinkUrl: { type: 'string', format: 'uri' },
      secondaryLinks: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            url: { type: 'string', format: 'uri' },
            label: STRING,
          },
          required: ['url', 'label'],
        },
      },
    },
  },
  CurrencyValue: {
    type: 'object',
    properties: {
      amountMicros: {
        description:
          'Currency amount in micros (1 unit = 1,000,000 micros). Multiply the user-provided amount by 1,000,000 before writing.',
        type: 'number',
      },
      currencyCode: STRING,
    },
  },
  FullNameValue: {
    type: 'object',
    properties: { firstName: STRING, lastName: STRING },
  },
  AvatarValue: buildGlyphOrImageValueJsonSchema({
    description:
      'Holds one of an icon, an emoji or an image: set only one of iconName, emoji or files, which clears the other two. Colors are kept.',
    filesDescription:
      'One image, as [{ fileId, label }] with the fileId of an uploaded file (complete_file_upload). An empty array removes the image.',
  }),
  IconValue: buildGlyphOrImageValueJsonSchema({
    description:
      'Holds one of an icon, an emoji or an image: set only one of iconName, emoji or files. The value is written whole, so pass the colors to keep with it: a property left out is cleared.',
    filesDescription:
      'One image, as [{ fileId, label }] with the fileId of an uploaded file (complete_file_upload).',
  }),
  AddressValue: {
    type: 'object',
    properties: {
      addressStreet1: STRING,
      addressStreet2: STRING,
      addressCity: STRING,
      addressPostcode: STRING,
      addressState: STRING,
      addressCountry: STRING,
      addressLat: NUMBER,
      addressLng: NUMBER,
    },
  },
  EmailsValue: {
    type: 'object',
    properties: {
      primaryEmail: { type: 'string', format: 'email' },
      additionalEmails: {
        type: 'array',
        items: { type: 'string', format: 'email' },
      },
      categories: {
        type: 'object',
        additionalProperties: STRING,
      },
    },
  },
  PhonesValue: {
    type: 'object',
    properties: {
      primaryPhoneNumber: STRING,
      primaryPhoneCountryCode: STRING,
      primaryPhoneCallingCode: STRING,
      primaryPhoneCategory: STRING,
      additionalPhones: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            number: STRING,
            countryCode: STRING,
            callingCode: STRING,
            category: STRING,
          },
          required: ['number'],
        },
      },
    },
  },
  RichTextValue: {
    type: 'object',
    properties: { markdown: STRING },
  },
} satisfies Record<string, JSONSchema7>;
