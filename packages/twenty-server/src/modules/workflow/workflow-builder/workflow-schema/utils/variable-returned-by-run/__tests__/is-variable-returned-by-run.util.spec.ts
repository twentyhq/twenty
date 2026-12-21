import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isVariableReturnedByRun } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/is-variable-returned-by-run.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const PERSON_ID = 'person-id';
const COMPANY_ID = 'company-id';
const NOTE_ID = 'note-id';
const STEP_ID = '11111111-1111-4111-8111-111111111111';

const fields = [
  getFlatFieldMetadataMock({
    id: 'job-title-id',
    universalIdentifier: 'job-title-id',
    objectMetadataId: PERSON_ID,
    name: 'jobTitle',
    type: FieldMetadataType.TEXT,
  }),
  getFlatFieldMetadataMock({
    id: 'position-id',
    universalIdentifier: 'position-id',
    objectMetadataId: PERSON_ID,
    name: 'position',
    type: FieldMetadataType.POSITION,
    isSystem: true,
  }),
  getFlatFieldMetadataMock({
    id: 'company-id',
    universalIdentifier: 'company-id',
    objectMetadataId: PERSON_ID,
    name: 'company',
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId: COMPANY_ID,
    settings: { relationType: RelationType.MANY_TO_ONE },
  }),
  getFlatFieldMetadataMock({
    id: 'notes-id',
    universalIdentifier: 'notes-id',
    objectMetadataId: PERSON_ID,
    name: 'notes',
    type: FieldMetadataType.RELATION,
    relationTargetObjectMetadataId: NOTE_ID,
    settings: { relationType: RelationType.ONE_TO_MANY },
  }),
  getFlatFieldMetadataMock({
    id: 'owner-id',
    universalIdentifier: 'owner-id',
    objectMetadataId: PERSON_ID,
    name: 'owner',
    type: FieldMetadataType.MORPH_RELATION,
    relationTargetObjectMetadataId: COMPANY_ID,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: 'ownerId',
    },
  }),
  getFlatFieldMetadataMock({
    id: 'note-title-id',
    universalIdentifier: 'note-title-id',
    objectMetadataId: NOTE_ID,
    name: 'title',
    type: FieldMetadataType.TEXT,
  }),
  getFlatFieldMetadataMock({
    id: 'company-name-id',
    universalIdentifier: 'company-name-id',
    objectMetadataId: COMPANY_ID,
    name: 'name',
    type: FieldMetadataType.TEXT,
  }),
];

const objects = [
  getFlatObjectMetadataMock({
    id: PERSON_ID,
    universalIdentifier: PERSON_ID,
    nameSingular: 'person',
    fieldIds: fields
      .filter(({ objectMetadataId }) => objectMetadataId === PERSON_ID)
      .map(({ id }) => id),
  }),
  getFlatObjectMetadataMock({
    id: COMPANY_ID,
    universalIdentifier: COMPANY_ID,
    nameSingular: 'company',
    fieldIds: ['company-name-id'],
  }),
  getFlatObjectMetadataMock({
    id: NOTE_ID,
    universalIdentifier: NOTE_ID,
    nameSingular: 'note',
    fieldIds: ['note-title-id'],
  }),
];

const dataModel = {
  flatObjectMetadataMaps: objects.reduce<FlatEntityMaps<FlatObjectMetadata>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  ),
  flatFieldMetadataMaps: fields.reduce<FlatEntityMaps<FlatFieldMetadata>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  ),
  objectIdByNameSingular: {
    person: PERSON_ID,
    company: COMPANY_ID,
    note: NOTE_ID,
  },
};

const isReturnedByEvent = ({
  eventName,
  path,
}: {
  eventName: string;
  path: string;
}) =>
  isVariableReturnedByRun({
    variable: `trigger.${path}`,
    trigger: {
      name: 'Event',
      type: WorkflowTriggerType.DATABASE_EVENT,
      settings: { eventName, outputSchema: {} },
    } as WorkflowTrigger,
    steps: [],
    ...dataModel,
  });

const isReturnedByStep = ({
  type,
  input,
  path,
}: {
  type: WorkflowActionType;
  input: unknown;
  path: string;
}) =>
  isVariableReturnedByRun({
    variable: `${STEP_ID}.${path}`,
    trigger: null,
    steps: [
      {
        id: STEP_ID,
        name: 'Step',
        type,
        valid: true,
        settings: {
          input,
          outputSchema: {},
          errorHandlingOptions: {
            retryOnFailure: { value: 0 },
            continueOnFailure: { value: false },
          },
        },
      } as WorkflowAction,
    ],
    ...dataModel,
  });

