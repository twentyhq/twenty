import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { GetWorkflowTool } from 'src/modules/workflow/workflow-tools/tools/get-workflow.tool';
import { buildWorkflowToolExecutor } from 'src/modules/workflow/workflow-tools/tools/__tests__/utils/build-workflow-tool-executor.util';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const CORE_WORKFLOW_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';
const DRAFT_VERSION_ID = '20202020-dddd-4d02-bf25-6aeccf7ea419';
const ACTIVE_VERSION_ID = '20202020-eeee-4d02-bf25-6aeccf7ea419';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as WorkspaceAuthContext;

const BLOCKING_ISSUE: WorkflowValidationIssue = {
  severity: 'error',
  code: 'NO_STEPS',
  message: 'The workflow has no steps',
};

const NON_BLOCKING_ISSUE: WorkflowValidationIssue = {
  severity: 'error',
  code: 'UNREACHABLE_STEP',
  message: 'Step "Orphan" is not reachable from the trigger',
  stepId: 'orphan-step-id',
};

const buildVersion = (id: string, status: CoreWorkflowVersionStatus) => ({
  id,
  coreWorkflowId: CORE_WORKFLOW_ID,
  label: id === DRAFT_VERSION_ID ? 'v2' : 'v1',
  status,
  trigger: null,
  steps: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const VERSIONS = [
  buildVersion(ACTIVE_VERSION_ID, CoreWorkflowVersionStatus.ACTIVE),
  buildVersion(DRAFT_VERSION_ID, CoreWorkflowVersionStatus.DRAFT),
];

const buildTool = (versions = VERSIONS) => {
  const coreWorkflowListService = {
    findOneById: jest.fn().mockResolvedValue({
      id: CORE_WORKFLOW_ID,
      name: 'Onboarding',
      isPrivate: false,
    }),
  };
  const coreWorkflowVersionListService = {
    findManyByCoreWorkflowId: jest.fn().mockResolvedValue(versions),
    findOneByCoreWorkflowVersionId: jest
      .fn()
      .mockImplementation(async ({ coreWorkflowVersionId }) =>
        versions.find(({ id }) => id === coreWorkflowVersionId),
      ),
  };
  const coreWorkflowLifecycleService = {
    validateCoreWorkflowVersion: jest.fn().mockResolvedValue([]),
  };

  return {
    coreWorkflowLifecycleService,
    tool: buildWorkflowToolExecutor({
      tool: new GetWorkflowTool(
        coreWorkflowListService as never,
        coreWorkflowVersionListService as never,
        coreWorkflowLifecycleService as never,
      ),
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    }),
  };
};

describe('GetWorkflowTool', () => {
  it('returns the draft as the current version, with every version listed', async () => {
    const { tool } = buildTool();

    const result = await tool.execute({ coreWorkflowId: CORE_WORKFLOW_ID });

    expect(result.success).toBe(true);
    expect(result.message).not.toContain('No version is active');
    expect(result.result).toEqual(
      expect.objectContaining({
        coreWorkflowId: CORE_WORKFLOW_ID,
        name: 'Onboarding',
        version: expect.objectContaining({
          coreWorkflowVersionId: DRAFT_VERSION_ID,
          status: CoreWorkflowVersionStatus.DRAFT,
          issues: [],
          warnings: [],
        }),
        versions: [
          expect.objectContaining({ coreWorkflowVersionId: ACTIVE_VERSION_ID }),
          expect.objectContaining({ coreWorkflowVersionId: DRAFT_VERSION_ID }),
        ],
      }),
    );
  });

  it.each([
    CoreWorkflowVersionStatus.DEACTIVATED,
    CoreWorkflowVersionStatus.DRAFT,
  ])(
    'explains why a workflow with only a %s version will not start automatically',
    async (status) => {
      const { tool } = buildTool([buildVersion(DRAFT_VERSION_ID, status)]);

      const result = await tool.execute({ coreWorkflowId: CORE_WORKFLOW_ID });

      expect(result.success).toBe(true);
      expect(result.message).toContain(
        'No version is active, so matching events will not start this workflow automatically.',
      );
    },
  );

  it('does not report disabled triggers for a past version while another is active', async () => {
    const { tool } = buildTool([
      buildVersion(DRAFT_VERSION_ID, CoreWorkflowVersionStatus.ARCHIVED),
      buildVersion(ACTIVE_VERSION_ID, CoreWorkflowVersionStatus.ACTIVE),
    ]);

    const result = await tool.execute({
      coreWorkflowId: CORE_WORKFLOW_ID,
      coreWorkflowVersionId: DRAFT_VERSION_ID,
    });

    expect(result.success).toBe(true);
    expect(result.message).not.toContain('No version is active');
  });

  it('reads the version asked for, finding its workflow', async () => {
    const { tool } = buildTool();

    const result = await tool.execute({
      coreWorkflowVersionId: ACTIVE_VERSION_ID,
    });

    expect(result.result).toEqual(
      expect.objectContaining({
        coreWorkflowId: CORE_WORKFLOW_ID,
        version: expect.objectContaining({
          coreWorkflowVersionId: ACTIVE_VERSION_ID,
        }),
      }),
    );
  });

  it('separates the issues that block activation from the warnings', async () => {
    const { tool, coreWorkflowLifecycleService } = buildTool();

    coreWorkflowLifecycleService.validateCoreWorkflowVersion.mockResolvedValue([
      BLOCKING_ISSUE,
      NON_BLOCKING_ISSUE,
    ]);

    const result = await tool.execute({ coreWorkflowId: CORE_WORKFLOW_ID });

    expect(result.result).toEqual(
      expect.objectContaining({
        version: expect.objectContaining({
          issues: [
            expect.objectContaining({
              code: BLOCKING_ISSUE.code,
              message: BLOCKING_ISSUE.message,
            }),
          ],
          warnings: [
            expect.objectContaining({
              code: NON_BLOCKING_ISSUE.code,
              stepId: NON_BLOCKING_ISSUE.stepId,
            }),
          ],
        }),
      }),
    );
  });
});
