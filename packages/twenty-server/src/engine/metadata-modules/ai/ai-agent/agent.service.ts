import { Injectable } from '@nestjs/common';

import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type AgentDTO } from 'src/engine/metadata-modules/ai/ai-agent/dtos/agent.dto';
import { type CreateAgentInput } from 'src/engine/metadata-modules/ai/ai-agent/dtos/create-agent.input';
import { type UpdateAgentInput } from 'src/engine/metadata-modules/ai/ai-agent/dtos/update-agent.input';
import { addAgentTriggerConditionTreesOrThrow } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/add-agent-trigger-condition-trees-or-throw.util';
import { fromCreateAgentInputToFlatAgent } from 'src/engine/metadata-modules/ai/ai-agent/utils/from-create-agent-input-to-flat-agent.util';
import { fromUpdateAgentInputToFlatAgentToUpdate } from 'src/engine/metadata-modules/ai/ai-agent/utils/from-update-agent-input-to-flat-agent-to-update.util';
import { FlatAgentWithRoleId } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { fromFlatAgentWithRoleIdToAgentDto } from 'src/engine/metadata-modules/flat-agent/utils/from-agent-entity-to-agent-dto.util';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { MetadataPublicationService } from 'src/engine/permissions/metadata-permissions/services/metadata-publication.service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';

