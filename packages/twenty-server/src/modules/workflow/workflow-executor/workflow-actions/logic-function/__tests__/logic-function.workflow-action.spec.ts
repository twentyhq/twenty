import { Test } from '@nestjs/testing';

import { WorkflowActionType } from 'twenty-shared/workflow';

import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionFilesInputService } from 'src/engine/core-modules/logic-function/logic-function-files-input/services/logic-function-files-input.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { LogicFunctionWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/logic-function.workflow-action';
import { type WorkflowLogicFunctionAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const LOGIC_FUNCTION = {
  id: 'logic-function-id',
  universalIdentifier: 'logic-function-universal-identifier',
  name: 'enrich',
  applicationId: 'application-id',
  workflowActionTriggerSettings: { inputSchema: {} },
};

const RUN_AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
  user: { id: 'user-id' },
  userWorkspaceId: 'user-workspace-id',
};

const STEP: WorkflowLogicFunctionAction = {
  id: 'step-id',
  name: 'Enrich',
  type: WorkflowActionType.LOGIC_FUNCTION,
  valid: true,
  nextStepIds: [],
  settings: {
    input: {
      logicFunctionId: LOGIC_FUNCTION.id,
      logicFunctionInput: { domain: '{{trigger.domain}}' },
    },
    outputSchema: {},
    errorHandlingOptions: {
      continueOnFailure: { value: false },
      retryOnFailure: { value: 0 },
    },
  },
};

const buildAction = async () => {
  const execute = jest.fn().mockResolvedValue({
    data: { enriched: true },
    logs: '',
    duration: 1,
    billedDurationMs: 1,
    status: LogicFunctionExecutionStatus.SUCCESS,
  });

  const testingModule = await Test.createTestingModule({
    providers: [
      LogicFunctionWorkflowAction,
      { provide: LogicFunctionExecutorService, useValue: { execute } },
      {
        provide: WorkflowExecutionContextService,
        useValue: {
          getExecutionContext: jest.fn().mockResolvedValue({
            authContext: RUN_AUTH_CONTEXT,
            application: { id: 'application-id', name: 'Enrichment' },
          }),
          assertRunApplicationCanTriggerStepTargetOrThrow: jest.fn(),
        },
      },
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: {
          getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
            flatLogicFunctionMaps: {
              byUniversalIdentifier: {
                [LOGIC_FUNCTION.universalIdentifier]: LOGIC_FUNCTION,
              },
              universalIdentifierById: {
                [LOGIC_FUNCTION.id]: LOGIC_FUNCTION.universalIdentifier,
              },
            },
          }),
        },
      },
      {
        provide: LogicFunctionFilesInputService,
        useValue: {
          resolveFilesInputs: jest
            .fn()
            .mockImplementation(async ({ input }) => input),
        },
      },
    ],
  }).compile();

  return { action: testingModule.get(LogicFunctionWorkflowAction), execute };
};

const runStep = (action: LogicFunctionWorkflowAction) =>
  action.execute({
    currentStepId: STEP.id,
    steps: [STEP],
    context: { trigger: { domain: 'acme.com' } },
    runInfo: { workflowRunId: 'workflow-run-id', workspaceId: 'workspace-id' },
  });

describe('LogicFunctionWorkflowAction', () => {
  it('runs the function as whoever the run acts as, so the executor checks them', async () => {
    const { action, execute } = await buildAction();

    const output = await runStep(action);

    expect(execute).toHaveBeenCalledWith({
      logicFunctionId: LOGIC_FUNCTION.id,
      workspaceId: 'workspace-id',
      payload: { domain: 'acme.com' },
      authContext: RUN_AUTH_CONTEXT,
    });
    expect(output).toEqual({ result: { enriched: true } });
  });
});
