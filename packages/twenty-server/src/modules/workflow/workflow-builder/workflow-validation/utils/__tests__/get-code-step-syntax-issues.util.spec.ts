import { WorkflowActionType } from 'twenty-shared/workflow';

import { getCodeStepSyntaxIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-code-step-syntax-issues.util';
import { type WorkflowCodeAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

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

describe('getCodeStepSyntaxIssues', () => {
  it('should accept TypeScript source that compiles', async () => {
    expect(
      await getCodeStepSyntaxIssues(
        buildStep({
          code: 'export const main = async (params: { createdAt: string }) => {\n  return { dueAt: params.createdAt };\n};\n',
        }),
      ),
    ).toEqual([]);
  });

  it('should report source that does not compile, with where it breaks', async () => {
    expect(
      await getCodeStepSyntaxIssues(
        buildStep({
          code: 'export const main = async (params: { createdAt: string }) => {\n  return { dueAt: params.createdAt };\n',
        }),
      ),
    ).toEqual([
      expect.objectContaining({
        code: 'CODE_STEP_SYNTAX_ERROR',
        stepId: 'step-1',
        message: expect.stringContaining(
          'Step "Compute due date" has code that does not compile: line 3:0: Unexpected end of file',
        ),
      }),
    ]);
  });

  it('should skip a legacy step whose source lives in a logic function', async () => {
    expect(
      await getCodeStepSyntaxIssues(
        buildStep({ logicFunctionId: 'function-1' }),
      ),
    ).toEqual([]);
  });
});
