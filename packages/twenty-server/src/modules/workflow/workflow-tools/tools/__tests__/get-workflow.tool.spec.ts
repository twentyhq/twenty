import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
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

const ISSUE: WorkflowValidationIssue = {
  severity: 'error',
  code: 'NO_STEPS',
  message: 'The workflow has no steps',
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

const buildTool = () => {
  const coreWorkflowListService = {
    findOneById: jest.fn().mockResolvedValue({
      id: CORE_WORKFLOW_ID,
      name: 'Onboarding',
      isPrivate: false,
    }),
  };
  const coreWorkflowVersionListService = {
    findManyByCoreWorkflowId: jest.fn().mockResolvedValue(VERSIONS),
    findOneByCoreWorkflowVersionId: jest
      .fn()
      .mockImplementation(async ({ coreWorkflowVersionId }) =>
        VERSIONS.find(({ id }) => id === coreWorkflowVersionId),
      ),
  };
  const coreWorkflowLifecycleService = {
    validateCoreWorkflowVersion: jest.fn().mockResolvedValue(undefined),
  };

  return {
    coreWorkflowLifecycleService,
    coreWorkflowVersionListService,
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
    expect(result.result).toEqual(
      expect.objectContaining({
        coreWorkflowId: CORE_WORKFLOW_ID,
        name: 'Onboarding',
        version: expect.objectContaining({
          coreWorkflowVersionId: DRAFT_VERSION_ID,
          status: CoreWorkflowVersionStatus.DRAFT,
          issues: [],
        }),
        versions: [
          expect.objectContaining({ coreWorkflowVersionId: ACTIVE_VERSION_ID }),
          expect.objectContaining({ coreWorkflowVersionId: DRAFT_VERSION_ID }),
        ],
      }),
    );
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

  it('returns steps with only the keys save_workflow accepts', async () => {
    const { tool, coreWorkflowVersionListService } = buildTool();
    const step = {
      id: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      name: 'Find opportunities',
      type: 'FIND_RECORDS',
      valid: true,
      settings: { input: { objectName: 'opportunity' } },
      nextStepIds: [],
    };

    coreWorkflowVersionListService.findOneByCoreWorkflowVersionId.mockResolvedValue(
      {
        ...buildVersion(DRAFT_VERSION_ID, CoreWorkflowVersionStatus.DRAFT),
        steps: [{ ...step, __typename: 'WorkflowAction' }],
      },
    );

    const result = await tool.execute({
      coreWorkflowVersionId: DRAFT_VERSION_ID,
    });

    expect(result.result).toEqual(
      expect.objectContaining({
        version: expect.objectContaining({ steps: [step] }),
      }),
    );
  });

  it('returns the validation issues of the version', async () => {
    const { tool, coreWorkflowLifecycleService } = buildTool();

    coreWorkflowLifecycleService.validateCoreWorkflowVersion.mockRejectedValue(
      new WorkflowVersionValidationException(
        WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
        [ISSUE],
      ),
    );

    const result = await tool.execute({ coreWorkflowId: CORE_WORKFLOW_ID });

    expect(result.result).toEqual(
      expect.objectContaining({
        version: expect.objectContaining({
          issues: [
            { code: ISSUE.code, message: ISSUE.message, stepId: undefined },
          ],
        }),
      }),
    );
  });
});
