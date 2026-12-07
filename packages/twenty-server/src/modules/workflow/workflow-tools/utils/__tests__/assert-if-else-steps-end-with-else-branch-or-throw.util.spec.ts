import { WorkflowVersionStepExceptionCode } from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import {
  createMockCodeStep,
  createMockIfElseStep,
} from 'src/modules/workflow/workflow-executor/utils/create-mock-workflow-steps.util';
import { assertIfElseStepsEndWithElseBranchOrThrow } from 'src/modules/workflow/workflow-tools/utils/assert-if-else-steps-end-with-else-branch-or-throw.util';

describe('assertIfElseStepsEndWithElseBranchOrThrow', () => {
  it('should throw when every branch of an If/Else has a condition', () => {
    const ifElseStep = createMockIfElseStep('if-else', [
      { id: 'if', filterGroupId: 'group-a', nextStepIds: ['step-a'] },
      { id: 'else-if', filterGroupId: 'group-b', nextStepIds: ['step-b'] },
    ]);

    expect(() =>
      assertIfElseStepsEndWithElseBranchOrThrow([ifElseStep]),
    ).toThrow(
      expect.objectContaining({
        code: WorkflowVersionStepExceptionCode.INVALID_REQUEST,
        message: expect.stringContaining('Step if-else'),
      }),
    );
  });

  it('should throw when the else branch is not the last branch', () => {
    const ifElseStep = createMockIfElseStep('if-else', [
      { id: 'else', nextStepIds: ['step-a'] },
      { id: 'if', filterGroupId: 'group-a', nextStepIds: ['step-b'] },
    ]);

    expect(() =>
      assertIfElseStepsEndWithElseBranchOrThrow([ifElseStep]),
    ).toThrow();
  });

  it('should throw when an If/Else has no branches', () => {
    const ifElseStep = createMockIfElseStep('if-else', []);

    expect(() =>
      assertIfElseStepsEndWithElseBranchOrThrow([ifElseStep]),
    ).toThrow();
  });

  it('should accept steps whose If/Else ends with an else branch', () => {
    const ifElseStep = createMockIfElseStep('if-else', [
      { id: 'if', filterGroupId: 'group-a', nextStepIds: ['step-a'] },
      { id: 'else-if', filterGroupId: 'group-b', nextStepIds: ['step-b'] },
      { id: 'else', nextStepIds: ['step-c'] },
    ]);

    expect(() =>
      assertIfElseStepsEndWithElseBranchOrThrow([
        createMockCodeStep('code'),
        ifElseStep,
      ]),
    ).not.toThrow();
  });
});
