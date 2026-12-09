import { Test } from '@nestjs/testing';

import { WorkflowActionType } from 'twenty-shared/workflow';

import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { LogicFunctionWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/logic-function.workflow-action';
import { type WorkflowLogicFunctionAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const LOGIC_FUNCTION_ID = 'logic-function-id';
const LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER = 'logic-function-universal-id';

const STEP: WorkflowLogicFunctionAction = {
  id: 'logic-function-step-id',
  name: 'Enrich IP',
  type: WorkflowActionType.LOGIC_FUNCTION,
  valid: true,
  nextStepIds: [],
  settings: {
    input: {
      logicFunctionId: LOGIC_FUNCTION_ID,
      logicFunctionInput: { ip: '{{trigger.ip}}' },
    },
    outputSchema: {},
    errorHandlingOptions: {
      continueOnFailure: { value: false },
      retryOnFailure: { value: 0 },
    },
  },
};

const runStepReturning = async (data: object | null) => {
  const testingModule = await Test.createTestingModule({
    providers: [
      LogicFunctionWorkflowAction,
      {
        provide: LogicFunctionExecutorService,
        useValue: {
          execute: jest.fn().mockResolvedValue({
            data,
            logs: '',
            duration: 1,
            status: LogicFunctionExecutionStatus.SUCCESS,
          }),
        },
      },
      {
        provide: WorkflowExecutionContextService,
        useValue: {
          getExecutionContext: jest.fn().mockResolvedValue({
            authContext: { type: 'application' },
            application: { id: 'application-id' },
          }),
          assertRunApplicationCanTriggerStepTargetOrThrow: jest.fn(),
        },
      },
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: {
          getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
            flatLogicFunctionMaps: {
              universalIdentifierById: {
                [LOGIC_FUNCTION_ID]: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
              },
              byUniversalIdentifier: {
                [LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER]: {
                  id: LOGIC_FUNCTION_ID,
                  name: 'enrich-ip',
                  applicationId: 'application-id',
                  workflowActionTriggerSettings: { label: 'Enrich IP' },
                },
              },
            },
          }),
        },
      },
    ],
  }).compile();

  return testingModule.get(LogicFunctionWorkflowAction).execute({
    currentStepId: STEP.id,
    steps: [STEP],
    context: { trigger: { ip: '62.67.195.0/24' } },
    runInfo: { workflowRunId: 'workflow-run-id', workspaceId: 'workspace-id' },
  });
};

describe('LogicFunctionWorkflowAction', () => {
  it('returns the function data as the step result', async () => {
    const data = { success: true, status: 'MATCHED' };

    expect(await runStepReturning(data)).toEqual({ result: data });
  });

  it('fails the step with the error the function reported', async () => {
    expect(
      await runStepReturning({
        success: false,
        status: 'ERROR',
        message: 'People Data Labs enrichment failed.',
        error: 'A valid IPv4 or IPv6 address is required.',
      }),
    ).toEqual({ error: 'A valid IPv4 or IPv6 address is required.' });
  });

  it('falls back to the reported message, then to a generic error', async () => {
    expect(
      await runStepReturning({ success: false, message: 'Enrichment failed.' }),
    ).toEqual({ error: 'Enrichment failed.' });

    expect(await runStepReturning({ success: false, errored: 2 })).toEqual({
      error: 'Logic function "enrich-ip" reported a failure',
    });
  });
});
