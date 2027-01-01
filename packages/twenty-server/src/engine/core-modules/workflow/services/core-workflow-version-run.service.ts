import { Injectable } from '@nestjs/common';

import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CoreWorkflowAccessService } from 'src/engine/core-modules/workflow/services/core-workflow-access.service';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';
import { toCallerAuthority } from 'src/engine/core-modules/run-identity/utils/to-caller-authority.util';
import { CoreWorkflowRunnerService } from 'src/modules/workflow/workflow-runner/services/core-workflow-runner.service';
import { buildWorkflowRunTriggerContext } from 'src/modules/workflow/workflow-trigger/utils/build-workflow-run-trigger-context.util';

@Injectable()
export class CoreWorkflowVersionRunService {
  constructor(
    private readonly coreWorkflowRunnerService: CoreWorkflowRunnerService,
    private readonly coreWorkflowAccessService: CoreWorkflowAccessService,
  ) {}

  async run({
    authContext,
    coreWorkflowVersionId,
    workflowRunId,
    payload,
  }: {
    authContext: UserWorkspaceAuthContext;
    coreWorkflowVersionId: string;
    workflowRunId?: string;
    payload?: object | null;
  }): Promise<{ workflowRunId: string }> {
    const { workspace, application, workspaceMember } = authContext;

    await this.coreWorkflowAccessService.assertCoreWorkflowVersionsArePermittedOrThrow(
      {
        workspaceId: workspace.id,
        coreWorkflowVersionIds: [coreWorkflowVersionId],
        permissionFlag: ItemPermissionFlag.WORKFLOW_RUN,
      },
    );

    await this.coreWorkflowAccessService.assertCoreWorkflowVersionsAreStartableByApplicationOrThrow(
      {
        workspaceId: workspace.id,
        workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
        callerApplication: application,
        coreWorkflowVersionIds: [coreWorkflowVersionId],
      },
    );

    const { payload: triggerPayload, createdBy } =
      buildWorkflowRunTriggerContext({
        workspaceMember,
        payload,
      });

    return this.coreWorkflowRunnerService.run({
      workspaceId: workspace.id,
      coreWorkflowVersionId,
      workflowRunId,
      payload: triggerPayload,
      source: createdBy,
      startedAs: {
        authority: toCallerAuthority(authContext),
        limits: buildRunLimits(authContext),
      },
    });
  }
}
