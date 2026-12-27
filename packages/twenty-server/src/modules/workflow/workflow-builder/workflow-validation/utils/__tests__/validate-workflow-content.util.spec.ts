import { FieldMetadataType } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { validateWorkflowContent } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-content.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const STEP_ID = '11111111-1111-4111-8111-111111111111';
const NOTE_OBJECT_ID = '22222222-2222-4222-8222-222222222222';
const BODY_FIELD_ID = '33333333-3333-4333-8333-333333333333';
const EVENT_ID = '44444444-4444-4444-8444-444444444444';

const context: WorkflowValidationContext = {
  flatObjectMetadataMaps: addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: getFlatObjectMetadataMock({
      id: NOTE_OBJECT_ID,
      universalIdentifier: NOTE_OBJECT_ID,
      fieldIds: [BODY_FIELD_ID],
    }),
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
  flatFieldMetadataMaps: addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: getFlatFieldMetadataMock({
      id: BODY_FIELD_ID,
      universalIdentifier: BODY_FIELD_ID,
      objectMetadataId: NOTE_OBJECT_ID,
      name: 'body',
      type: FieldMetadataType.RICH_TEXT,
    }),
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
  objectIdByNameSingular: { note: NOTE_OBJECT_ID },
  application: null,
};

const manualTrigger: WorkflowTrigger = {
  name: 'Manual Trigger',
  type: WorkflowTriggerType.MANUAL,
  settings: { outputSchema: {} },
  nextStepIds: [STEP_ID],
};

const buildStep = (type: WorkflowActionType, input: unknown): WorkflowAction =>
  ({
    id: STEP_ID,
    name: 'My step',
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
  }) as WorkflowAction;

const createNoteStep = buildStep(WorkflowActionType.CREATE_RECORD, {
  objectName: 'note',
  objectRecord: {},
});

const getCodes = async ({
  trigger = manualTrigger,
  steps,
  application = null,
}: {
  trigger?: WorkflowTrigger;
  steps: WorkflowAction[];
  application?: WorkflowValidationContext['application'];
}) => {
  const issues = await validateWorkflowContent({
    trigger,
    steps,
    context: { ...context, application },
  });

  return issues.map(({ code }) => code);
};

