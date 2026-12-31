import { Injectable } from '@nestjs/common';

import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CoreWorkflowAccessService } from 'src/engine/core-modules/workflow/services/core-workflow-access.service';
import { WorkflowRunWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';

@Injectable()
export class CoreWorkflowRunAccessWorkspaceService {
  constructor(
    private readonly workflowRunWorkspaceService: WorkflowRunWorkspaceService,
    private readonly coreWorkflowAccessService: CoreWorkflowAccessService,
  ) {}

  async assertWorkflowRunIsRunnableOrThrow({
    workspaceId,
    workflowRunId,
    authContext,
  }: {
    workspaceId: string;
    workflowRunId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<void> {
    await this.workflowRunWorkspaceService.assertWorkflowRunIsReadableByRequesterOrThrow(
      { workflowRunId, authContext },
    );

    await this.coreWorkflowAccessService.assertCoreWorkflowOfRunIsPermittedOrThrow(
      {
        workspaceId,
        coreWorkflowId:
          await this.workflowRunWorkspaceService.getWorkflowRunCoreWorkflowId({
            workspaceId,
            workflowRunId,
          }),
        permissionFlag: ItemPermissionFlag.WORKFLOW_RUN,
        authContext,
      },
    );
  }
}
