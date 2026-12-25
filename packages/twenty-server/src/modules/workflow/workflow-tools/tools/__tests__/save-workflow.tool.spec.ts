import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
  WorkflowActionType,
} from 'twenty-shared/workflow';

import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { createMockIfElseStep } from 'src/modules/workflow/workflow-executor/utils/create-mock-workflow-steps.util';
import { type WorkflowAiAgentActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/ai-agent/types/workflow-ai-agent-action-input.type';
import { type WorkflowCodeActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/code/types/workflow-code-action-input.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { SaveWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/save-workflow.tool';
import { buildWorkflowToolExecutor } from 'src/modules/workflow/workflow-tools/tools/__tests__/utils/build-workflow-tool-executor.util';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const CORE_WORKFLOW_ID = 'b3b8a4f0-0000-4000-8000-000000000001';
const CORE_WORKFLOW_VERSION_ID = 'b3b8a4f0-0000-4000-8000-000000000002';
const WORKSPACE_WORKFLOW_ID = 'b3b8a4f0-0000-4000-8000-000000000003';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: {
    id: 'workspace-id',
    workspaceCustomApplicationId: 'custom-application-id',
  },
} as WorkspaceAuthContext;
const STEP_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const DRAFT_VERSION_ID = 'b3b8a4f0-0000-4000-8000-000000000004';

const trigger: WorkflowTrigger = {
  name: 'Manual Trigger',
  type: WorkflowTriggerType.MANUAL,
  settings: { outputSchema: {} },
  nextStepIds: [],
};

const baseStep = {
  id: STEP_ID,
  name: 'Step',
  valid: true,
  nextStepIds: [],
};

const baseSettings = {
  outputSchema: {},
  errorHandlingOptions: {
    continueOnFailure: { value: false },
    retryOnFailure: { value: 0 },
  },
};

const sendEmailStep: WorkflowAction = {
  ...baseStep,
  type: WorkflowActionType.SEND_EMAIL,
  settings: {
    ...baseSettings,
    input: {
      connectedAccountId: 'connected-account-id',
      recipients: { to: 'person@example.com' },
    },
  },
};

const buildCodeStep = (input: WorkflowCodeActionInput): WorkflowAction => ({
  ...baseStep,
  type: WorkflowActionType.CODE,
  settings: { ...baseSettings, input },
});

const buildAiAgentStep = (
  input: WorkflowAiAgentActionInput = {},
): WorkflowAction => ({
  ...baseStep,
  type: WorkflowActionType.AI_AGENT,
  settings: { ...baseSettings, input },
});

const edges = [{ source: 'trigger', target: STEP_ID }];

const BLOCKING_ISSUE: WorkflowValidationIssue = {
  severity: 'error',
  code: 'DANGLING_REFERENCE',
  message: 'Step references an unknown step',
  stepId: STEP_ID,
};

const NON_BLOCKING_ISSUE: WorkflowValidationIssue = {
  severity: 'error',
  code: 'VARIABLE_PATH_NOT_FOUND',
  message: 'The path "compnyId" was not found in the output of step "trigger"',
  stepId: STEP_ID,
  path: 'trigger.compnyId',
  hint: 'Did you mean "{{trigger.companyId}}"?',
  suggestions: ['trigger.companyId'],
  availablePaths: ['trigger.companyId'],
};

const buildTool = () => {
  const coreWorkflowMutationService = {
    createWorkflowWithContent: jest.fn().mockResolvedValue({
      coreWorkflow: {
        id: CORE_WORKFLOW_ID,
        workspaceWorkflowId: WORKSPACE_WORKFLOW_ID,
      },
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    }),
    updateWorkflow: jest.fn().mockResolvedValue(undefined),
  };
  const coreWorkflowLifecycleService = {
    validateCoreWorkflowVersion: jest.fn().mockResolvedValue([]),
    activateCoreWorkflowVersion: jest.fn().mockResolvedValue(true),
  };
  const coreWorkflowListService = {
    findOneById: jest.fn().mockResolvedValue({ name: 'My workflow' }),
  };
  const coreWorkflowVersionListService = {
    findManyByCoreWorkflowId: jest
      .fn<Promise<({ id: string } & Record<string, unknown>)[]>, []>()
      .mockResolvedValue([]),
    findOneByCoreWorkflowVersionId: jest.fn(),
  };

  coreWorkflowVersionListService.findOneByCoreWorkflowVersionId.mockImplementation(
    async ({ coreWorkflowVersionId }: { coreWorkflowVersionId: string }) =>
      (await coreWorkflowVersionListService.findManyByCoreWorkflowId()).find(
        ({ id }) => id === coreWorkflowVersionId,
      ) ?? {
        id: coreWorkflowVersionId,
        trigger,
        steps: [sendEmailStep],
      },
  );
  const coreWorkflowVersionMutationService = {
    createDraftFromCoreWorkflowVersion: jest
      .fn()
      .mockResolvedValue({ id: DRAFT_VERSION_ID }),
  };
  const coreWorkflowVersionWriteService = {
    getValidatedDraftCoreWorkflowVersion: jest.fn().mockResolvedValue({
      coreWorkflowVersion: { triggers: null, steps: null },
    }),
    writeContent: jest.fn().mockResolvedValue(undefined),
  };
  const workflowAiAgentStepAgentService = {
    findAgentRunnableByNewStepOrThrow: jest.fn(),
  };
  const workflowVersionStepOperationsService = {
    assertActionTypeEnabled: jest.fn().mockResolvedValue(undefined),
  };
  const workflowSchemaService = {
    computeStepOutputSchemaIfObjectExists: jest.fn().mockResolvedValue({}),
    enrichStepsOutputSchema: jest
      .fn()
      .mockImplementation(async ({ steps }) => steps),
    fillNonPersistedOutputSchemas: jest
      .fn()
      .mockImplementation(async ({ trigger, steps }) => ({ trigger, steps })),
  };
  const workflowVersionValidationService = {
    validate: jest.fn().mockResolvedValue([]),
  };
  const tool = buildWorkflowToolExecutor({
    tool: new SaveWorkflowTool(
      coreWorkflowMutationService as never,
      coreWorkflowLifecycleService as never,
      coreWorkflowListService as never,
      coreWorkflowVersionListService as never,
      coreWorkflowVersionMutationService as never,
      coreWorkflowVersionWriteService as never,
      workflowAiAgentStepAgentService as never,
      workflowVersionStepOperationsService as never,
      workflowSchemaService as never,
      workflowVersionValidationService as never,
    ),
    context: {
      workspaceId: 'workspace-id',
      userWorkspaceId: 'user-workspace-id',
      authContext: AUTH_CONTEXT,
    },
  });

  return {
    tool,
    coreWorkflowMutationService,
    coreWorkflowLifecycleService,
    coreWorkflowListService,
    coreWorkflowVersionListService,
    coreWorkflowVersionMutationService,
    coreWorkflowVersionWriteService,
    workflowAiAgentStepAgentService,
    workflowSchemaService,
    workflowVersionValidationService,
  };
};

type ToolInput = {
  coreWorkflowId?: string;
  name?: string;
  trigger: WorkflowTrigger;
  steps: WorkflowAction[];
  edges?: { source: string; target: string }[];
  activate?: boolean;
  dryRun?: boolean;
};

const buildInput = (overrides: Partial<ToolInput> = {}): ToolInput => ({
  name: 'My workflow',
  trigger,
  steps: [sendEmailStep],
  edges,
  ...overrides,
});

describe('SaveWorkflowTool', () => {
  it('creates the workflow with its whole content in one server call', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    const result = await tool.execute(buildInput());

    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).toHaveBeenCalledTimes(1);
    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: 'workspace-id',
        authContext: AUTH_CONTEXT,
        name: 'My workflow',
        trigger: expect.objectContaining({ nextStepIds: [STEP_ID] }),
        steps: [expect.objectContaining({ id: STEP_ID })],
        edges: [],
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({
        success: true,
        result: expect.objectContaining({
          coreWorkflowId: CORE_WORKFLOW_ID,
          coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
          stepIds: [STEP_ID],
        }),
      }),
    );
  });

  it('reports that nothing was saved when the creation fails', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    coreWorkflowMutationService.createWorkflowWithContent.mockRejectedValue(
      new Error("Target step 'unknown' not found"),
    );

    const result = await tool.execute(buildInput());

    expect(result).toEqual({
      success: false,
      error: "Target step 'unknown' not found",
      message: expect.stringContaining('nothing was saved'),
    });
  });

  it('refuses CODE steps without inline code, creating nothing', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    const result = await tool.execute(
      buildInput({
        steps: [
          buildCodeStep({ logicFunctionId: STEP_ID, logicFunctionInput: {} }),
        ],
      }),
    );

    expect(result.success).toBe(false);
    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).not.toHaveBeenCalled();
  });

  it('refuses CODE steps with empty inline code, creating nothing', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    const result = await tool.execute(
      buildInput({
        steps: [buildCodeStep({ code: '', logicFunctionInput: {} })],
      }),
    );

    expect(result.success).toBe(false);
    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).not.toHaveBeenCalled();
  });

  it('refuses an If/Else step without an else branch, creating nothing', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    const result = await tool.execute(
      buildInput({
        steps: [
          createMockIfElseStep(STEP_ID, [
            { id: 'if', filterGroupId: 'group-a', nextStepIds: [] },
            { id: 'else-if', filterGroupId: 'group-b', nextStepIds: [] },
          ]),
        ],
      }),
    );

    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('must end with an else branch'),
      }),
    );
    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).not.toHaveBeenCalled();
  });

  it('creates CODE steps carrying their source inline', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();
    const code = 'export const main = async () => ({});';

    const result = await tool.execute(
      buildInput({
        steps: [buildCodeStep({ code, logicFunctionInput: {} })],
      }),
    );

    expect(result.success).toBe(true);
    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        steps: [
          expect.objectContaining({
            type: 'CODE',
            settings: expect.objectContaining({
              input: expect.objectContaining({ code }),
            }),
          }),
        ],
      }),
    );
  });

  it('creates AI_AGENT steps, which need no agent', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    const result = await tool.execute(
      buildInput({ steps: [buildAiAgentStep()] }),
    );

    expect(result.success).toBe(true);
    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).toHaveBeenCalled();
  });

  it("refuses an AI_AGENT step running another step's hidden agent", async () => {
    const {
      tool,
      coreWorkflowMutationService,
      workflowAiAgentStepAgentService,
    } = buildTool();

    workflowAiAgentStepAgentService.findAgentRunnableByNewStepOrThrow.mockRejectedValue(
      new WorkflowVersionStepException(
        'Agent "Hidden step agent" is archived or belongs to another workflow step',
        WorkflowVersionStepExceptionCode.INVALID_REQUEST,
      ),
    );

    const result = await tool.execute(
      buildInput({
        steps: [buildAiAgentStep({ agentId: 'hidden-agent-id' })],
      }),
    );

    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        error: expect.stringContaining('belongs to another workflow step'),
      }),
    );
    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).not.toHaveBeenCalled();
  });

  describe('workflow output schemas', () => {
    const largeSchema = {
      description: { isLeaf: true as const, value: '字'.repeat(10_000) },
    };
    const largeStep = {
      ...sendEmailStep,
      settings: { ...sendEmailStep.settings, outputSchema: largeSchema },
    };

    it('keeps small schemas on save and complete schemas on dry runs', async () => {
      const { tool } = buildTool();

      const saved = await tool.execute(buildInput());
      const preview = await tool.execute(
        buildInput({ dryRun: true, steps: [largeStep] }),
      );

      expect(saved.result).toHaveProperty(['outputSchemas', STEP_ID]);
      expect(preview.result).toHaveProperty(
        ['outputSchemas', STEP_ID],
        largeSchema,
      );
    });

    it('recovers the derived trigger and step schemas without saving again', async () => {
      const {
        tool,
        workflowSchemaService,
        coreWorkflowVersionListService,
        coreWorkflowMutationService,
        coreWorkflowVersionWriteService,
        coreWorkflowLifecycleService,
      } = buildTool();

      workflowSchemaService.computeStepOutputSchemaIfObjectExists.mockResolvedValue(
        largeSchema,
      );
      coreWorkflowVersionListService.findManyByCoreWorkflowId.mockResolvedValue(
        [
          {
            id: CORE_WORKFLOW_VERSION_ID,
            status: CoreWorkflowVersionStatus.DRAFT,
            trigger,
            steps: [sendEmailStep],
          },
        ],
      );

      const saved = await tool.execute(buildInput());
      const preview = await tool.execute(
        buildInput({ coreWorkflowId: CORE_WORKFLOW_ID, dryRun: true }),
      );

      expect(saved.result).toHaveProperty('outputSchemasOmitted', true);
      expect(preview.result).toMatchObject({
        outputSchemas: { [TRIGGER_STEP_ID]: largeSchema, [STEP_ID]: {} },
      });
      expect(
        coreWorkflowMutationService.createWorkflowWithContent,
      ).toHaveBeenCalledTimes(1);
      expect(
        coreWorkflowVersionWriteService.writeContent,
      ).not.toHaveBeenCalled();
      expect(
        coreWorkflowLifecycleService.activateCoreWorkflowVersion,
      ).not.toHaveBeenCalled();
    });

    it.each([true, false])(
      'keeps the complete save receipt with oversized schemas (activation succeeds: %s)',
      async (activated) => {
        const {
          tool,
          coreWorkflowLifecycleService,
          coreWorkflowVersionListService,
        } = buildTool();

        coreWorkflowVersionListService.findOneByCoreWorkflowVersionId.mockResolvedValue(
          {
            id: CORE_WORKFLOW_VERSION_ID,
            trigger,
            steps: [largeStep],
          },
        );

        if (!activated) {
          coreWorkflowLifecycleService.activateCoreWorkflowVersion.mockRejectedValue(
            new Error('Activation failed'),
          );
        }

        const output = await tool.execute(buildInput({ activate: true }));

        expect(output.success).toBe(activated);
        expect(output.result).toMatchObject({
          coreWorkflowId: CORE_WORKFLOW_ID,
          coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
          status: activated
            ? CoreWorkflowVersionStatus.ACTIVE
            : CoreWorkflowVersionStatus.DRAFT,
          stepIds: [STEP_ID],
          issues: [],
          outputSchemasOmitted: true,
        });
        expect(output.result).not.toHaveProperty('outputSchemas');

        if (!activated) {
          expect(output.error).toBe('Activation failed');
        }
      },
    );
  });

  it('activates the created version when asked to', async () => {
    const { tool, coreWorkflowLifecycleService } = buildTool();

    const result = await tool.execute(buildInput({ activate: true }));

    expect(
      coreWorkflowLifecycleService.activateCoreWorkflowVersion,
    ).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
    });
    expect(result.success).toBe(true);
  });

  it('returns the created draft ids when the activation fails', async () => {
    const { tool, coreWorkflowLifecycleService } = buildTool();

    coreWorkflowLifecycleService.activateCoreWorkflowVersion.mockRejectedValue(
      new Error('The workflow has no steps.'),
    );

    const result = await tool.execute(buildInput({ activate: true }));

    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('Do not create it again'),
        result: expect.objectContaining({
          coreWorkflowId: CORE_WORKFLOW_ID,
          coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
        }),
      }),
    );
  });

  it('keeps oversized validation errors and refuses activation', async () => {
    const { tool, coreWorkflowLifecycleService } = buildTool();

    const issue = {
      ...BLOCKING_ISSUE,
      message: 'Invalid input. '.repeat(2_000),
    };

    coreWorkflowLifecycleService.validateCoreWorkflowVersion.mockResolvedValue([
      issue,
    ]);

    const result = await tool.execute(buildInput({ activate: true }));

    expect(
      coreWorkflowLifecycleService.activateCoreWorkflowVersion,
    ).not.toHaveBeenCalled();
    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        result: expect.objectContaining({
          status: CoreWorkflowVersionStatus.DRAFT,
          outputSchemasOmitted: true,
          issues: [
            { code: issue.code, message: issue.message, stepId: STEP_ID },
          ],
        }),
      }),
    );
  });

  it('activates a version that only has warnings, returning how to fix them', async () => {
    const { tool, coreWorkflowLifecycleService } = buildTool();
    const { severity: _severity, ...expectedWarning } = NON_BLOCKING_ISSUE;

    coreWorkflowLifecycleService.validateCoreWorkflowVersion.mockResolvedValue([
      NON_BLOCKING_ISSUE,
    ]);

    const result = await tool.execute(buildInput({ activate: true }));

    expect(
      coreWorkflowLifecycleService.activateCoreWorkflowVersion,
    ).toHaveBeenCalledTimes(1);
    expect(result).toEqual(
      expect.objectContaining({
        success: true,
        result: expect.objectContaining({
          status: CoreWorkflowVersionStatus.ACTIVE,
          issues: [],
          warnings: [expectedWarning],
        }),
      }),
    );
  });

  it('returns the issues of a refused save', async () => {
    const { tool, coreWorkflowMutationService } = buildTool();

    coreWorkflowMutationService.createWorkflowWithContent.mockRejectedValue(
      new WorkflowVersionValidationException(
        WorkflowVersionValidationExceptionCode.MALFORMED_WORKFLOW_VERSION,
        [BLOCKING_ISSUE],
      ),
    );

    const result = await tool.execute(buildInput());

    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('nothing was saved'),
        result: {
          issues: [
            expect.objectContaining({
              code: BLOCKING_ISSUE.code,
              stepId: STEP_ID,
            }),
          ],
          warnings: [],
        },
      }),
    );
  });

  it('saves nothing on a dry run and returns the issues', async () => {
    const {
      tool,
      coreWorkflowMutationService,
      workflowVersionValidationService,
    } = buildTool();

    const result = await tool.execute(buildInput({ dryRun: true }));

    expect(workflowVersionValidationService.validate).toHaveBeenCalledTimes(1);
    expect(workflowVersionValidationService.validate).toHaveBeenCalledWith(
      expect.objectContaining({ applicationId: 'custom-application-id' }),
    );
    expect(
      coreWorkflowMutationService.createWorkflowWithContent,
    ).not.toHaveBeenCalled();
    expect(result).toEqual(
      expect.objectContaining({
        success: true,
        result: expect.objectContaining({ issues: [], warnings: [] }),
      }),
    );
  });

  it('checks a dry run of an existing workflow against its own application', async () => {
    const {
      tool,
      coreWorkflowListService,
      coreWorkflowVersionListService,
      workflowVersionValidationService,
    } = buildTool();

    coreWorkflowListService.findOneById.mockResolvedValue({
      name: 'My workflow',
      applicationId: 'app-application-id',
    });
    coreWorkflowVersionListService.findManyByCoreWorkflowId.mockResolvedValue([
      {
        id: CORE_WORKFLOW_VERSION_ID,
        status: CoreWorkflowVersionStatus.DRAFT,
        trigger,
        steps: [sendEmailStep],
      },
    ]);

    await tool.execute(
      buildInput({
        coreWorkflowId: CORE_WORKFLOW_ID,
        name: undefined,
        dryRun: true,
      }),
    );

    expect(workflowVersionValidationService.validate).toHaveBeenCalledWith(
      expect.objectContaining({ applicationId: 'app-application-id' }),
    );
  });

  it('writes the graph into the existing draft of a workflow', async () => {
    const {
      tool,
      coreWorkflowVersionListService,
      coreWorkflowVersionMutationService,
      coreWorkflowVersionWriteService,
    } = buildTool();

    coreWorkflowVersionListService.findManyByCoreWorkflowId.mockResolvedValue([
      {
        id: CORE_WORKFLOW_VERSION_ID,
        status: CoreWorkflowVersionStatus.DRAFT,
        trigger,
        steps: [{ ...sendEmailStep, position: { x: 10, y: 20 } }],
      },
    ]);

    const result = await tool.execute(
      buildInput({ coreWorkflowId: CORE_WORKFLOW_ID, name: undefined }),
    );

    expect(result.success).toBe(true);
    expect(
      coreWorkflowVersionMutationService.createDraftFromCoreWorkflowVersion,
    ).not.toHaveBeenCalled();
    expect(coreWorkflowVersionWriteService.writeContent).toHaveBeenCalledWith(
      expect.objectContaining({
        coreWorkflowVersionId: CORE_WORKFLOW_VERSION_ID,
        steps: [
          expect.objectContaining({
            id: STEP_ID,
            position: { x: 10, y: 20 },
          }),
        ],
      }),
    );
  });

  it('saves into a new draft when the workflow has none, leaving the active version running', async () => {
    const {
      tool,
      coreWorkflowVersionListService,
      coreWorkflowVersionMutationService,
      coreWorkflowVersionWriteService,
    } = buildTool();

    coreWorkflowVersionListService.findManyByCoreWorkflowId.mockResolvedValue([
      {
        id: CORE_WORKFLOW_VERSION_ID,
        status: CoreWorkflowVersionStatus.ACTIVE,
        trigger,
        steps: [sendEmailStep],
      },
    ]);

    const result = await tool.execute(
      buildInput({ coreWorkflowId: CORE_WORKFLOW_ID, name: undefined }),
    );

    expect(result.success).toBe(true);
    expect(
      coreWorkflowVersionMutationService.createDraftFromCoreWorkflowVersion,
    ).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      coreWorkflowId: CORE_WORKFLOW_ID,
      coreWorkflowVersionIdToCopy: CORE_WORKFLOW_VERSION_ID,
    });
    expect(coreWorkflowVersionWriteService.writeContent).toHaveBeenCalledWith(
      expect.objectContaining({ coreWorkflowVersionId: DRAFT_VERSION_ID }),
    );
  });

  it('lets an existing CODE step keep its stored function', async () => {
    const { tool, coreWorkflowVersionListService } = buildTool();
    const existingCodeStep = buildCodeStep({
      logicFunctionId: 'logic-function-id',
      logicFunctionInput: {},
    });

    coreWorkflowVersionListService.findManyByCoreWorkflowId.mockResolvedValue([
      {
        id: CORE_WORKFLOW_VERSION_ID,
        status: CoreWorkflowVersionStatus.DRAFT,
        trigger,
        steps: [existingCodeStep],
      },
    ]);

    const result = await tool.execute(
      buildInput({
        coreWorkflowId: CORE_WORKFLOW_ID,
        name: undefined,
        steps: [existingCodeStep],
      }),
    );

    expect(result.success).toBe(true);
  });
});
