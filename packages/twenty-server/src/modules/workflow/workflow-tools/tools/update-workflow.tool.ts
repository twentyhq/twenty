import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';
import { ToolCategory } from 'twenty-shared/ai';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type CoreWorkflowVersionDTO } from 'src/engine/core-modules/workflow/dtos/core-workflow-version.dto';
import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { CoreWorkflowLifecycleWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-lifecycle.workspace-service';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';
import { CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';
import { CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { WORKFLOW_TOOL_AUTH_PRINCIPALS } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-auth-principals.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { type WorkflowToolContext } from 'src/modules/workflow/workflow-tools/types/workflow-tool-context.type';
import { buildWorkflowToolFailureOutput } from 'src/modules/workflow/workflow-tools/utils/build-workflow-tool-failure-output.util';
import { resolveCoreWorkflowIdOrThrow } from 'src/modules/workflow/workflow-tools/utils/resolve-core-workflow-id-or-throw.util';

const WORKFLOW_STATUSES = [
  CoreWorkflowVersionStatus.ACTIVE,
  CoreWorkflowVersionStatus.DEACTIVATED,
] as const;

type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number];

const updateWorkflowSchema = z
  .strictObject({
    coreWorkflowId: z
      .uuid()
      .optional()
      .describe(
        'The core workflow UUID to update, as returned by list_workflows',
      ),
    name: z.string().trim().min(1).optional().describe('The new workflow name'),
    isPrivate: z
      .boolean()
      .optional()
      .describe(
        'true to make the workflow visible only to its creator, false to share it with the workspace',
      ),
    status: z
      .enum(WORKFLOW_STATUSES)
      .optional()
      .describe(
        'ACTIVE publishes the workflow so its trigger runs it: the draft if there is one, else its last deactivated version. Activating replaces the version that was active. DEACTIVATED stops its trigger.',
      ),
    coreWorkflowVersionId: z
      .uuid()
      .optional()
      .describe(
        'The version to activate or deactivate instead of the default one, as get_workflow lists it',
      ),
  })
  .refine(
    ({ coreWorkflowId, coreWorkflowVersionId }) =>
      isDefined(coreWorkflowId) || isDefined(coreWorkflowVersionId),
    'Pass coreWorkflowId, or coreWorkflowVersionId with status',
  )
  .refine(
    ({ name, isPrivate, status }) =>
      isDefined(name) || isDefined(isPrivate) || isDefined(status),
    'Pass name, isPrivate or status',
  )
  .refine(
    ({ status, coreWorkflowVersionId }) =>
      isDefined(status) || !isDefined(coreWorkflowVersionId),
    'coreWorkflowVersionId only picks the version a status change applies to: pass status with it',
  );

@DefineTool({
  name: 'update_workflow',
  category: ToolCategory.WORKFLOW,
  accessPolicy: {
    authPrincipals: WORKFLOW_TOOL_AUTH_PRINCIPALS,
    requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_UPDATE],
    acceptsPermissionOnOneItem: true,
  },
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description:
    'Rename a workflow, change whether it is private, or activate or deactivate it with status. Only the fields passed change. Activation runs the same check save_workflow reports and fails with the issues to fix. Its trigger and steps are edited with save_workflow.',
})
export class UpdateWorkflowTool extends WorkflowBaseTool<
  typeof updateWorkflowSchema
> {
  readonly inputSchema = updateWorkflowSchema;

  constructor(
    private readonly coreWorkflowListService: CoreWorkflowListService,
    private readonly coreWorkflowMutationService: CoreWorkflowMutationWorkspaceService,
    private readonly coreWorkflowVersionListService: CoreWorkflowVersionListService,
    private readonly coreWorkflowLifecycleService: CoreWorkflowLifecycleWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof updateWorkflowSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const { name, isPrivate, status } = parameters;
      const { workspaceId, authContext } = context;

      const coreWorkflowId = await resolveCoreWorkflowIdOrThrow({
        coreWorkflowVersionListService: this.coreWorkflowVersionListService,
        workspaceId,
        ...parameters,
      });

      if (isDefined(name) || isDefined(isPrivate)) {
        await this.coreWorkflowMutationService.updateWorkflow({
          workspaceId,
          authContext,
          coreWorkflowId,
          name,
          isPrivate,
        });
      }

      const statusChange = isDefined(status)
        ? await this.changeStatus({
            context,
            coreWorkflowId,
            status,
            coreWorkflowVersionId: parameters.coreWorkflowVersionId,
          })
        : undefined;

      const coreWorkflow = await this.coreWorkflowListService.findOneById({
        workspaceId,
        callerApplication: undefined,
        coreWorkflowId,
      });

      if (!isDefined(coreWorkflow)) {
        return {
          success: false,
          error: 'Workflow not found',
          message: `No workflow found with core ID ${coreWorkflowId}`,
        };
      }

      return {
        success: true,
        message: [
          `Updated workflow ${coreWorkflow.name}`,
          statusChange?.message,
        ]
          .filter(isDefined)
          .join('. '),
        result: {
          coreWorkflowId: coreWorkflow.id,
          name: coreWorkflow.name,
          isPrivate: coreWorkflow.isPrivate,
          ...(isDefined(statusChange)
            ? {
                status,
                coreWorkflowVersionId: statusChange.coreWorkflowVersionId,
              }
            : {}),
        },
      };
    } catch (error) {
      return buildWorkflowToolFailureOutput({
        error,
        messagePrefix: 'Failed to update workflow',
      });
    }
  }

  private async changeStatus({
    context,
    coreWorkflowId,
    status,
    coreWorkflowVersionId,
  }: {
    context: WorkflowToolContext;
    coreWorkflowId: string;
    status: WorkflowStatus;
    coreWorkflowVersionId: string | undefined;
  }): Promise<{ coreWorkflowVersionId: string; message: string }> {
    const { workspaceId } = context;

    const versions =
      await this.coreWorkflowVersionListService.findManyByCoreWorkflowId({
        workspaceId,
        callerApplication: undefined,
        coreWorkflowId,
      });

    const targetVersion = isDefined(coreWorkflowVersionId)
      ? versions.find(({ id }) => id === coreWorkflowVersionId)
      : findDefaultVersionForStatus({ versions, status });

    if (!isDefined(targetVersion)) {
      throw new WorkflowVersionStepException(
        describeMissingTargetVersion({
          coreWorkflowId,
          coreWorkflowVersionId,
          status,
        }),
        WorkflowVersionStepExceptionCode.NOT_FOUND,
      );
    }

    if (targetVersion.status === status) {
      return {
        coreWorkflowVersionId: targetVersion.id,
        message: `Version ${targetVersion.id} is already ${status}`,
      };
    }

    if (status === CoreWorkflowVersionStatus.ACTIVE) {
      await this.coreWorkflowLifecycleService.activateCoreWorkflowVersion({
        workspaceId,
        coreWorkflowVersionId: targetVersion.id,
      });
    } else {
      await this.coreWorkflowLifecycleService.deactivateCoreWorkflowVersion({
        workspaceId,
        coreWorkflowVersionId: targetVersion.id,
      });
    }

    return {
      coreWorkflowVersionId: targetVersion.id,
      message: `Version ${targetVersion.id} is now ${status}`,
    };
  }
}

