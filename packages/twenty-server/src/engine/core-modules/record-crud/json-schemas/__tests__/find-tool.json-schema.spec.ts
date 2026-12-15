import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { generateFindToolInputSchema } from 'src/engine/core-modules/record-crud/json-schemas/find-tool.json-schema';
import { getToolSchemaFieldMock } from 'src/engine/core-modules/record-crud/__mocks__/get-tool-schema-field-mock';

const COMPANY_FIELDS = [
  getToolSchemaFieldMock({ name: 'name', type: FieldMetadataType.TEXT }),
  getToolSchemaFieldMock({ name: 'address', type: FieldMetadataType.ADDRESS }),
  getToolSchemaFieldMock({
    name: 'accountOwner',
    type: FieldMetadataType.RELATION,
    settings: { relationType: RelationType.MANY_TO_ONE },
  }),
  getToolSchemaFieldMock({
    name: 'createdAt',
    type: FieldMetadataType.DATE_TIME,
    isSystem: true,
  }),
  getToolSchemaFieldMock({
    name: 'deletedAt',
    type: FieldMetadataType.DATE_TIME,
    isSystem: true,
  }),
  getToolSchemaFieldMock({
    name: 'people',
    type: FieldMetadataType.RELATION,
    settings: { relationType: RelationType.ONE_TO_MANY },
  }),
];

const generateSchema = (unreadableFieldMetadataIds: string[] = []) =>
  generateFindToolInputSchema({
    objectMetadata: { fields: COMPANY_FIELDS },
    unreadableFieldMetadataIds: new Set(unreadableFieldMetadataIds),
  });

const DIRECTION_REFERENCE = { $ref: '#/$defs/OrderByDirection' };

describe('generateFindToolInputSchema', () => {
  it('should sort scalar and many-to-one fields by direction and composite fields by sub-field', () => {
    expect(generateSchema()).toMatchObject({
      properties: {
        orderBy: {
          items: {
            properties: {
              name: DIRECTION_REFERENCE,
              accountOwnerId: DIRECTION_REFERENCE,
              createdAt: DIRECTION_REFERENCE,
              address: {
                properties: {
                  addressCity: DIRECTION_REFERENCE,
                  addressCountry: DIRECTION_REFERENCE,
                },
                additionalProperties: false,
              },
            },
            additionalProperties: false,
          },
        },
      },
    });
  });

  it('should not offer sorting on one-to-many, deleted-at or unreadable fields', () => {
    expect(generateSchema(['field-id-name'])).toMatchObject({
      properties: {
        orderBy: {
          items: {
            properties: expect.not.objectContaining({
              people: expect.anything(),
              deletedAt: expect.anything(),
              name: expect.anything(),
            }),
          },
        },
      },
    });
  });

  it('should take field filters and logical operators in a single filter argument', () => {
    expect(generateSchema()).toMatchObject({
      properties: { filter: { $ref: '#/$defs/RecordFilter' } },
      required: ['select'],
      $defs: {
        RecordFilter: {
          properties: {
            name: { $ref: '#/$defs/TextFilter' },
            accountOwnerId: { $ref: '#/$defs/UuidFilter' },
            or: { items: { $ref: '#/$defs/RecordFilter' } },
            not: { $ref: '#/$defs/RecordFilter' },
          },
        },
      },
    });
    expect(generateSchema().properties?.name).toBeUndefined();
  });

  it('should not offer filtering on unreadable fields', () => {
    expect(generateSchema(['field-id-name'])).toMatchObject({
      $defs: {
        RecordFilter: {
          properties: expect.not.objectContaining({
            name: expect.anything(),
          }),
        },
      },
    });
  });
});
