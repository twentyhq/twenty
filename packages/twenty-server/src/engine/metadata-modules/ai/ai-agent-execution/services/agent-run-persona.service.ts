import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  type AgentRunPersonaSpec,
  type ConfiguredAgentRunPersonaSpec,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-spec.type';
import {
  type ResolvedAgentRunPersona,
  type ResolvedConfiguredAgentRunPersona,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { fromFlatRoleToRolePermissionGrants } from 'src/engine/core-modules/application/application-grant-role/utils/from-flat-role-to-role-permission-grants.util';
import { resolveAgentRunPersonaFromAgent } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-persona-from-agent.util';
import { resolveAgentRunPersonaFromInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-persona-from-inline-config.util';
import { AiAgentRoleService } from 'src/engine/metadata-modules/ai/ai-agent-role/ai-agent-role.service';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentRunPersonaService {
  constructor(
    @InjectWorkspaceScopedRepository(AgentEntity)
    private readonly agentRepository: WorkspaceScopedRepository<AgentEntity>,
    private readonly aiAgentRoleService: AiAgentRoleService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async resolveOrThrow(input: {
    workspaceId: string;
    spec: ConfiguredAgentRunPersonaSpec;
  }): Promise<ResolvedConfiguredAgentRunPersona>;

  async resolveOrThrow(input: {
    workspaceId: string;
    spec: AgentRunPersonaSpec;
  }): Promise<ResolvedAgentRunPersona>;

  async resolveOrThrow({
    workspaceId,
    spec,
  }: {
    workspaceId: string;
    spec: AgentRunPersonaSpec;
  }): Promise<ResolvedAgentRunPersona> {
    if (spec.assistant !== undefined) {
      return {
        type: 'assistant',
        agentId: null,
        modelId: spec.assistant.modelId,
        responseFormat: null,
      };
    }

    if (spec.agentId === null) {
      return resolveAgentRunPersonaFromInlineConfig({
        inlineConfig: spec.inlineConfig,
        application: await this.findApplicationOrThrow({
          workspaceId,
          applicationId: spec.inlineConfig.applicationId,
        }),
      });
    }

    const agent = await this.agentRepository.findOne(workspaceId, {
      where: { id: spec.agentId },
    });

    if (!isDefined(agent)) {
      throw new AiException(
        `Agent with id ${spec.agentId} not found`,
        AiExceptionCode.AGENT_NOT_FOUND,
      );
    }

    const effectiveAgent = resolveEffectiveAgent(agent);

    if (!effectiveAgent.isActive) {
      const { label } = effectiveAgent;

      throw new AiException(
        `Agent "${label}" is archived`,
        AiExceptionCode.AGENT_IS_INACTIVE,
        { userFriendlyMessage: msg`Agent "${label}" is archived.` },
      );
    }

    return resolveAgentRunPersonaFromAgent({
      agent: effectiveAgent,
      application: await this.findApplicationOrThrow({
        workspaceId,
        applicationId: effectiveAgent.applicationId,
      }),
      ...(await this.resolveAgentRoleGrants({
        workspaceId,
        agentId: effectiveAgent.id,
      })),
    });
  }

  // like a deleted agent, a deleted application fails the run rather than letting it act for the workspace
  private async findApplicationOrThrow({
    workspaceId,
    applicationId,
  }: {
    workspaceId: string;
    applicationId: string;
  }): Promise<FlatApplication> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);

    const application = flatApplicationMaps.byId[applicationId];

    if (!isDefined(application) || isDefined(application.deletedAt)) {
      throw new AiException(
        `Application with id ${applicationId} not found`,
        AiExceptionCode.INVALID_AGENT_INPUT,
      );
    }

    return application;
  }

  private async resolveAgentRoleGrants({
    workspaceId,
    agentId,
  }: {
    workspaceId: string;
    agentId: string;
  }): Promise<
    Pick<
      ResolvedConfiguredAgentRunPersona['permissions'],
      'explicitObjectGrants'
    >
  > {
    const agentRoleId = await this.aiAgentRoleService.findAgentRoleId({
      workspaceId,
      agentId,
    });

    if (!isDefined(agentRoleId)) {
      return { explicitObjectGrants: null };
    }

    const { flatRoleMaps, ...rolePermissionFlatEntityMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatObjectPermissionMaps',
        'flatRolePermissionFlagMaps',
        'flatRoleApplicationMaps',
      ]);
    const agentRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: agentRoleId,
      flatEntityMaps: flatRoleMaps,
    });

    return {
      explicitObjectGrants: isDefined(agentRole)
        ? fromFlatRoleToRolePermissionGrants({
            flatRole: agentRole,
            ...rolePermissionFlatEntityMaps,
          })
        : {},
    };
  }
}
