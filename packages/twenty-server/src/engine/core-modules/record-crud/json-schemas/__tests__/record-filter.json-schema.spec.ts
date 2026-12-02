import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { getToolSchemaFieldMock } from 'src/engine/core-modules/record-crud/__mocks__/get-tool-schema-field-mock';
import { generateRecordFilterJsonSchema } from 'src/engine/core-modules/record-crud/json-schemas/record-filter.json-schema';
import { type JsonSchemaDefinitions } from 'src/engine/core-modules/record-crud/types/json-schema-definitions.type';
import { type RelationTargetObjectMetadataById } from 'src/engine/core-modules/record-crud/types/relation-target-object-metadata-for-tool-schema.type';

const getRelationFieldMock = ({
  name,
  relationType,
  relationTargetObjectMetadataId,
  type = FieldMetadataType.RELATION,
}: {
  name: string;
  relationType: RelationType;
  relationTargetObjectMetadataId: string;
  type?: FieldMetadataType.RELATION | FieldMetadataType.MORPH_RELATION;
}) =>
  getToolSchemaFieldMock({
    name,
    type,
    relationTargetObjectMetadataId,
    settings: { relationType },
  });

const getStageFieldMock = (value: string) =>
  getToolSchemaFieldMock({
    name: 'stage',
    type: FieldMetadataType.SELECT,
    options: [{ id: value, value, label: value, color: 'blue', position: 0 }],
  });

const RELATION_TARGETS: RelationTargetObjectMetadataById = new Map([
  [
    'company-id',
    {
      nameSingular: 'company',
      isSystem: false,
      fields: [
        getToolSchemaFieldMock({ name: 'name', type: FieldMetadataType.TEXT }),
        getToolSchemaFieldMock({
          name: 'employees',
          type: FieldMetadataType.NUMBER,
        }),
        getRelationFieldMock({
          name: 'accountOwner',
          relationType: RelationType.MANY_TO_ONE,
          relationTargetObjectMetadataId: 'workspace-member-id',
        }),
      ],
      unreadableFieldMetadataIds: new Set(['field-id-employees']),
    },
  ],
  [
    'opportunity-id',
    {
      nameSingular: 'opportunity',
      isSystem: false,
      fields: [getStageFieldMock('PROPOSAL')],
    },
  ],
  [
    'workspace-member-id',
    { nameSingular: 'workspaceMember', isSystem: true, fields: [] },
  ],
  [
    'task-target-id',
    { nameSingular: 'taskTarget', isSystem: true, fields: [] },
  ],
]);

const PERSON_FIELDS = [
  getStageFieldMock('LEAD'),
  getRelationFieldMock({
    name: 'company',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: 'company-id',
  }),
  getRelationFieldMock({
    name: 'previousCompany',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: 'company-id',
  }),
  getRelationFieldMock({
    name: 'owner',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: 'workspace-member-id',
  }),
  getRelationFieldMock({
    name: 'opportunities',
    relationType: RelationType.ONE_TO_MANY,
    relationTargetObjectMetadataId: 'opportunity-id',
  }),
  getRelationFieldMock({
    name: 'taskTargets',
    relationType: RelationType.ONE_TO_MANY,
    relationTargetObjectMetadataId: 'task-target-id',
  }),
  getRelationFieldMock({
    name: 'targetCompany',
    type: FieldMetadataType.MORPH_RELATION,
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: 'company-id',
  }),
  getRelationFieldMock({
    name: 'favoriteFolder',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: 'unknown-id',
  }),
];

const generateSchema = (
  relationTargetObjectMetadataById?: RelationTargetObjectMetadataById,
  unreadableFieldMetadataIds?: ReadonlySet<string>,
) => {
  const definitions: JsonSchemaDefinitions = {};
  const { properties } = generateRecordFilterJsonSchema({
    objectMetadata: { fields: PERSON_FIELDS },
    definitions,
    relationTargetObjectMetadataById,
    unreadableFieldMetadataIds,
  });

  return { properties, definitions };
};

describe('generateRecordFilterJsonSchema', () => {
  it('should only filter relations by their join column without relation targets', () => {
    const { properties } = generateSchema();

    expect(properties.companyId).toEqual({ $ref: '#/$defs/UuidFilter' });
    expect(properties.company).toBeUndefined();
  });

  it('should filter a many-to-one relation by the readable fields of the related record, one hop deep', () => {
    const { properties, definitions } = generateSchema(RELATION_TARGETS);

    expect(properties.company).toEqual({
      description: 'Filter by fields of the related company',
      $ref: '#/$defs/company_RecordFilter',
    });
    expect(properties.previousCompany).toMatchObject({
      $ref: '#/$defs/company_RecordFilter',
    });
    expect(properties.targetCompany).toMatchObject({
      $ref: '#/$defs/company_RecordFilter',
    });
    expect(definitions.company_RecordFilter.properties).toEqual({
      name: { $ref: '#/$defs/TextFilter' },
      accountOwnerId: { $ref: '#/$defs/UuidFilter' },
      or: expect.objectContaining({
        items: { $ref: '#/$defs/company_RecordFilter' },
      }),
      and: expect.objectContaining({
        items: { $ref: '#/$defs/company_RecordFilter' },
      }),
      not: expect.objectContaining({ $ref: '#/$defs/company_RecordFilter' }),
    });
  });

  it('should describe logical operators on the root filter only', () => {
    const { properties, definitions } = generateSchema(RELATION_TARGETS);

    expect(properties.or).toHaveProperty('description');
    expect(definitions.RecordFilter.properties?.or).toHaveProperty(
      'description',
    );
    expect(definitions.company_RecordFilter.properties?.or).toEqual({
      type: 'array',
      items: { $ref: '#/$defs/company_RecordFilter' },
    });
  });

  it('should match one-to-many relations when any related record matches, except to system objects', () => {
    const { properties } = generateSchema(RELATION_TARGETS);

    expect(properties.opportunities).toEqual({
      description:
        'Filter by fields of related opportunity records (matches if at least one does)',
      $ref: '#/$defs/opportunity_RecordFilter',
    });
    expect(properties.taskTargets).toBeUndefined();
    expect(properties.owner).toMatchObject({
      $ref: '#/$defs/workspaceMember_RecordFilter',
    });
  });

  it('should namespace option filters of the related object', () => {
    const { properties, definitions } = generateSchema(RELATION_TARGETS);

    expect(properties.stage).toEqual({ $ref: '#/$defs/stageFilter' });
    expect(definitions.stageFilter.properties?.eq).toMatchObject({
      enum: ['LEAD'],
    });
    expect(definitions.opportunity_stageFilter.properties?.eq).toMatchObject({
      enum: ['PROPOSAL'],
    });
  });

  it('should not filter relations that are unreadable or whose object is not offered', () => {
    const { properties } = generateSchema(
      RELATION_TARGETS,
      new Set(['field-id-company']),
    );

    expect(properties.company).toBeUndefined();
    expect(properties.companyId).toBeUndefined();
    expect(properties.favoriteFolder).toBeUndefined();
    expect(properties.favoriteFolderId).toEqual({ $ref: '#/$defs/UuidFilter' });
  });
});
