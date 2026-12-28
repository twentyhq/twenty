import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkflowRunWorkspaceEntity } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { WorkflowRunIdentityService } from 'src/modules/workflow/workflow-executor/services/workflow-run-identity.service';
import { type FormRecordReadContext } from 'src/modules/workflow/workflow-executor/types/form-record-read-context.type';
import { type WorkflowRunInfo } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowExecutionContext } from 'src/modules/workflow/workflow-executor/types/workflow-execution-context.type';
import { resolveWorkflowRunApplicationOrThrow } from 'src/modules/workflow/workflow-executor/utils/resolve-workflow-run-application-or-throw.util';
import { WorkflowRunWorkspaceService as WorkflowRunService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';

type WorkflowRunContext = {
  workflowRun: WorkflowRunWorkspaceEntity;
  workspace: FlatWorkspace;
  workflow: FlatWorkflow;
  flatApplicationMaps: FlatApplicationCacheMaps;
  roleIdsByTarget: RoleIdsByTarget;
};

@Injectable()
// oxlint-disable-next-line twenty/inject-workspace-repository
export class WorkflowExecutionContextService {
  constructor(
    private readonly workflowRunService: WorkflowRunService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly rolePermissionsService: RolePermissionsService,
    private readonly runIdentityService: RunIdentityService,
    private readonly workflowRunIdentityService: WorkflowRunIdentityService,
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
  }): Promise<FormRecordReadContext> {
    const [workspace, runWorkflowCaches] = await Promise.all([
      this.findWorkspaceOrThrow(workspaceId),
      this.getRunWorkflowCachesOrThrow({ workflowRun, workspaceId }),
    ]);
    const runContext = { workflowRun, workspace, ...runWorkflowCaches };

    if (
      runWorkflowCaches.workflow.applicationId !==
      workspace.workspaceCustomApplicationId
    ) {
      const { authContext } = await this.buildExecutionContext(runContext);

      return { authContext, shouldBypassPermissionChecks: false };
    }

    const { authContext } = await this.findRunAuthContext(runContext);

    return {
      authContext: authContext ?? buildSystemAuthContext(workspaceId),
      shouldBypassPermissionChecks: true,
    };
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
      isApplicationInCallingApplicationScope({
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

  private async findRunAuthContext({
    workflowRun,
    workspace,
    workflow,
    flatApplicationMaps,
    roleIdsByTarget,
  }: WorkflowRunContext) {
    const application = resolveWorkflowRunApplicationOrThrow({
      applicationId: workflow.applicationId,
      applicationsById: flatApplicationMaps.byId,
      workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
      roleIdsByTarget,
    });

    const identity = workflowRun.state?.identity;
    const authority =
      identity?.authority ??
      (await this.workflowRunIdentityService.resolveAuthorityOrThrow({
        workspaceId: workspace.id,
        workflow,
        createdBy: workflowRun.createdBy,
      }));

    const authContext = await this.runIdentityService.findAuthContext({
      workspace,
      identity: { authority, limits: identity?.limits ?? [] },
      application,
      actingWorkflow: { id: workflow.id, name: workflow.name },
    });

    return { application, authContext };
  }

  private async buildExecutionContext(
    runContext: WorkflowRunContext,
  ): Promise<WorkflowExecutionContext> {
    const { workflowRun, workflow } = runContext;
    const { application, authContext } =
      await this.findRunAuthContext(runContext);

    if (!isDefined(authContext)) {
      throw new WorkflowStepExecutorException(
        'The member this run acts as is no longer available',
        WorkflowStepExecutorExceptionCode.FORBIDDEN,
      );
    }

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
      ['flatApplicationMaps', 'flatWorkflowMaps', 'roleIdsByTarget'],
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
