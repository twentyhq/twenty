import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { generateRecordPropertiesJsonSchema } from 'src/engine/core-modules/record-crud/json-schemas/record-properties.json-schema';
import { getToolSchemaFieldMock } from 'src/engine/core-modules/record-crud/__mocks__/get-tool-schema-field-mock';

const FIELDS = [
  getToolSchemaFieldMock({
    name: 'id',
    type: FieldMetadataType.UUID,
    isNullable: false,
  }),
  getToolSchemaFieldMock({
    name: 'name',
    type: FieldMetadataType.TEXT,
    isNullable: false,
    description: 'Deal name',
  }),
  getToolSchemaFieldMock({ name: 'amount', type: FieldMetadataType.CURRENCY }),
  getToolSchemaFieldMock({
    name: 'company',
    type: FieldMetadataType.RELATION,
    isNullable: false,
    settings: { relationType: RelationType.MANY_TO_ONE },
  }),
  getToolSchemaFieldMock({
    name: 'tasks',
    type: FieldMetadataType.RELATION,
    settings: { relationType: RelationType.ONE_TO_MANY },
  }),
];

describe('generateRecordPropertiesJsonSchema', () => {
  it('should describe writable fields and require the non-nullable ones without a default value', () => {
    expect(
      generateRecordPropertiesJsonSchema({
        objectMetadata: { fields: FIELDS },
        definitions: {},
      }),
    ).toEqual({
      properties: {
        name: { description: 'Deal name', type: 'string' },
        amount: { $ref: '#/$defs/CurrencyValue' },
        companyId: { $ref: '#/$defs/UuidValue' },
      },
      required: ['name', 'companyId'],
    });
  });

  it('should not require any field in a partial update', () => {
    expect(
      generateRecordPropertiesJsonSchema({
        objectMetadata: { fields: FIELDS },
        definitions: {},
        isPartial: true,
      }).required,
    ).toEqual([]);
  });

  it('should skip fields the role cannot update', () => {
    expect(
      generateRecordPropertiesJsonSchema({
        objectMetadata: { fields: FIELDS },
        definitions: {},
        nonUpdatableFieldMetadataIds: new Set(['field-id-name']),
      }).properties,
    ).not.toHaveProperty('name');
  });

  it('should let an avatar take one image file', () => {
    const definitions = {};

    generateRecordPropertiesJsonSchema({
      objectMetadata: {
        fields: [
          getToolSchemaFieldMock({
            name: 'logo',
            type: FieldMetadataType.AVATAR,
          }),
        ],
      },
      definitions,
    });

    expect(definitions).toMatchObject({
      AvatarValue: {
        properties: {
          files: {
            type: 'array',
            maxItems: 1,
            items: { required: ['fileId', 'label'] },
          },
        },
      },
    });
  });

  it('should skip formula fields, which are computed', () => {
    expect(
      generateRecordPropertiesJsonSchema({
        objectMetadata: {
          fields: [
            ...FIELDS,
            getToolSchemaFieldMock({
              name: 'taskCount',
              type: FieldMetadataType.NUMBER,
              formula: { expression: 'count(tasks)' },
            }),
          ],
        },
        definitions: {},
      }).properties,
    ).not.toHaveProperty('taskCount');
  });

  it('should not require non-nullable fields that have a default value', () => {
    expect(
      generateRecordPropertiesJsonSchema({
        objectMetadata: {
          fields: [
            getToolSchemaFieldMock({
              name: 'name',
              type: FieldMetadataType.TEXT,
              isNullable: false,
              defaultValue: null,
            }),
            getToolSchemaFieldMock({
              name: 'stage',
              type: FieldMetadataType.SELECT,
              isNullable: false,
              defaultValue: "'NEW'",
            }),
            getToolSchemaFieldMock({
              name: 'position',
              type: FieldMetadataType.POSITION,
              isNullable: false,
              defaultValue: 0,
            }),
            getToolSchemaFieldMock({
              name: 'isAutomaticallyAssigned',
              type: FieldMetadataType.BOOLEAN,
              isNullable: false,
              defaultValue: false,
            }),
          ],
        },
        definitions: {},
      }).required,
    ).toEqual(['name']);
  });
});
