import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { getRecordDataIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-record-data-issues.util';

const TASK_OBJECT_ID = 'task-object';
const MEMBER_OBJECT_ID = 'member-object';

const fields = [
  getFlatFieldMetadataMock({
    id: 'body-field',
    universalIdentifier: 'body-field',
    objectMetadataId: TASK_OBJECT_ID,
    name: 'body',
    type: FieldMetadataType.RICH_TEXT,
  }),
  getFlatFieldMetadataMock({
    id: 'title-field',
    universalIdentifier: 'title-field',
    objectMetadataId: TASK_OBJECT_ID,
    name: 'title',
    type: FieldMetadataType.TEXT,
  }),
  getFlatFieldMetadataMock({
    id: 'assignee-field',
    universalIdentifier: 'assignee-field',
    objectMetadataId: TASK_OBJECT_ID,
    name: 'assignee',
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId: MEMBER_OBJECT_ID,
    settings: { relationType: RelationType.MANY_TO_ONE },
    universalSettings: { relationType: RelationType.MANY_TO_ONE },
  }),
];

const taskFlatObjectMetadata = getFlatObjectMetadataMock({
  id: TASK_OBJECT_ID,
  universalIdentifier: TASK_OBJECT_ID,
  nameSingular: 'task',
  fieldIds: fields.map((field) => field.id),
});

const getIssues = (objectRecord: Record<string, unknown>) =>
  getRecordDataIssues({
    step: { id: 'step-1', name: 'Create task' },
    path: 'settings.input.objectRecord',
    value: objectRecord,
    flatObjectMetadata: taskFlatObjectMetadata,
    objectIdByNameSingular: { task: TASK_OBJECT_ID },
    flatObjectMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: [taskFlatObjectMetadata],
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
    flatFieldMetadataMaps: addAllFlatEntitiesToFlatEntityMaps({
      flatEntities: fields,
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
    application: null,
  });

describe('getRecordDataIssues', () => {
  it('flags a bare-string rich text value at its key', () => {
    expect(getIssues({ body: 'Hello {{name}}' })).toEqual([
      expect.objectContaining({
        severity: 'error',
        code: 'INVALID_RICH_TEXT_FIELD',
        stepId: 'step-1',
        path: 'settings.input.objectRecord.body',
      }),
    ]);
  });

  it('flags arrays and malformed rich text objects', () => {
    expect(getIssues({ body: ['x'] })).toHaveLength(1);
    expect(getIssues({ body: { blocknote: 123 } })).toHaveLength(1);
    expect(getIssues({ body: { unexpectedKey: 'x' } })).toHaveLength(1);
  });

  it('accepts valid rich text values and plain values of other fields', () => {
    expect(getIssues({ body: { blocknote: '[]', markdown: null } })).toEqual(
      [],
    );
    expect(getIssues({ body: { markdown: 'text' } })).toEqual([]);
    expect(getIssues({ body: null })).toEqual([]);
    expect(getIssues({ title: 'a plain string' })).toEqual([]);
  });

  it('accepts a relation by its join column or by its name', () => {
    expect(getIssues({ assigneeId: '{{trigger.id}}' })).toEqual([]);
    expect(getIssues({ assignee: { id: '{{trigger.id}}' } })).toEqual([]);
  });

  it.each([
    [null],
    [{ id: null }],
    [{ connect: { where: { id: 'member-1' } } }],
    [{ disconnect: true }],
    ['{{form.assignee}}'],
  ])('accepts a relation set to %j', (assignee) => {
    expect(getIssues({ assignee })).toEqual([]);
  });

  it.each([
    ['member-1'],
    ['member-{{trigger.id}}'],
    [{ id: 'member-1', name: 'Tim' }],
  ])('flags a relation the run refuses when set to %j', (assignee) => {
    expect(getIssues({ assignee })).toEqual([
      expect.objectContaining({
        severity: 'error',
        code: 'INVALID_SETTING_VALUE',
        path: 'settings.input.objectRecord.assignee',
        hint: 'Replace "assignee" with "assigneeId" set to the id of the related record.',
      }),
    ]);
  });

  it('warns about a key the run ignores, with the closest field names', () => {
    expect(getIssues({ titel: 'Hello' })).toEqual([
      expect.objectContaining({
        severity: 'warning',
        code: 'RECORD_KEY_NOT_FOUND',
        path: 'settings.input.objectRecord.titel',
        suggestions: ['title'],
      }),
    ]);
  });
});
