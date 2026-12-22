import { Injectable } from '@nestjs/common';

import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type InheritedLimit } from 'src/engine/permissions/principal/types/inherited-limit.type';
import { resolveRuntimeLimitingRole } from 'src/engine/permissions/role/utils/resolve-runtime-limiting-role.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import {
  type WorkflowRunAuthority,
  type WorkflowRunIdentity,
  type WorkflowRunLimit,
} from 'src/modules/workflow/common/types/workflow-run-identity.type';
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
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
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
    limits: WorkflowRunLimit[];
  }): Promise<WorkflowRunIdentity> {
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
  }): Promise<WorkflowRunAuthority> {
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

  async resolveInheritedLimits({
    workspaceId,
    limits,
  }: {
    workspaceId: string;
    limits: WorkflowRunLimit[];
  }): Promise<InheritedLimit[]> {
    if (!limits.some(({ type }) => type === 'scope')) {
      return limits.filter((limit) => limit.type !== 'scope');
    }

    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
        },
      );

    return limits.map((limit) =>
      limit.type === 'scope'
        ? {
            type: 'scope',
            runtimeLimitingRole: resolveRuntimeLimitingRole({
              scope: limit.scope,
              flatObjectMetadataMaps,
              flatFieldMetadataMaps,
            }),
          }
        : limit,
    );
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