const describeMissingTargetVersion = ({
  coreWorkflowId,
  coreWorkflowVersionId,
  status,
}: {
  coreWorkflowId: string;
  coreWorkflowVersionId: string | undefined;
  status: WorkflowStatus;
}): string => {
  if (isDefined(coreWorkflowVersionId)) {
    return `Workflow version ${coreWorkflowVersionId} not found in workflow ${coreWorkflowId}`;
  }

  return status === CoreWorkflowVersionStatus.ACTIVE
    ? 'The workflow has no version to activate'
    : 'The workflow has no active version to deactivate';
};

const findDefaultVersionForStatus = ({
  versions,
  status,
}: {
  versions: CoreWorkflowVersionDTO[];
  status: WorkflowStatus;
}): CoreWorkflowVersionDTO | undefined => {
  const findLatest = (versionStatus: CoreWorkflowVersionStatus) =>
    [...versions].reverse().find((version) => version.status === versionStatus);

  if (status === CoreWorkflowVersionStatus.DEACTIVATED) {
    return findLatest(CoreWorkflowVersionStatus.ACTIVE);
  }

  return (
    findLatest(CoreWorkflowVersionStatus.DRAFT) ??
    findLatest(CoreWorkflowVersionStatus.ACTIVE) ??
    findLatest(CoreWorkflowVersionStatus.DEACTIVATED)
  );
};
