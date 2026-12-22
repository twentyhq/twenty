import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { type ActingWorkflow } from 'src/engine/core-modules/auth/types/acting-workflow.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildApplicationAuthContext } from 'src/engine/core-modules/auth/utils/build-application-auth-context.util';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { fromUserEntityToFlat } from 'src/engine/core-modules/user/utils/from-user-entity-to-flat.util';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type FlatRoleTargetByApplicationIdMaps } from 'src/engine/metadata-modules/role-target/types/flat-role-target-by-application-id-maps.type';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkflowRunWorkspaceEntity } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { type WorkflowRunInfo } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowExecutionContext } from 'src/modules/workflow/workflow-executor/types/workflow-execution-context.type';
import { getManualRunWorkspaceMemberId } from 'src/modules/workflow/workflow-executor/utils/get-manual-run-workspace-member-id.util';
import { resolveWorkflowRunApplicationOrThrow } from 'src/modules/workflow/workflow-executor/utils/resolve-workflow-run-application-or-throw.util';
import { WorkflowRunWorkspaceService as WorkflowRunService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class WorkflowExecutionContextService {
  constructor(
    private readonly workflowRunService: WorkflowRunService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly rolePermissionsService: RolePermissionsService,
  ) {}

  async getExecutionContext(
    runInfo: WorkflowRunInfo,
  ): Promise<WorkflowExecutionContext> {
    const [workflowRun, workspace] = await Promise.all([
      this.workflowRunService.getWorkflowRunOrFail({
        workflowRunId: runInfo.workflowRunId,
        workspaceId: runInfo.workspaceId,
      }),
      this.findWorkspaceOrThrow(runInfo.workspaceId),
    ]);

    const runWorkflowCaches = await this.getRunWorkflowCachesOrThrow({
      workflowRun,
      workspaceId: workspace.id,
    });

    return this.buildExecutionContext({
      workflowRun,
      workspace,
      ...runWorkflowCaches,
    });
  }

  // workspace workflow forms still read picked records unrestricted, relations included
  async getFormRecordReadContext({
    workflowRun,
    workspaceId,
  }: {
    workflowRun: WorkflowRunWorkspaceEntity;
    workspaceId: string;
  }): Promise<WorkflowExecutionContext | null> {
    const [workspace, runWorkflowCaches] = await Promise.all([
      this.findWorkspaceOrThrow(workspaceId),
      this.getRunWorkflowCachesOrThrow({ workflowRun, workspaceId }),
    ]);

    if (
      runWorkflowCaches.workflow.applicationId ===
      workspace.workspaceCustomApplicationId
    ) {
      return null;
    }

    return this.buildExecutionContext({
      workflowRun,
      workspace,
      ...runWorkflowCaches,
    });
  }

  assertRunApplicationCanTriggerStepTargetOrThrow({
    executionContext: { application, authContext },
    targetApplicationId,
    targetLabel,
  }: {
    executionContext: Pick<
      WorkflowExecutionContext,
      'application' | 'authContext'
    >;
    targetApplicationId: string | null;
    targetLabel: string;
  }): void {
    if (
      canCallerReachApplication({
        callingApplication: application,
        applicationId: targetApplicationId,
        operation: 'trigger',
        workspaceCustomApplicationId:
          authContext.workspace.workspaceCustomApplicationId,
      })
    ) {
      return;
    }

    throw new WorkflowStepExecutorException(
      `${targetLabel} belongs to another application than "${application.name}", so this run cannot use it`,
      WorkflowStepExecutorExceptionCode.FORBIDDEN,
    );
  }

  private async buildExecutionContext({
    workflowRun,
    workspace,
    workflow,
    flatApplicationMaps,
    flatRoleTargetByApplicationIdMaps,
  }: {
    workflowRun: WorkflowRunWorkspaceEntity;
    workspace: FlatWorkspace;
    workflow: FlatWorkflow;
    flatApplicationMaps: FlatApplicationCacheMaps;
    flatRoleTargetByApplicationIdMaps: FlatRoleTargetByApplicationIdMaps;
  }): Promise<WorkflowExecutionContext> {
    const application = resolveWorkflowRunApplicationOrThrow({
      applicationId: workflow.applicationId,
      applicationsById: flatApplicationMaps.byId,
      workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
      flatRoleTargetByApplicationIdMaps,
    });

    const actingWorkspaceMemberId = await this.findActingWorkspaceMemberId({
      workflowRun,
      workflow,
      workspace,
    });

    const actingWorkflow = { id: workflow.id, name: workflow.name };

    const authContext = isDefined(actingWorkspaceMemberId)
      ? await this.buildMemberAuthContext({
          workspaceMemberId: actingWorkspaceMemberId,
          workspace,
          application,
          actingWorkflow,
        })
      : buildApplicationAuthContext({
          workspace,
          application,
          actingWorkflow,
        });

    if (
      !isNonEmptyArray(
        await this.rolePermissionsService.findRoleIds({ authContext }),
      )
    ) {
      throw new WorkflowStepExecutorException(
        'No role is left to run this step with',
        WorkflowStepExecutorExceptionCode.FORBIDDEN,
      );
    }

    return {
      initiator: workflowRun.createdBy,
      authContext,
      application,
      workflowId: workflow.id,
      workflowName: workflow.name,
    };
  }

  private async getRunWorkflowCachesOrThrow({
    workflowRun,
    workspaceId,
  }: {
    workflowRun: Pick<WorkflowRunWorkspaceEntity, 'coreWorkflowId'>;
    workspaceId: string;
  }) {
    const caches = await this.getRunWorkflowCaches({
      workspaceId,
      shouldCheckFreshness: false,
    });
    const workflow = this.findRunWorkflow({
      workflowRun,
      flatWorkflowMaps: caches.flatWorkflowMaps,
    });

    if (isDefined(workflow)) {
      return { ...caches, workflow };
    }

    const freshCaches = await this.getRunWorkflowCaches({
      workspaceId,
      shouldCheckFreshness: true,
    });
    const freshWorkflow = this.findRunWorkflow({
      workflowRun,
      flatWorkflowMaps: freshCaches.flatWorkflowMaps,
    });

    if (!isDefined(freshWorkflow)) {
      throw new WorkflowStepExecutorException(
        'The workflow of this run no longer exists',
        WorkflowStepExecutorExceptionCode.FORBIDDEN,
      );
    }

    return { ...freshCaches, workflow: freshWorkflow };
  }

  private getRunWorkflowCaches({
    workspaceId,
    shouldCheckFreshness,
  }: {
    workspaceId: string;
    shouldCheckFreshness: boolean;
  }) {
    return this.workspaceCacheService.getOrRecompute(
      workspaceId,
      [
        'flatApplicationMaps',
        'flatWorkflowMaps',
        'flatRoleTargetByApplicationIdMaps',
      ],
      { checkFreshness: shouldCheckFreshness },
    );
  }

  private findRunWorkflow({
    workflowRun,
    flatWorkflowMaps,
  }: {
    workflowRun: Pick<WorkflowRunWorkspaceEntity, 'coreWorkflowId'>;
    flatWorkflowMaps: FlatEntityMaps<FlatWorkflow>;
  }): FlatWorkflow | undefined {
    return isDefined(workflowRun.coreWorkflowId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: workflowRun.coreWorkflowId,
          flatEntityMaps: flatWorkflowMaps,
        })
      : undefined;
  }

  private async findActingWorkspaceMemberId({
    workflowRun,
    workflow,
    workspace,
  }: {
    workflowRun: Pick<WorkflowRunWorkspaceEntity, 'createdBy'>;
    workflow: Pick<FlatWorkflow, 'applicationId' | 'createdByUserWorkspaceId'>;
    workspace: Pick<FlatWorkspace, 'id' | 'workspaceCustomApplicationId'>;
  }): Promise<string | null> {
    const manualRunWorkspaceMemberId = getManualRunWorkspaceMemberId(
      workflowRun.createdBy,
    );

    if (isDefined(manualRunWorkspaceMemberId)) {
      return manualRunWorkspaceMemberId;
    }

    return this.findWorkflowCreatorWorkspaceMemberId({ workflow, workspace });
  }

  private async findWorkflowCreatorWorkspaceMemberId({
    workflow,
    workspace,
  }: {
    workflow: Pick<FlatWorkflow, 'applicationId' | 'createdByUserWorkspaceId'>;
    workspace: Pick<FlatWorkspace, 'id' | 'workspaceCustomApplicationId'>;
  }): Promise<string | null> {
    const isWorkspaceWorkflow =
      workflow.applicationId === workspace.workspaceCustomApplicationId;

    // App workflows keep their application role
    if (!isWorkspaceWorkflow) {
      return null;
    }

    if (!isDefined(workflow.createdByUserWorkspaceId)) {
      return null;
    }

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspace.id, [
        'flatWorkspaceMemberMaps',
      ]);

    return (
      flatWorkspaceMemberMaps.idByUserWorkspaceId[
        workflow.createdByUserWorkspaceId
      ] ?? null
    );
  }

  private async buildMemberAuthContext({
    workspaceMemberId,
    workspace,
    application,
    actingWorkflow,
  }: {
    workspaceMemberId: string;
    workspace: FlatWorkspace;
    application: FlatApplication;
    actingWorkflow: ActingWorkflow;
  }): Promise<WorkspaceAuthContext> {
    const workspaceMember =
      await this.userWorkspaceService.getWorkspaceMemberOrThrow({
        workspaceMemberId,
        workspaceId: workspace.id,
      });

    const userWorkspace =
      await this.userWorkspaceService.getUserWorkspaceForUserOrThrow({
        userId: workspaceMember.userId,
        workspaceId: workspace.id,
        relations: ['user'],
      });

    return buildUserAuthContext({
      workspace,
      userWorkspaceId: userWorkspace.id,
      user: fromUserEntityToFlat(userWorkspace.user),
      workspaceMemberId: workspaceMember.id,
      workspaceMember,
      userSessionVariant: 'standard',
      application,
      actingWorkflow,
    });
  }

  private async findWorkspaceOrThrow(
    workspaceId: string,
  ): Promise<FlatWorkspace> {
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    if (!isDefined(workspace)) {
      throw new WorkflowStepExecutorException(
        'Workspace not found',
        WorkflowStepExecutorExceptionCode.SCOPED_WORKSPACE_NOT_FOUND,
      );
    }

    return workspace;
  }
}
