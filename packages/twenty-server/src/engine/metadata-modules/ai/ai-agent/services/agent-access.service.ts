import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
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
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentAccessService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
    private readonly itemAccessService: ItemAccessService,
  ) {}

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

  async findPermittedAgent({
    agentId,
    workspaceId,
    permissionFlag,
    authContext,
  }: {
    agentId: string;
    workspaceId: string;
    permissionFlag: AgentPermissionFlag;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<FlatAgent | undefined> {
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
      return undefined;
    }

    if (!isPermittedToCaller(flatAgent)) {
      throw buildPermissionFlagDeniedException();
    }

    return flatAgent;
  }

  async findPermittedAgentOrThrow(
    args: Parameters<AgentAccessService['findPermittedAgent']>[0],
  ): Promise<FlatAgent> {
    const flatAgent = await this.findPermittedAgent(args);

    if (!isDefined(flatAgent)) {
      throw new AiException('Agent not found', AiExceptionCode.AGENT_NOT_FOUND);
    }

    return flatAgent;
  }
}