@Injectable()
export class AgentService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly metadataPublicationService: MetadataPublicationService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async toAgentDtos({
    flatAgentsWithRoleId,
    workspaceId,
  }: {
    flatAgentsWithRoleId: FlatAgentWithRoleId[];
    workspaceId: string;
  }): Promise<AgentDTO[]> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    return flatAgentsWithRoleId.map((flatAgentWithRoleId) =>
      fromFlatAgentWithRoleIdToAgentDto({
        flatAgentWithRoleId,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
    );
  }

  async toAgentDto({
    flatAgentWithRoleId,
    workspaceId,
  }: {
    flatAgentWithRoleId: FlatAgentWithRoleId;
    workspaceId: string;
  }): Promise<AgentDTO> {
    const [agentDto] = await this.toAgentDtos({
      flatAgentsWithRoleId: [flatAgentWithRoleId],
      workspaceId,
    });

    return agentDto;
  }

  async findManyAgents({
    workspaceId,
  }: {
    workspaceId: string;
  }): Promise<FlatAgentWithRoleId[]> {
    const { flatAgentMaps, roleIdsByTarget } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatAgentMaps',
        'roleIdsByTarget',
      ]);

    const isVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId,
        metadataName: 'agent',
      });

    return Object.values(flatAgentMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(isVisibleToCaller)
      .map((flatAgent) => {
        const roleId = roleIdsByTarget.agentId[flatAgent.id]?.[0];

        return {
          ...resolveEffectiveAgent(flatAgent),
          roleId: roleId ?? null,
        };
      });
  }

  async findOneAgentById({
    id,
    workspaceId,
  }: {
    workspaceId: string;
    id: string;
  }): Promise<FlatAgentWithRoleId> {
    const { flatAgentMaps, roleIdsByTarget } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatAgentMaps',
        'roleIdsByTarget',
      ]);

    const isVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId,
        metadataName: 'agent',
      });

    const flatAgent = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatAgentMaps,
    });

    if (!isDefined(flatAgent) || !isVisibleToCaller(flatAgent)) {
      throw new AiException(`Agent not found`, AiExceptionCode.AGENT_NOT_FOUND);
    }

    const roleId = roleIdsByTarget.agentId[flatAgent.id]?.[0];

    return { ...resolveEffectiveAgent(flatAgent), roleId: roleId ?? null };
  }

  async createOneAgent({
    input,
    workspaceId,
    authContext,
  }: {
    input: CreateAgentInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<FlatAgentWithRoleId> {
    await this.assertCanAssignRoleOrThrow({
      roleId: input.roleId ?? undefined,
      authContext,
    });

    const {
      flatApplicationMaps,
      flatRoleMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatApplicationMaps',
      'flatRoleMaps',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
    ]);

    const triggers = addAgentTriggerConditionTreesOrThrow({
      triggers: input.triggers,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const flatApplication = isDefined(input.applicationId)
      ? flatApplicationMaps.byId[input.applicationId]
      : undefined;

    const resolvedFlatApplication =
      flatApplication ?? workspaceCustomFlatApplication;

    const { flatAgentToCreate, flatRoleTargetToCreate } =
      fromCreateAgentInputToFlatAgent({
        createAgentInput: {
          ...input,
          ...(isDefined(triggers) && { triggers }),
        },
        workspaceId,
        userWorkspaceId: getUserWorkspaceIdFromAuthContext(authContext),
        flatApplication: resolvedFlatApplication,
        flatRoleMaps,
      });

    await this.metadataPublicationService.assertCanBecomePublicOrThrow({
      from: undefined,
      to: resolveEffectiveAgent(flatAgentToCreate),
      createPermissionFlag: ItemPermissionFlag.AGENT_CREATE,
      authContext,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            agent: {
              flatEntityToCreate: [flatAgentToCreate],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
            roleTarget: {
              flatEntityToCreate: isDefined(flatRoleTargetToCreate)
                ? [flatRoleTargetToCreate]
                : [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while creating agent',
      );
    }

    const { flatAgentMaps: recomputedFlatAgentMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatAgentMaps',
      ]);

    const createdAgent = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: flatAgentToCreate.id,
      flatEntityMaps: recomputedFlatAgentMaps,
    });

    return {
      ...resolveEffectiveAgent(createdAgent),
      roleId: flatRoleTargetToCreate?.roleId ?? null,
    };
  }

  async updateOneAgent({
    input,
    workspaceId,
    authContext,
  }: {
    input: UpdateAgentInput;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<FlatAgentWithRoleId> {
    await this.assertCanAssignRoleOrThrow({
      roleId: input.roleId,
      authContext,
    });

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const {
      flatRoleTargetMaps,
      flatAgentMaps,
      flatRoleMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatRoleTargetMaps',
      'flatAgentMaps',
      'flatRoleMaps',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
    ]);

    const triggers = addAgentTriggerConditionTreesOrThrow({
      triggers: input.triggers,
      storedTriggers: findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: input.id,
        flatEntityMaps: flatAgentMaps,
      })?.triggers,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    const {
      flatAgentToUpdate,
      flatRoleTargetToCreate,
      flatRoleTargetToDelete,
      flatRoleTargetToUpdate,
    } = fromUpdateAgentInputToFlatAgentToUpdate({
      updateAgentInput: { ...input, ...(isDefined(triggers) && { triggers }) },
      flatAgentMaps,
      flatRoleTargetMaps,
      flatRoleMaps,
      callerApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    await this.metadataPublicationService.assertCanBecomePublicOrThrow({
      from: resolveEffectiveAgent(
        findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: input.id,
          flatEntityMaps: flatAgentMaps,
        }),
      ),
      to: resolveEffectiveAgent(flatAgentToUpdate),
      createPermissionFlag: ItemPermissionFlag.AGENT_CREATE,
      authContext,
    });

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            agent: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [flatAgentToUpdate],
            },
            roleTarget: {
              flatEntityToCreate: isDefined(flatRoleTargetToCreate)
                ? [flatRoleTargetToCreate]
                : [],
              flatEntityToDelete: isDefined(flatRoleTargetToDelete)
                ? [flatRoleTargetToDelete]
                : [],
              flatEntityToUpdate: isDefined(flatRoleTargetToUpdate)
                ? [flatRoleTargetToUpdate]
                : [],
            },
          },
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while updating agent',
      );
    }

    const { flatAgentMaps: recomputedFlatAgentMaps, roleIdsByTarget } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatAgentMaps',
        'roleIdsByTarget',
      ]);

    const updatedAgent = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: input.id,
      flatEntityMaps: recomputedFlatAgentMaps,
    });

    return {
      ...resolveEffectiveAgent(updatedAgent),
      roleId: roleIdsByTarget.agentId[flatAgentToUpdate.id]?.[0] ?? null,
    };
  }

  async deleteOneAgent({
    id,
    workspaceId,
    authContext,
  }: {
    id: string;
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<FlatAgentWithRoleId> {
    const deletedAgents = await this.deleteManyAgents({
      ids: [id],
      workspaceId,
      authContext,
    });

    if (deletedAgents.length !== 1) {
      throw new AiException(`Agent not found`, AiExceptionCode.AGENT_NOT_FOUND);
    }

    const [deletedAgent] = deletedAgents;

    return deletedAgent;
  }

  async deleteManyAgents({
    ids,
    workspaceId,
    isSystemBuild = false,
    authContext,
  }: {
    ids: string[];
    workspaceId: string;
    isSystemBuild?: boolean;
    authContext?: WorkspaceAuthContext;
  }): Promise<FlatAgentWithRoleId[]> {
    if (ids.length === 0) {
      return [];
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        {
          workspaceId,
        },
      );

    const {
      flatAgentMaps,
      flatRoleTargetMaps,
      roleIdsByTarget,
      flatNavigationMenuItemMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatAgentMaps',
      'flatRoleTargetMaps',
      'roleIdsByTarget',
      'flatNavigationMenuItemMaps',
    ]);

    const agentsToDelete = ids
      .map((id) =>
        findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: id,
          flatEntityMaps: flatAgentMaps,
        }),
      )
      .filter(isDefined);

    if (agentsToDelete.length === 0) {
      return [];
    }

    const roleTargetsToDelete = agentsToDelete
      .map((agent) =>
        findFlatRoleTargetFromForeignKey({
          flatRoleTargetMaps,
          targetMetadataForeignKey: 'agentId',
          targetId: agent.id,
        }),
      )
      .filter(isDefined);

    const navigationMenuItemsToDelete = agentsToDelete.flatMap((agent) =>
      findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: agent.navigationMenuItemIds,
        flatEntityMaps: flatNavigationMenuItemMaps,
      }),
    );

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            agent: {
              flatEntityToCreate: [],
              flatEntityToDelete: agentsToDelete,
              flatEntityToUpdate: [],
            },
            roleTarget: {
              flatEntityToCreate: [],
              flatEntityToDelete: roleTargetsToDelete,
              flatEntityToUpdate: [],
            },
            navigationMenuItem: {
              flatEntityToCreate: [],
              flatEntityToDelete: navigationMenuItemsToDelete,
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild,
          authContext,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        `Multiple validation errors occurred while deleting agent${ids.length > 1 ? 's' : ''}`,
      );
    }

    return agentsToDelete.map((agent) => ({
      ...resolveEffectiveAgent(agent),
      roleId: roleIdsByTarget.agentId[agent.id]?.[0] ?? null,
    }));
  }

  private async assertCanAssignRoleOrThrow({
    roleId,
    authContext,
  }: {
    roleId: string | null | undefined;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    if (roleId === undefined) {
      return;
    }

    if (
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.ROLES,
      }))
    ) {
      throw buildPermissionFlagDeniedException();
    }
  }
}
