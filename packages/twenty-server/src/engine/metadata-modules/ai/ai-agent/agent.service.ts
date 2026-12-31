import { Injectable } from '@nestjs/common';

import {
  agentHumanReviewSchema,
  type AgentHumanReview,
} from 'twenty-shared/ai';
import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { findFlatRoleTargetFromForeignKey } from 'src/engine/metadata-modules/flat-role-target/utils/find-flat-role-target-from-foreign-key.util';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type CreateAgentInput } from 'src/engine/metadata-modules/ai/ai-agent/dtos/create-agent.input';
import { type UpdateAgentInput } from 'src/engine/metadata-modules/ai/ai-agent/dtos/update-agent.input';
import { fromCreateAgentInputToFlatAgent } from 'src/engine/metadata-modules/ai/ai-agent/utils/from-create-agent-input-to-flat-agent.util';
import { fromUpdateAgentInputToFlatAgentToUpdate } from 'src/engine/metadata-modules/ai/ai-agent/utils/from-update-agent-input-to-flat-agent-to-update.util';
import { FlatAgentWithRoleId } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

import { AgentAccessService } from 'src/engine/metadata-modules/ai/ai-agent/services/agent-access.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { MetadataPublicationService } from 'src/engine/permissions/metadata-permissions/services/metadata-publication.service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { InboxChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-access.service';
import { throwInboxChannelNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-channel-not-found.util';

@Injectable()
export class AgentService {
  constructor(
    private readonly agentAccessService: AgentAccessService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly metadataPublicationService: MetadataPublicationService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
    private readonly inboxChannelAccessService: InboxChannelAccessService,
  ) {}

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

    const { flatApplicationMaps, flatRoleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
        'flatRoleMaps',
      ]);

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
        createAgentInput: input,
        workspaceId,
        userWorkspaceId: getUserWorkspaceIdFromAuthContext(authContext),
        creatorWorkspaceMemberId:
          isDefined(authContext) && isUserAuthContext(authContext)
            ? authContext.workspaceMemberId
            : undefined,
        flatApplication: resolvedFlatApplication,
        flatRoleMaps,
      });

    await this.assertCanAskReviewerOrThrow({
      from: null,
      to: flatAgentToCreate.humanReview,
      authContext,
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
    await this.agentAccessService.findPermittedAgentOrThrow({
      agentId: input.id,
      workspaceId,
      permissionFlag: ItemPermissionFlag.AGENT_UPDATE,
      authContext,
    });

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

    const { flatRoleTargetMaps, flatAgentMaps, flatRoleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleTargetMaps',
        'flatAgentMaps',
        'flatRoleMaps',
      ]);

    const {
      flatAgentToUpdate,
      flatRoleTargetToCreate,
      flatRoleTargetToDelete,
      flatRoleTargetToUpdate,
    } = fromUpdateAgentInputToFlatAgentToUpdate({
      updateAgentInput: input,
      flatAgentMaps,
      flatRoleTargetMaps,
      flatRoleMaps,
      callerApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    const currentAgent = resolveEffectiveAgent(
      findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: input.id,
        flatEntityMaps: flatAgentMaps,
      }),
    );
    const updatedEffectiveAgent = resolveEffectiveAgent(flatAgentToUpdate);

    await this.assertCanAskReviewerOrThrow({
      from: currentAgent.humanReview,
      to: updatedEffectiveAgent.humanReview,
      authContext,
    });

    await this.metadataPublicationService.assertCanBecomePublicOrThrow({
      from: currentAgent,
      to: updatedEffectiveAgent,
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
    await this.agentAccessService.findPermittedAgentOrThrow({
      agentId: id,
      workspaceId,
      permissionFlag: ItemPermissionFlag.AGENT_DELETE,
      authContext,
    });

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

  private async assertCanAskReviewerOrThrow({
    from,
    to,
    authContext,
  }: {
    from: AgentHumanReview | null;
    to: AgentHumanReview | null;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    if (
      !agentHumanReviewSchema.safeParse(to).success ||
      to?.reviewer.type !== 'INBOX_CHANNEL'
    ) {
      return;
    }

    const { inboxChannelId } = to.reviewer;
    const isReviewerUnchanged =
      from?.reviewer.type === 'INBOX_CHANNEL' &&
      from.reviewer.inboxChannelId === inboxChannelId;

    if (isReviewerUnchanged) {
      return;
    }

    if (!isDefined(authContext)) {
      return throwInboxChannelNotFound();
    }

    await this.inboxChannelAccessService.assertCallerChannelAccessOrThrow({
      authContext,
      channelId: inboxChannelId,
    });
  }
}
