import { WorkflowActionType } from 'twenty-shared/workflow';

import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LOGIC_FUNCTION_RUNTIME } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowVersionValidationException } from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { WorkflowVersionValidationWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-validation/workflow-version-validation.workspace-service';
import { type WorkflowCodeAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const SOURCE =
  'export const main = async (params: { createdAt: string }) => {\n  return { dueAt: params.createdAt };\n';

const TRIGGER = {
  name: 'Manual Trigger',
  type: 'MANUAL',
  settings: { outputSchema: {} },
  nextStepIds: ['step-1'],
} as unknown as WorkflowTrigger;

const CODE_STEP: WorkflowCodeAction = {
  id: 'step-1',
  name: 'Compute due date',
  type: WorkflowActionType.CODE,
  valid: true,
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
    input: { code: SOURCE, logicFunctionInput: {} },
  },
};

const buildService = (transpile: jest.Mock) =>
  new WorkflowVersionValidationWorkspaceService(
    {} as WorkflowMetadataReadService,
    { transpile } as unknown as LogicFunctionExecutorService,
  );

const catchError = async (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => error,
  );

describe('WorkflowVersionValidationWorkspaceService', () => {
  it('should build each code step with the params the code step runner uses', async () => {
    const transpile = jest.fn().mockResolvedValue({ builtCode: '' });

    await catchError(
      buildService(transpile).assertWorkflowVersionIsActivableOrThrow({
        workspaceId: 'workspace-1',
        trigger: TRIGGER,
        steps: [CODE_STEP],
      }),
    );

    expect(transpile).toHaveBeenCalledWith({
      targetRuntime: LOGIC_FUNCTION_RUNTIME,
      sourceCode: SOURCE,
      sourceFileName: 'index.ts',
      builtFileName: 'index.mjs',
    });
  });

  it('should refuse activation when a code step does not compile', async () => {
    const transpile = jest
      .fn()
      .mockRejectedValue(
        new LogicFunctionException(
          'Function code compilation failed: Build failed with 1 error: index.ts:3:0: ERROR: Unexpected end of file',
          LogicFunctionExceptionCode.LOGIC_FUNCTION_COMPILATION_FAILED,
        ),
      );

    const error = await catchError(
      buildService(transpile).assertWorkflowVersionIsActivableOrThrow({
        workspaceId: 'workspace-1',
        trigger: TRIGGER,
        steps: [CODE_STEP],
      }),
    );

    expect(error).toBeInstanceOf(WorkflowVersionValidationException);
    expect((error as WorkflowVersionValidationException).issues).toContainEqual(
      expect.objectContaining({
        code: 'CODE_STEP_COMPILATION_FAILED',
        stepId: 'step-1',
      }),
    );
  });

  it('should not report a compilation issue when the build cannot run', async () => {
    const transpile = jest
      .fn()
      .mockRejectedValue(
        new LogicFunctionException(
          'Logic function transpilation is disabled.',
          LogicFunctionExceptionCode.LOGIC_FUNCTION_DISABLED,
        ),
      );

    const error = await catchError(
      buildService(transpile).assertWorkflowVersionIsActivableOrThrow({
        workspaceId: 'workspace-1',
        trigger: TRIGGER,
        steps: [CODE_STEP],
      }),
    );

    const issues =
      error instanceof WorkflowVersionValidationException ? error.issues : [];

    expect(issues).not.toContainEqual(
      expect.objectContaining({ code: 'CODE_STEP_COMPILATION_FAILED' }),
    );
  });
});
