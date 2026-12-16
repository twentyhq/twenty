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

const COMPANY_RELATION_FILTER = {
  description:
    'Filter by fields of the related company: same field filters as find_many_companies, without its relation filters',
  type: 'object',
};

const RELATION_TARGETS: RelationTargetObjectMetadataById = new Map([
  [
    'company-id',
    {
      nameSingular: 'company',
      findManyToolName: 'find_many_companies',
      isSystem: false,
    },
  ],
  [
    'opportunity-id',
    {
      nameSingular: 'opportunity',
      findManyToolName: 'find_many_opportunities',
      isSystem: false,
    },
  ],
  [
    'workspace-member-id',
    {
      nameSingular: 'workspaceMember',
      findManyToolName: 'find_many_workspace_members',
      isSystem: true,
    },
  ],
  [
    'task-target-id',
    {
      nameSingular: 'taskTarget',
      findManyToolName: 'find_many_task_targets',
      isSystem: true,
    },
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

  it('should point a many-to-one relation filter at the find tool of the related object', () => {
    const { properties, definitions } = generateSchema(RELATION_TARGETS);

    expect(properties.company).toEqual(COMPANY_RELATION_FILTER);
    expect(properties.previousCompany).toEqual(COMPANY_RELATION_FILTER);
    expect(properties.targetCompany).toEqual(COMPANY_RELATION_FILTER);
    expect(Object.keys(definitions)).not.toContain('company_RecordFilter');
  });

  it('should match one-to-many relations when any related record matches, except to system objects', () => {
    const { properties } = generateSchema(RELATION_TARGETS);

    expect(properties.opportunities).toEqual({
      description:
        'Filter by fields of related opportunity records (matches if at least one does): same field filters as find_many_opportunities, without its relation filters',
      type: 'object',
    });
    expect(properties.taskTargets).toBeUndefined();
    expect(properties.owner).toMatchObject({
      description: expect.stringContaining('find_many_workspace_members'),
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
