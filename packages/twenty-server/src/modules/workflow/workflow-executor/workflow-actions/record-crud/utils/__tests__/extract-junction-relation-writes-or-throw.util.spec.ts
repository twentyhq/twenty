import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type ObjectMetadataInfo } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowStepExecutorException } from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { extractJunctionRelationWritesOrThrow } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/utils/extract-junction-relation-writes-or-throw.util';

const PERSON_ID = 'a1c3f8a0-0000-4000-8000-000000000001';
const COMPANY_ID = 'a1c3f8a0-0000-4000-8000-000000000002';
const OTHER_COMPANY_ID = 'a1c3f8a0-0000-4000-8000-000000000003';

const NOTE_OBJECT_METADATA_ID = 'note-object-metadata-id';
const NOTE_TARGET_OBJECT_METADATA_ID = 'note-target-object-metadata-id';
const PERSON_OBJECT_METADATA_ID = 'person-object-metadata-id';
const COMPANY_OBJECT_METADATA_ID = 'company-object-metadata-id';
const TARGET_MORPH_ID = 'target-morph-id';

const titleField = getFlatFieldMetadataMock({
  id: 'title-field-id',
  universalIdentifier: 'title-field-universal-identifier',
  objectMetadataId: NOTE_OBJECT_METADATA_ID,
  name: 'title',
  type: FieldMetadataType.TEXT,
});

const noteTargetNoteField = getFlatFieldMetadataMock({
  id: 'note-target-note-field-id',
  universalIdentifier: 'note-target-note-field-universal-identifier',
  objectMetadataId: NOTE_TARGET_OBJECT_METADATA_ID,
  name: 'note',
  type: FieldMetadataType.RELATION,
  settings: { relationType: RelationType.MANY_TO_ONE },
  relationTargetObjectMetadataId: NOTE_OBJECT_METADATA_ID,
});

const buildTargetField = ({
  name,
  targetObjectMetadataId,
}: {
  name: string;
  targetObjectMetadataId: string;
}) =>
  getFlatFieldMetadataMock({
    id: `${name}-field-id`,
    universalIdentifier: `${name}-field-universal-identifier`,
    objectMetadataId: NOTE_TARGET_OBJECT_METADATA_ID,
    name,
    type: FieldMetadataType.MORPH_RELATION,
    morphId: TARGET_MORPH_ID,
    settings: { relationType: RelationType.MANY_TO_ONE },
    universalSettings: { relationType: RelationType.MANY_TO_ONE },
    relationTargetObjectMetadataId: targetObjectMetadataId,
  });

const targetPersonField = buildTargetField({
  name: 'targetPerson',
  targetObjectMetadataId: PERSON_OBJECT_METADATA_ID,
});

const targetCompanyField = buildTargetField({
  name: 'targetCompany',
  targetObjectMetadataId: COMPANY_OBJECT_METADATA_ID,
});

const buildOneToManyField = ({
  name,
  junctionTargetFieldId,
}: {
  name: string;
  junctionTargetFieldId?: string;
}) =>
  getFlatFieldMetadataMock({
    id: `${name}-field-id`,
    universalIdentifier: `${name}-field-universal-identifier`,
    objectMetadataId: NOTE_OBJECT_METADATA_ID,
    name,
    type: FieldMetadataType.RELATION,
    settings: { relationType: RelationType.ONE_TO_MANY, junctionTargetFieldId },
    relationTargetObjectMetadataId: NOTE_TARGET_OBJECT_METADATA_ID,
    relationTargetFieldMetadataId: noteTargetNoteField.id,
  });

const noteTargetsField = buildOneToManyField({
  name: 'noteTargets',
  junctionTargetFieldId: targetPersonField.id,
});

const plainOneToManyField = buildOneToManyField({ name: 'comments' });

const noteObject = getFlatObjectMetadataMock({
  id: NOTE_OBJECT_METADATA_ID,
  universalIdentifier: 'note-object-universal-identifier',
  nameSingular: 'note',
  namePlural: 'notes',
  fieldIds: [titleField.id, noteTargetsField.id, plainOneToManyField.id],
});

const noteTargetObject = getFlatObjectMetadataMock({
  id: NOTE_TARGET_OBJECT_METADATA_ID,
  universalIdentifier: 'note-target-object-universal-identifier',
  nameSingular: 'noteTarget',
  namePlural: 'noteTargets',
  fieldIds: [
    noteTargetNoteField.id,
    targetPersonField.id,
    targetCompanyField.id,
  ],
});

const personObject = getFlatObjectMetadataMock({
  id: PERSON_OBJECT_METADATA_ID,
  universalIdentifier: 'person-object-universal-identifier',
  nameSingular: 'person',
  namePlural: 'people',
});

