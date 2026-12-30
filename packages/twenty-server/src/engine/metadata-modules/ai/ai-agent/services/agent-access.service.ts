import { Injectable } from '@nestjs/common';

import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { type AgentCallerPermissionsDTO } from 'src/engine/metadata-modules/ai/ai-agent/dtos/agent-caller-permissions.dto';
import { type AgentPermissionFlag } from 'src/engine/metadata-modules/ai/ai-agent/types/agent-permission-flag.type';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { type VisibilityCandidate } from 'src/engine/permissions/metadata-permissions/types/visibility-candidate.type';
import { isPrivatableEntityOwnedByCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-owned-by-caller.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
    private readonly itemAccessService: ItemAccessService,
  ) {}

  async findCallerPermissions({
    agent,
    workspaceId,
    authContext,
  }: {
    agent: VisibilityCandidate;
    workspaceId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<AgentCallerPermissionsDTO> {
    const buildIsPermitted = (permissionFlag: AgentPermissionFlag) =>
      this.itemAccessService.buildIsPermittedToCaller({
        workspaceId,
        metadataName: 'agent',
        permissionFlag,
        authContext,
      });
    const [isUpdatable, isDeletable, isRunnable] = await Promise.all([
      buildIsPermitted(ItemPermissionFlag.AGENT_UPDATE),
      buildIsPermitted(ItemPermissionFlag.AGENT_DELETE),
      buildIsPermitted(ItemPermissionFlag.AGENT_RUN),
    ]);

    return {
      canUpdate: isUpdatable(agent),
      canDelete: isDeletable(agent),
      canRun: isRunnable(agent),
      canShare: isPrivatableEntityOwnedByCaller({
        privatableEntity: agent,
        authContext,
      }),
    };
  }

  async filterPermittedAgents<TAgent extends VisibilityCandidate>({
    agents,
    workspaceId,
    permissionFlag,
    authContext,
  }: {
    agents: TAgent[];
    workspaceId: string;
    permissionFlag: AgentPermissionFlag;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<TAgent[]> {
    const isPermittedToCaller =
      await this.itemAccessService.buildIsPermittedToCaller({
        workspaceId,
        metadataName: 'agent',
        permissionFlag,
        authContext,
      });

    return agents.filter(isPermittedToCaller);
  }

  async findPermittedAgentOrThrow({
    agentId,
    workspaceId,
    permissionFlag,
    authContext,
  }: {
    agentId: string;
    workspaceId: string;
    permissionFlag: AgentPermissionFlag;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<FlatAgent> {
    const [{ flatAgentMaps }, isVisibleToCaller, isPermittedToCaller] =
      await Promise.all([
        this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatAgentMaps',
        ]),
        this.metadataVisibilityService.buildIsVisibleToCaller({
          workspaceId,
          metadataName: 'agent',
          authContext,
        }),
        this.itemAccessService.buildIsPermittedToCaller({
          workspaceId,
          metadataName: 'agent',
          permissionFlag,
          authContext,
        }),
      ]);
    const flatAgent = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: agentId,
      flatEntityMaps: flatAgentMaps,
    });

    if (!isDefined(flatAgent) || !isVisibleToCaller(flatAgent)) {
      throw new AiException('Agent not found', AiExceptionCode.AGENT_NOT_FOUND);
    }

    if (!isPermittedToCaller(flatAgent)) {
      throw buildPermissionFlagDeniedException();
    }

    return flatAgent;
  }
}
