import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { getToolSchemaFieldMock } from 'src/engine/core-modules/record-crud/__mocks__/get-tool-schema-field-mock';
import { generateRecordFilterJsonSchema } from 'src/engine/core-modules/record-crud/json-schemas/record-filter.json-schema';
import { type JsonSchemaDefinitions } from 'src/engine/core-modules/record-crud/types/json-schema-definitions.type';
import { type RelationTargetObjectMetadataForToolSchema } from 'src/engine/core-modules/record-crud/types/relation-target-object-metadata-for-tool-schema.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

const COMPANY_OBJECT_ID = 'company-object-id';
const PERSON_OBJECT_ID = 'person-object-id';
const OPPORTUNITY_OBJECT_ID = 'opportunity-object-id';
const WORKSPACE_MEMBER_OBJECT_ID = 'workspace-member-object-id';
const TASK_TARGET_OBJECT_ID = 'task-target-object-id';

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
}): FlatFieldMetadata =>
  getToolSchemaFieldMock({
    name,
    type,
    relationTargetObjectMetadataId,
    settings: { relationType },
  });

const getStageFieldMock = (optionValue: string): FlatFieldMetadata =>
  getToolSchemaFieldMock({
    name: 'stage',
    type: FieldMetadataType.SELECT,
    options: [
      {
        id: optionValue,
        value: optionValue,
        label: optionValue,
        color: 'blue',
        position: 0,
      },
    ],
  });

const COMPANY_TARGET: RelationTargetObjectMetadataForToolSchema = {
  nameSingular: 'company',
  isSystem: false,
  fields: [
    getToolSchemaFieldMock({ name: 'name', type: FieldMetadataType.TEXT }),
    getToolSchemaFieldMock({
      name: 'address',
      type: FieldMetadataType.ADDRESS,
    }),
    getToolSchemaFieldMock({
      name: 'employees',
      type: FieldMetadataType.NUMBER,
    }),
    getRelationFieldMock({
      name: 'accountOwner',
      relationType: RelationType.MANY_TO_ONE,
      relationTargetObjectMetadataId: WORKSPACE_MEMBER_OBJECT_ID,
    }),
    getRelationFieldMock({
      name: 'people',
      relationType: RelationType.ONE_TO_MANY,
      relationTargetObjectMetadataId: PERSON_OBJECT_ID,
    }),
  ],
  unreadableFieldMetadataIds: new Set(['field-id-employees']),
};

const RELATION_TARGET_OBJECT_METADATA_BY_ID = new Map<
  string,
  RelationTargetObjectMetadataForToolSchema
>([
  [COMPANY_OBJECT_ID, COMPANY_TARGET],
  [
    OPPORTUNITY_OBJECT_ID,
    {
      nameSingular: 'opportunity',
      isSystem: false,
      fields: [getStageFieldMock('PROPOSAL')],
    },
  ],
  [
    WORKSPACE_MEMBER_OBJECT_ID,
    {
      nameSingular: 'workspaceMember',
      isSystem: true,
      fields: [
        getToolSchemaFieldMock({
          name: 'name',
          type: FieldMetadataType.FULL_NAME,
        }),
      ],
    },
  ],
  [
    TASK_TARGET_OBJECT_ID,
    {
      nameSingular: 'taskTarget',
      isSystem: true,
      fields: [
        getToolSchemaFieldMock({ name: 'name', type: FieldMetadataType.TEXT }),
      ],
    },
  ],
]);

const PERSON_FIELDS = [
  getToolSchemaFieldMock({ name: 'jobTitle', type: FieldMetadataType.TEXT }),
  getStageFieldMock('LEAD'),
  getRelationFieldMock({
    name: 'company',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
  }),
  getRelationFieldMock({
    name: 'previousCompany',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
  }),
  getRelationFieldMock({
    name: 'owner',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: WORKSPACE_MEMBER_OBJECT_ID,
  }),
  getRelationFieldMock({
    name: 'pointOfContactForOpportunities',
    relationType: RelationType.ONE_TO_MANY,
    relationTargetObjectMetadataId: OPPORTUNITY_OBJECT_ID,
  }),
  getRelationFieldMock({
    name: 'taskTargets',
    relationType: RelationType.ONE_TO_MANY,
    relationTargetObjectMetadataId: TASK_TARGET_OBJECT_ID,
  }),
  getRelationFieldMock({
    name: 'targetCompany',
    type: FieldMetadataType.MORPH_RELATION,
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
  }),
  getRelationFieldMock({
    name: 'favoriteFolder',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: 'unknown-object-id',
  }),
];

