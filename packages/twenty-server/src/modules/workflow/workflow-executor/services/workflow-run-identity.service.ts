import { Injectable } from '@nestjs/common';

import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import {
  type RunAuthority,
  type RunIdentity,
} from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { getManualRunWorkspaceMemberId } from 'src/modules/workflow/workflow-executor/utils/get-manual-run-workspace-member-id.util';

type RunWorkflow = Pick<
  FlatWorkflow,
  'applicationId' | 'createdByUserWorkspaceId'
>;

@Injectable()
export class WorkflowRunIdentityService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
  ) {}

  async resolveIdentityOrThrow({
    workspaceId,
    workflow,
    createdBy,
    limits,
  }: {
    workspaceId: string;
    workflow: RunWorkflow;
    createdBy: Pick<ActorMetadata, 'source' | 'workspaceMemberId'>;
    limits: AccessLimit[];
  }): Promise<RunIdentity> {
    return {
      authority: await this.resolveAuthorityOrThrow({
        workspaceId,
        workflow,
        createdBy,
      }),
      limits,
    };
  }

  async resolveAuthorityOrThrow({
    workspaceId,
    workflow,
    createdBy,
  }: {
    workspaceId: string;
    workflow: RunWorkflow;
    createdBy: Pick<ActorMetadata, 'source' | 'workspaceMemberId'>;
  }): Promise<RunAuthority> {
    const workspaceMemberId =
      getManualRunWorkspaceMemberId(createdBy) ??
      (await this.findWorkflowCreatorWorkspaceMemberIdOrThrow({
        workspaceId,
        workflow,
      }));

    return isDefined(workspaceMemberId)
      ? { type: 'workspaceMember', workspaceMemberId }
      : { type: 'application' };
  }

  private async findWorkflowCreatorWorkspaceMemberIdOrThrow({
    workspaceId,
    workflow,
  }: {
    workspaceId: string;
    workflow: RunWorkflow;
  }): Promise<string | undefined> {
    if (!isDefined(workflow.createdByUserWorkspaceId)) {
      return undefined;
    }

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

    if (workflow.applicationId !== workspace.workspaceCustomApplicationId) {
      return undefined;
    }

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);

    return flatWorkspaceMemberMaps.idByUserWorkspaceId[
      workflow.createdByUserWorkspaceId
    ];
  }
}