const companyObject = getFlatObjectMetadataMock({
  id: COMPANY_OBJECT_METADATA_ID,
  universalIdentifier: 'company-object-universal-identifier',
  nameSingular: 'company',
  namePlural: 'companies',
});

const objectMetadataInfo: ObjectMetadataInfo = {
  flatObjectMetadata: noteObject,
  flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: [
      titleField,
      noteTargetsField,
      plainOneToManyField,
      noteTargetNoteField,
      targetPersonField,
      targetCompanyField,
    ],
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
  flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: [noteObject, noteTargetObject, personObject, companyObject],
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
};

const extract = (record: Record<string, unknown>) =>
  extractJunctionRelationWritesOrThrow({ record, objectMetadataInfo });

describe('extractJunctionRelationWritesOrThrow', () => {
  it('turns each junction field entry into a junction record keyed by join columns', () => {
    expect(
      extract({
        title: 'Call recap',
        noteTargets: [
          {
            target: {
              targetObjectMetadataId: PERSON_OBJECT_METADATA_ID,
              id: PERSON_ID,
            },
          },
          {
            target: {
              targetObjectMetadataId: COMPANY_OBJECT_METADATA_ID,
              id: COMPANY_ID,
            },
          },
        ],
      }),
    ).toEqual({
      recordWithoutJunctionRelations: { title: 'Call recap' },
      junctionRelationWrites: [
        {
          fieldName: 'noteTargets',
          junctionObjectNameSingular: 'noteTarget',
          sourceJoinColumnName: 'noteId',
          junctionRecords: [
            { targetPersonId: PERSON_ID, targetCompanyId: null },
            { targetPersonId: null, targetCompanyId: COMPANY_ID },
          ],
        },
      ],
    });
  });

  it('links every record of a target that resolved to a list', () => {
    expect(
      extract({
        noteTargets: [
          {
            target: {
              targetObjectMetadataId: COMPANY_OBJECT_METADATA_ID,
              id: [{ id: COMPANY_ID, name: 'Acme' }, OTHER_COMPANY_ID],
            },
          },
        ],
      }).junctionRelationWrites[0].junctionRecords,
    ).toEqual([
      { targetPersonId: null, targetCompanyId: COMPANY_ID },
      { targetPersonId: null, targetCompanyId: OTHER_COMPANY_ID },
    ]);
  });

  it('links nothing for a target that resolved to an empty list', () => {
    expect(
      extract({
        noteTargets: [
          {
            target: {
              targetObjectMetadataId: COMPANY_OBJECT_METADATA_ID,
              id: [],
            },
          },
        ],
      }).junctionRelationWrites[0].junctionRecords,
    ).toEqual([]);
  });

  it('reads an empty list as unlinking every record', () => {
    expect(extract({ noteTargets: [] }).junctionRelationWrites).toEqual([
      expect.objectContaining({
        fieldName: 'noteTargets',
        junctionRecords: [],
      }),
    ]);
  });

  it('skips junction fields that are not written, without validating them', () => {
    expect(
      extractJunctionRelationWritesOrThrow({
        record: { title: 'Call recap', noteTargets: [{ target: '' }] },
        objectMetadataInfo,
        fieldNamesToWrite: ['title'],
      }),
    ).toEqual({
      recordWithoutJunctionRelations: { title: 'Call recap' },
      junctionRelationWrites: [],
    });
  });

  it('leaves one-to-many fields without a junction target untouched', () => {
    expect(extract({ comments: [{ id: PERSON_ID }] })).toEqual({
      recordWithoutJunctionRelations: { comments: [{ id: PERSON_ID }] },
      junctionRelationWrites: [],
    });
  });

  it.each([
    ['a value that is not a list', { target: { id: PERSON_ID } }],
    ['an entry that links no record', [{ target: { id: PERSON_ID } }]],
    ['an entry that is not an object', [PERSON_ID]],
  ])('rejects %s', (_, noteTargets) => {
    expect(() => extract({ noteTargets })).toThrow(
      WorkflowStepExecutorException,
    );
  });

  it('fails instead of dropping a write whose junction object is missing', () => {
    expect(() =>
      extractJunctionRelationWritesOrThrow({
        record: { noteTargets: [{ target: { id: PERSON_ID } }] },
        objectMetadataInfo: {
          ...objectMetadataInfo,
          flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
            flatEntities: [noteObject, personObject, companyObject],
            flatEntityMaps: createEmptyFlatEntityMaps(),
          }),
        },
      }),
    ).toThrow(WorkflowStepExecutorException);
  });
});
