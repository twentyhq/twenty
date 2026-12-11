import { z } from 'zod';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import {
  createMockCodeStep,
  createMockIfElseStep,
} from 'src/modules/workflow/workflow-executor/utils/create-mock-workflow-steps.util';
import { UpdateWorkflowVersionStepTool } from 'src/modules/workflow/workflow-tools/tools/update-workflow-version-step.tool';
import { buildWorkflowToolExecutor } from 'src/modules/workflow/workflow-tools/tools/__tests__/utils/build-workflow-tool-executor.util';

const CORE_WORKFLOW_VERSION_ID = 'b3b8a4f0-0000-4000-8000-000000000000';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
} as WorkspaceAuthContext;

const mockStep = createMockCodeStep('f47ac10b-58cc-4372-a567-0e02b2c3d479');

const buildTool = () => {
  const coreWorkflowVersionMutationService = {
    updateStep: jest.fn().mockResolvedValue(mockStep),
  };

  const tool = buildWorkflowToolExecutor({
    tool: new UpdateWorkflowVersionStepTool(
      coreWorkflowVersionMutationService as never,
    ),
    context: { workspaceId: 'workspace-id', authContext: AUTH_CONTEXT },
  });

  return { tool, coreWorkflowVersionMutationService };
};

const baseInput = {
  coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
  step: mockStep,
};

describe('UpdateWorkflowVersionStepTool', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('updates the step on the core version and returns the result', async () => {
    const { tool, coreWorkflowVersionMutationService } = buildTool();

    const result = await tool.execute(baseInput);

    expect(coreWorkflowVersionMutationService.updateStep).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
      step: mockStep,
    });
    expect(result).toMatchObject({ success: true, result: mockStep });
  });

  it('returns a failure when the update throws', async () => {
    const { tool, coreWorkflowVersionMutationService } = buildTool();

    coreWorkflowVersionMutationService.updateStep.mockRejectedValue(
      new Error('boom'),
    );

    const result = await tool.execute(baseInput);

    expect(result.success).toBe(false);
    expect(result.error).toBe('boom');
  });

  it('refuses an If/Else step without an else branch, updating nothing', async () => {
    const { tool, coreWorkflowVersionMutationService } = buildTool();

    const result = await tool.execute({
      ...baseInput,
      step: createMockIfElseStep('a1b2c3d4-0000-4000-8000-000000000002', [
        { id: 'if', filterGroupId: 'group-a', nextStepIds: [] },
        { id: 'else-if', filterGroupId: 'group-b', nextStepIds: [] },
      ]),
    });

    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        error: expect.stringContaining('must end with an else branch'),
      }),
    );
    expect(
      coreWorkflowVersionMutationService.updateStep,
    ).not.toHaveBeenCalled();
  });

  describe('input validation', () => {
    it('refuses fieldsToUpdate on an upsert record step, which writes its whole objectRecord', () => {
      const parsedInput = new UpdateWorkflowVersionStepTool(
        {} as never,
      ).inputSchema.safeParse({
        coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
        step: {
          id: 'a1b2c3d4-0000-4000-8000-000000000001',
          name: 'Create or update company',
          type: 'UPSERT_RECORD',
          valid: true,
          settings: {
            input: {
              objectName: 'company',
              objectRecord: { name: 'Acme', domainName: 'acme.com' },
              fieldsToUpdate: ['name'],
            },
            outputSchema: {},
            errorHandlingOptions: {
              retryOnFailure: { value: 0 },
              continueOnFailure: { value: false },
            },
          },
        },
      });

      expect(parsedInput.success).toBe(false);
      expect(z.prettifyError(parsedInput.error as z.ZodError)).toContain(
        'Unrecognized key: "fieldsToUpdate"',
      );
    });
  });
});