describe('isVariableReturnedByRun', () => {
  it.each([
    ['person.updated', 'recordId', true],
    ['person.updated', 'properties.before.jobTitle', true],
    ['person.updated', 'properties.before.company.name', true],
    ['person.updated', 'properties.diff.jobTitle.after', true],
    ['person.updated', 'properties.after.position', true],
    ['person.updated', 'jobTitle', false],
    ['person.updated', 'properties.after.jobTitel', false],
    ['person.updated', 'properties.after.notesId', false],
    ['person.updated', 'properties.after.company', true],
    ['person.updated', 'properties.after.company.nme', false],
    ['person.updated', 'properties.after.company.company', false],
    ['person.updated', 'properties.after.notes.0.title', false],
    ['person.created', 'properties.after.company.name', true],
    ['person.created', 'properties.before.jobTitle', false],
    ['person.created', 'properties.updatedFields', false],
    ['person.deleted', 'properties.after.jobTitle', true],
    ['person.deleted', 'properties.after.company.name', false],
    ['person.upserted', 'properties.after.company.name', false],
  ])('on %s, %s: %s', (eventName, path, expected) => {
    expect(isReturnedByEvent({ eventName, path })).toBe(expected);
  });

  it.each([
    ['payload.jobTitle', true],
    ['payload.company.name', true],
    ['payload.jobTitel', false],
    ['jobTitle', false],
  ])('on a manual trigger on a record, %s: %s', (path, expected) => {
    expect(
      isVariableReturnedByRun({
        variable: `trigger.${path}`,
        trigger: {
          name: 'Launch',
          type: WorkflowTriggerType.MANUAL,
          settings: {
            availability: {
              type: 'SINGLE_RECORD',
              objectNameSingular: 'person',
            },
            outputSchema: {},
          },
        } as WorkflowTrigger,
        steps: [],
        ...dataModel,
      }),
    ).toBe(expected);
  });

  it.each([
    [
      WorkflowActionType.FIND_RECORDS,
      { objectName: 'person' },
      'first.position',
      true,
    ],
    [
      WorkflowActionType.FIND_RECORDS,
      { objectName: 'person' },
      'first.company.name',
      false,
    ],
    [
      WorkflowActionType.FIND_RECORDS,
      { objectName: 'person' },
      'all.jobTitle',
      false,
    ],
    [
      WorkflowActionType.CREATE_RECORD,
      { objectName: 'person', objectRecord: {} },
      'company.name',
      false,
    ],
    [
      WorkflowActionType.WAIT_FOR_EVENT,
      { eventName: 'person.deleted' },
      'before.jobTitle',
      true,
    ],
    [
      WorkflowActionType.WAIT_FOR_EVENT,
      { eventName: 'person.updated' },
      'eventName',
      true,
    ],
    [
      WorkflowActionType.WAIT_FOR_EVENT,
      { eventName: 'person.updated' },
      'record.company.name',
      false,
    ],
  ])('on a %s step with %j, %s: %s', (type, input, path, expected) => {
    expect(isReturnedByStep({ type, input, path })).toBe(expected);
  });

  it('accepts what an email step returns beyond its output schema', () => {
    expect(
      isReturnedByStep({
        type: WorkflowActionType.SEND_EMAIL,
        input: {
          connectedAccountId: '33333333-3333-4333-8333-333333333333',
          recipients: { to: 'ada@example.com' },
          subject: 'Hello',
          body: 'Hi',
        },
        path: 'subject',
      }),
    ).toBe(true);
  });

  it.each([
    ['contact.company.name', true],
    ['contact.notes', true],
    ['contact.notes.length', true],
    ['contact.notes.0.title', true],
    ['contact.notes.0.titel', false],
    ['contact.notes.title', false],
    ['contact.owner.name', false],
  ])('on a record picked in a form, %s: %s', (path, expected) => {
    expect(
      isReturnedByStep({
        type: WorkflowActionType.FORM,
        input: [
          {
            id: '22222222-2222-4222-8222-222222222222',
            name: 'contact',
            label: 'Contact',
            type: 'RECORD',
            settings: { objectName: 'person' },
          },
        ],
        path,
      }),
    ).toBe(expected);
  });
});