describe('validateWorkflowContent', () => {
  it.each([
    [
      WorkflowActionType.CREATE_RECORD,
      { objectName: 'note', objectRecord: { body: { markdown: 'hi' } } },
      [],
    ],
    [
      WorkflowActionType.CREATE_RECORD,
      { objectName: 'ghost', objectRecord: {} },
      ['OBJECT_NOT_FOUND'],
    ],
    [
      WorkflowActionType.CREATE_RECORD,
      { objectName: 'note', objectRecord: { title: 'Hello' } },
      ['RECORD_KEY_NOT_FOUND'],
    ],
    [
      WorkflowActionType.UPDATE_RECORD,
      {
        objectName: 'note',
        objectRecordId: '{{trigger.id}}',
        objectRecord: { body: 'plain text' },
        fieldsToUpdate: [],
      },
      ['INVALID_RICH_TEXT_FIELD', 'MISSING_SETTING'],
    ],
    [
      WorkflowActionType.PICK_RECORD,
      {
        objectName: 'ghost',
        strategy: 'LOAD_BALANCED',
        recordIds: [],
        loadBalance: { objectNameSingular: 'note', fieldName: 'body' },
      },
      ['OBJECT_NOT_FOUND'],
    ],
    [
      WorkflowActionType.PICK_RECORD,
      {
        objectName: 'note',
        strategy: 'LOAD_BALANCED',
        recordIds: [],
        loadBalance: { objectNameSingular: 'note', fieldName: 'body' },
      },
      ['INCOMPLETE_PICK_RECORD_CONFIG'],
    ],
    [
      WorkflowActionType.DRAFT_EMAIL,
      { connectedAccountId: '', recipients: {}, body: '<p>Hi</p>' },
      ['INVALID_STEP_PARAMS'],
    ],
    [WorkflowActionType.FORM, [], ['MISSING_SETTING']],
    [
      WorkflowActionType.WAIT_FOR_EVENT,
      { eventName: 'company.renamed' },
      ['INVALID_SETTING_VALUE'],
    ],
    [WorkflowActionType.WAIT_FOR_EVENT, { eventName: 'note.updated' }, []],
  ])('runs the rules of a %s step: %j', async (type, input, expectedCodes) => {
    expect(await getCodes({ steps: [buildStep(type, input)] })).toEqual(
      expectedCodes,
    );
  });

  it('reports only the issues that block a save at the save level', async () => {
    const issues = await validateWorkflowContent({
      trigger: manualTrigger,
      steps: [
        buildStep(WorkflowActionType.UPDATE_RECORD, {
          objectName: 'note',
          objectRecordId: '{{trigger.id}}',
          objectRecord: { body: 'plain text' },
          fieldsToUpdate: [],
        }),
      ],
      context,
      blockingLevel: 'SAVE',
    });

    expect(issues.map(({ code }) => code)).toEqual(['INVALID_RICH_TEXT_FIELD']);
  });

  it('reports only the schema problem of a step whose configuration does not parse', async () => {
    const codes = await getCodes({
      steps: [
        buildStep(WorkflowActionType.CREATE_RECORD, {
          objectName: 'ghost',
          objectRecord: 'not a record',
        }),
      ],
    });

    expect([...new Set(codes)]).toEqual(['INVALID_STEP_PARAMS']);
  });

  it('runs the rules of the trigger', async () => {
    expect(
      await getCodes({
        trigger: {
          name: 'On a schedule',
          type: WorkflowTriggerType.CRON,
          settings: {
            type: 'CUSTOM',
            pattern: 'every monday',
            outputSchema: {},
          },
          nextStepIds: [STEP_ID],
        },
        steps: [createNoteStep],
      }),
    ).toEqual(['INVALID_SETTING_VALUE']);
  });

  it('reports only the schema problem of a trigger whose configuration does not parse', async () => {
    const codes = await getCodes({
      trigger: {
        type: WorkflowTriggerType.CRON,
        nextStepIds: [STEP_ID],
      } as WorkflowTrigger,
      steps: [createNoteStep],
    });

    expect([...new Set(codes)]).toEqual(['INVALID_TRIGGER_PARAMS']);
  });

  it('compiles code steps only when the application is known', async () => {
    const steps = [
      buildStep(WorkflowActionType.CODE, {
        code: 'export const main = (',
        logicFunctionInput: {},
      }),
    ];

    expect(await getCodes({ steps })).toEqual([]);
    expect(
      await getCodes({
        steps,
        application: {
          applicationId: 'workspace-app',
          flatEventMetadataMaps: createEmptyFlatEntityMaps(),
          buildCode: jest
            .fn()
            .mockRejectedValue(
              new LogicFunctionException(
                'Unexpected end of file',
                LogicFunctionExceptionCode.LOGIC_FUNCTION_COMPILATION_FAILED,
              ),
            ),
        },
      }),
    ).toEqual(['CODE_STEP_COMPILATION_FAILED']);
  });

  it("asks for an account when the trigger listens to another app's connection event", async () => {
    const getAppEventCodes = (applicationId: string) =>
      getCodes({
        trigger: {
          name: 'Message received',
          type: WorkflowTriggerType.APP_EVENT,
          settings: { eventUniversalIdentifier: EVENT_ID, outputSchema: {} },
          nextStepIds: [STEP_ID],
        },
        steps: [createNoteStep],
        application: {
          applicationId,
          flatEventMetadataMaps: addFlatEntityToFlatEntityMapsOrThrow({
            flatEntity: {
              id: EVENT_ID,
              universalIdentifier: EVENT_ID,
              applicationId: 'slack-app',
              schema: {
                type: 'object',
                properties: {
                  connectedAccountId: { type: 'string', format: 'connection' },
                },
              },
            } as unknown as FlatEventMetadata,
            flatEntityMaps: createEmptyFlatEntityMaps(),
          }),
        },
      });

    expect(await getAppEventCodes('workspace-app')).toEqual([
      'MISSING_SETTING',
    ]);
    expect(await getAppEventCodes('slack-app')).toEqual([]);
  });
});
