import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { getFieldReferenceIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-field-reference-issues.util';

const COMPANY_OBJECT_ID = 'company-object';
const PERSON_OBJECT_ID = 'person-object';
const NOTE_OBJECT_ID = 'note-object';
const NOTE_TARGET_OBJECT_ID = 'note-target-object';

const buildRelationField = ({
  id,
  objectMetadataId,
  name,
  type = FieldMetadataType.RELATION,
  relationType,
  relationTargetObjectMetadataId,
  morphId,
}: {
  id: string;
  objectMetadataId: string;
  name: string;
  type?: FieldMetadataType.RELATION | FieldMetadataType.MORPH_RELATION;
  relationType: RelationType;
  relationTargetObjectMetadataId: string;
  morphId?: string;
}) =>
  getFlatFieldMetadataMock({
    id,
    universalIdentifier: id,
    objectMetadataId,
    name,
    type,
    morphId,
    relationTargetObjectMetadataId,
    settings: { relationType },
    universalSettings: { relationType },
  });

const fields = [
  getFlatFieldMetadataMock({
    id: 'name-field',
    universalIdentifier: 'name-field',
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'name',
    type: FieldMetadataType.TEXT,
  }),
  buildRelationField({
    id: 'owner-field',
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'owner',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: PERSON_OBJECT_ID,
  }),
  buildRelationField({
    id: 'people-field',
    objectMetadataId: COMPANY_OBJECT_ID,
    name: 'people',
    relationType: RelationType.ONE_TO_MANY,
    relationTargetObjectMetadataId: PERSON_OBJECT_ID,
  }),
  buildRelationField({
    id: 'target-head-field',
    objectMetadataId: NOTE_TARGET_OBJECT_ID,
    name: 'targetCompany',
    type: FieldMetadataType.MORPH_RELATION,
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: COMPANY_OBJECT_ID,
    morphId: 'target-head-field',
  }),
  buildRelationField({
    id: 'target-person-field',
    objectMetadataId: NOTE_TARGET_OBJECT_ID,
    name: 'targetPerson',
    type: FieldMetadataType.MORPH_RELATION,
    relationType: RelationType.MANY_TO_ONE,
    relationTargetObjectMetadataId: PERSON_OBJECT_ID,
    morphId: 'target-head-field',
  }),
];

const objects = [
  getFlatObjectMetadataMock({
    id: COMPANY_OBJECT_ID,
    universalIdentifier: COMPANY_OBJECT_ID,
    nameSingular: 'company',
    fieldIds: ['name-field', 'owner-field', 'people-field'],
  }),
  getFlatObjectMetadataMock({
    id: PERSON_OBJECT_ID,
    universalIdentifier: PERSON_OBJECT_ID,
    nameSingular: 'person',
    namePlural: 'people',
    fieldIds: [],
  }),
  getFlatObjectMetadataMock({
    id: NOTE_OBJECT_ID,
    universalIdentifier: NOTE_OBJECT_ID,
    nameSingular: 'note',
    fieldIds: [],
  }),
  getFlatObjectMetadataMock({
    id: NOTE_TARGET_OBJECT_ID,
    universalIdentifier: NOTE_TARGET_OBJECT_ID,
    nameSingular: 'noteTarget',
    fieldIds: ['target-head-field', 'target-person-field'],
  }),
];

const getIssues = (objectNameSingular: string, fieldNames: unknown[]) =>
  getFieldReferenceIssues({
    step: { id: 'step-1', name: 'Update record' },
    path: 'settings.input.fieldsToUpdate',
    value: fieldNames,
    flatObjectMetadata: objects.find(
      (object) => object.nameSingular === objectNameSingular,
    ),
    objectIdByNameSingular: Object.fromEntries(
      objects.map((object) => [object.nameSingular, object.id]),
    ),
    flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: objects,
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
    flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: fields,
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
    application: null,
  });

describe('getFieldReferenceIssues', () => {
  it('warns about a relation listed by name and suggests its join column', () => {
    expect(getIssues('company', ['name', 'owner'])).toEqual([
      expect.objectContaining({
        severity: 'warning',
        code: 'RECORD_KEY_NOT_FOUND',
        stepId: 'step-1',
        path: 'settings.input.fieldsToUpdate.1',
        suggestions: ['ownerId'],
      }),
    ]);
  });

  it('accepts field names, join columns and one-to-many relations', () => {
    expect(getIssues('company', ['name', 'ownerId', 'people'])).toEqual([]);
  });

  it('accepts a morph relation by its morph name or its join column', () => {
    expect(getIssues('noteTarget', ['target', 'targetPersonId'])).toEqual([]);
  });

  it('warns about a morph target listed by its field name', () => {
    expect(getIssues('noteTarget', ['targetPerson'])).toEqual([
      expect.objectContaining({
        code: 'RECORD_KEY_NOT_FOUND',
        suggestions: ['targetPersonId'],
      }),
    ]);
  });

  it('warns about a field the run ignores, suggesting names it updates', () => {
    expect(getIssues('company', ['nme', 'ownr'])).toEqual([
      expect.objectContaining({
        severity: 'warning',
        code: 'RECORD_KEY_NOT_FOUND',
        path: 'settings.input.fieldsToUpdate.0',
        suggestions: ['name'],
      }),
      expect.objectContaining({
        path: 'settings.input.fieldsToUpdate.1',
        suggestions: ['ownerId'],
      }),
    ]);
  });
});
