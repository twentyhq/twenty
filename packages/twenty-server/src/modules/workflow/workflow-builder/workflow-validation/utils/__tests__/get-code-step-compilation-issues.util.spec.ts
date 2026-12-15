import { WorkflowActionType } from 'twenty-shared/workflow';

import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { getCodeStepCompilationIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-code-step-compilation-issues.util';
import { type WorkflowCodeAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const SOURCE =
  'export const main = async (params: { createdAt: string }) => {\n  return { dueAt: params.createdAt };\n};\n';

const buildStep = (
  input: Partial<WorkflowCodeAction['settings']['input']>,
): WorkflowCodeAction => ({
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
    input: { logicFunctionInput: {}, ...input },
  },
});

const failingTranspile = (error: Error) => jest.fn().mockRejectedValue(error);

describe('getCodeStepCompilationIssues', () => {
  it('should build the step source and accept it when the build succeeds', async () => {
    const transpile = jest.fn().mockResolvedValue({ builtCode: '' });

    expect(
      await getCodeStepCompilationIssues({
        step: buildStep({ code: SOURCE }),
        transpile,
      }),
    ).toEqual([]);
    expect(transpile).toHaveBeenCalledWith(SOURCE);
  });

  it('should report the build error when the source does not compile', async () => {
    expect(
      await getCodeStepCompilationIssues({
        step: buildStep({ code: SOURCE }),
        transpile: failingTranspile(
          new LogicFunctionException(
            'Function code compilation failed: Build failed with 1 error: index.ts:3:0: ERROR: Unexpected end of file',
            LogicFunctionExceptionCode.LOGIC_FUNCTION_COMPILATION_FAILED,
          ),
        ),
      }),
    ).toEqual([
      {
        severity: 'error',
        code: 'CODE_STEP_COMPILATION_FAILED',
        stepId: 'step-1',
        message:
          'Step "Compute due date" has code that does not compile: Function code compilation failed: Build failed with 1 error: index.ts:3:0: ERROR: Unexpected end of file',
      },
    ]);
  });

  it('should not report an issue when the build cannot run', async () => {
    expect(
      await getCodeStepCompilationIssues({
        step: buildStep({ code: SOURCE }),
        transpile: failingTranspile(
          new LogicFunctionException(
            'Logic function transpilation is disabled.',
            LogicFunctionExceptionCode.LOGIC_FUNCTION_DISABLED,
          ),
        ),
      }),
    ).toEqual([]);
  });

  it('should rethrow an error that does not come from the build', async () => {
    await expect(
      getCodeStepCompilationIssues({
        step: buildStep({ code: SOURCE }),
        transpile: failingTranspile(new Error('connection reset')),
      }),
    ).rejects.toThrow('connection reset');
  });

  it('should skip a legacy step whose source lives in a logic function', async () => {
    const transpile = jest.fn();

    expect(
      await getCodeStepCompilationIssues({
        step: buildStep({ logicFunctionId: 'function-1' }),
        transpile,
      }),
    ).toEqual([]);
    expect(transpile).not.toHaveBeenCalled();
  });
});
