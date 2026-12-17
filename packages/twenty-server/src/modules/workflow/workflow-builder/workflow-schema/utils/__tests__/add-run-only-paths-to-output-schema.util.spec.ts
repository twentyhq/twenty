import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  buildManualTriggerMetadataNode,
  resolveVariablePathInOutputSchema,
  WorkflowActionType,
} from 'twenty-shared/workflow';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { addRunOnlyPathsToOutputSchema } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/add-run-only-paths-to-output-schema.util';
import { generateFakeObjectRecord } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/generate-fake-object-record';
import { generateFakeObjectRecordEvent } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/generate-fake-object-record-event';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const PERSON_ID = 'person-id';

const fields = [
  getFlatFieldMetadataMock({
    id: 'job-title-id',
    universalIdentifier: 'job-title-id',
    objectMetadataId: PERSON_ID,
    name: 'jobTitle',
    type: FieldMetadataType.TEXT,
  }),
  getFlatFieldMetadataMock({
    id: 'company-id',
    universalIdentifier: 'company-id',
    objectMetadataId: PERSON_ID,
    name: 'company',
    type: FieldMetadataType.RELATION,
    settings: { relationType: RelationType.MANY_TO_ONE },
  } as never),
];

const flatFieldMetadataMaps = fields.reduce<FlatEntityMaps<FlatFieldMetadata>>(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const flatObjectMetadata: FlatObjectMetadata = getFlatObjectMetadataMock({
  id: PERSON_ID,
  universalIdentifier: PERSON_ID,
  nameSingular: 'person',
  fieldIds: fields.map(({ id }) => id),
});

const flatObjectMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
  flatEntity: flatObjectMetadata,
  flatEntityMaps: createEmptyFlatEntityMaps<FlatObjectMetadata>(),
});

const objectMetadataInfo = {
  flatObjectMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
};

const recordSchema = generateFakeObjectRecord({ objectMetadataInfo });

const isPathFound = ({
  step,
  outputSchema,
  path,
}: {
  step: unknown;
  outputSchema: Parameters<
    typeof addRunOnlyPathsToOutputSchema
  >[0]['outputSchema'];
  path: string;
}) =>
  resolveVariablePathInOutputSchema({
    schema: addRunOnlyPathsToOutputSchema({
      step: step as WorkflowTrigger | WorkflowAction,
      outputSchema,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
    propertyPath: path.split('.'),
  }).found;

const isDatabaseEventPathFound = (
  action: `${DatabaseEventAction}`,
  path: string,
) =>
  isPathFound({
    step: {
      type: WorkflowTriggerType.DATABASE_EVENT,
      settings: { eventName: `person.${action}` },
    },
    outputSchema: generateFakeObjectRecordEvent(
      objectMetadataInfo,
      action as DatabaseEventAction,
    ),
    path,
  });

describe('addRunOnlyPathsToOutputSchema', () => {
  it.each([
    'recordId',
    'properties.after',
    'properties.after.jobTitle',
    'properties.after.companyId',
    'properties.after.company.name',
    'properties.before.jobTitle',
    'properties.diff.jobTitle.after',
    'properties.updatedFields',
  ])('finds %s on an updated record event', (path) => {
    expect(isDatabaseEventPathFound('updated', path)).toBe(true);
  });

  it.each(['jobTitle', 'properties.after.jobTitel', 'properties.jobTitle'])(
    'does not find %s on an updated record event',
    (path) => {
      expect(isDatabaseEventPathFound('updated', path)).toBe(false);
    },
  );

  it('does not find the previous values of a created record', () => {
    expect(
      isDatabaseEventPathFound('created', 'properties.before.jobTitle'),
    ).toBe(false);
  });

  it.each([
    ['payload.jobTitle', true],
    ['payload.company.name', true],
    ['jobTitle', true],
    ['metadata.workspaceMemberId', true],
    ['payload.jobTitel', false],
    ['jobTitel', false],
  ])('on a manual trigger on a record, finds %s: %s', (path, expected) => {
    expect(
      isPathFound({
        step: { type: WorkflowTriggerType.MANUAL, settings: {} },
        outputSchema: {
          payload: { isLeaf: false, value: recordSchema },
          metadata: buildManualTriggerMetadataNode(),
        },
        path,
      }),
    ).toBe(expected);
  });

  it.each([
    ['first', true],
    ['first.jobTitle', true],
    ['first.companyId', true],
    ['all.0.jobTitle', true],
    ['totalCount', true],
    ['first.company.name', false],
    ['all.jobTitle', false],
    ['jobTitle', false],
  ])('on a find records step, finds %s: %s', (path, expected) => {
    expect(
      isPathFound({
        step: { type: WorkflowActionType.FIND_RECORDS },
        outputSchema: {
          first: { isLeaf: false, value: recordSchema },
          all: { isLeaf: true, type: 'array', value: '' },
          totalCount: { isLeaf: true, type: 'number', value: '' },
        },
        path,
      }),
    ).toBe(expected);
  });
});