const generateSchema = ({
  unreadableFieldMetadataIds = [],
}: {
  unreadableFieldMetadataIds?: string[];
} = {}) => {
  const definitions: JsonSchemaDefinitions = {};

  const { properties } = generateRecordFilterJsonSchema({
    objectMetadata: { fields: PERSON_FIELDS },
    unreadableFieldMetadataIds: new Set(unreadableFieldMetadataIds),
    definitions,
    relationTargetObjectMetadataById: RELATION_TARGET_OBJECT_METADATA_BY_ID,
  });

  return { properties, definitions };
};

describe('generateRecordFilterJsonSchema', () => {
  it('should only filter relations by their join column without relation targets', () => {
    const { properties } = generateRecordFilterJsonSchema({
      objectMetadata: { fields: PERSON_FIELDS },
      definitions: {},
    });

    expect(properties.companyId).toEqual({ $ref: '#/$defs/UuidFilter' });
    expect(properties.company).toBeUndefined();
    expect(properties.pointOfContactForOpportunities).toBeUndefined();
  });

  it('should filter a many-to-one relation by the fields of the related record', () => {
    const { properties, definitions } = generateSchema();

    expect(properties.companyId).toEqual({ $ref: '#/$defs/UuidFilter' });
    expect(properties.company).toEqual({
      description: 'Filter by fields of the related company',
      $ref: '#/$defs/company_RecordFilter',
    });
    expect(definitions.company_RecordFilter).toMatchObject({
      type: 'object',
      properties: {
        name: { $ref: '#/$defs/TextFilter' },
        address: { $ref: '#/$defs/AddressFilter' },
        accountOwnerId: { $ref: '#/$defs/UuidFilter' },
        or: { items: { $ref: '#/$defs/company_RecordFilter' } },
        and: { items: { $ref: '#/$defs/company_RecordFilter' } },
        not: { $ref: '#/$defs/company_RecordFilter' },
      },
    });
  });

  it('should not traverse a second relation inside a relation filter', () => {
    const { definitions } = generateSchema();

    expect(definitions.company_RecordFilter.properties).not.toHaveProperty(
      'accountOwner',
    );
    expect(definitions.company_RecordFilter.properties).not.toHaveProperty(
      'people',
    );
  });

  it('should leave out fields of the related object the role cannot read', () => {
    const { definitions } = generateSchema();

    expect(definitions.company_RecordFilter.properties).not.toHaveProperty(
      'employees',
    );
  });

  it('should share one definition between relations to the same object', () => {
    const { properties } = generateSchema();

    expect(properties.previousCompany).toMatchObject({
      $ref: '#/$defs/company_RecordFilter',
    });
    expect(properties.targetCompany).toMatchObject({
      $ref: '#/$defs/company_RecordFilter',
    });
  });

  it('should match one-to-many relations when any related record matches', () => {
    const { properties } = generateSchema();

    expect(properties.pointOfContactForOpportunities).toEqual({
      description:
        'Filter by fields of related opportunity records (matches if at least one does)',
      $ref: '#/$defs/opportunity_RecordFilter',
    });
  });

  it('should filter many-to-one relations to system objects but not one-to-many ones', () => {
    const { properties } = generateSchema();

    expect(properties.owner).toMatchObject({
      $ref: '#/$defs/workspaceMember_RecordFilter',
    });
    expect(properties.taskTargets).toBeUndefined();
  });

  it('should namespace option filters of the related object', () => {
    const { properties, definitions } = generateSchema();

    expect(properties.stage).toEqual({ $ref: '#/$defs/stageFilter' });
    expect(definitions.stageFilter.properties?.eq).toMatchObject({
      enum: ['LEAD'],
    });
    expect(definitions.opportunity_RecordFilter.properties?.stage).toEqual({
      $ref: '#/$defs/opportunity_stageFilter',
    });
    expect(definitions.opportunity_stageFilter.properties?.eq).toMatchObject({
      enum: ['PROPOSAL'],
    });
  });

  it('should not filter relations that are unreadable or whose object is not offered', () => {
    const { properties } = generateSchema({
      unreadableFieldMetadataIds: ['field-id-company'],
    });

    expect(properties.company).toBeUndefined();
    expect(properties.companyId).toBeUndefined();
    expect(properties.favoriteFolder).toBeUndefined();
    expect(properties.favoriteFolderId).toEqual({
      $ref: '#/$defs/UuidFilter',
    });
  });
});
