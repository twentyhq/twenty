import { Injectable } from '@nestjs/common';

import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';
import { isDefined, removeUndefinedFields } from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { fromInboxChannelRoleToUniversalFlatRolePermissionFlag } from 'src/engine/core-modules/application/application-manifest/converters/from-inbox-channel-role-to-universal-flat-role-permission-flag.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { addRoleIdsToFlatInboxChannel } from 'src/engine/metadata-modules/inbox-channel/utils/add-role-ids-to-flat-inbox-channel.util';
import { buildInboxChannelViewsToCreateForChannels } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-channel-views-to-create-for-channels.util';
import { buildInboxChannelViewsToCreate } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-channel-views-to-create.util';
import { buildRoleIdsByInboxChannelId } from 'src/engine/metadata-modules/inbox-channel/utils/build-role-ids-by-inbox-channel-id.util';
import { buildInboxChannelRolesToCreate } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-channel-roles-to-create.util';
import { findInboxChannelRoleUniversalIdentifiersOrThrow } from 'src/engine/metadata-modules/inbox-channel/utils/find-inbox-channel-role-universal-identifiers-or-throw.util';
import { findInboxChannelFlatRolePermissionFlags } from 'src/engine/metadata-modules/inbox-channel/utils/find-inbox-channel-flat-role-permission-flags.util';
import { findInboxChannelFlatViews } from 'src/engine/metadata-modules/inbox-channel/utils/find-inbox-channel-flat-views.util';
import { findFlatInboxChannelOrThrow } from 'src/engine/metadata-modules/inbox-channel/utils/find-flat-inbox-channel-or-throw.util';
import { validateInboxChannelNameOrThrow } from 'src/engine/metadata-modules/inbox-channel/utils/validate-inbox-channel-name-or-throw.util';
import { type FlatInboxChannelWithRoleIds } from 'src/engine/metadata-modules/inbox-channel/types/flat-inbox-channel-with-role-ids.type';
import { type FlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { belongsToTwentyStandardApp } from 'src/engine/metadata-modules/utils/belongs-to-twenty-standard-app.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

type ChannelChanges = Partial<
  Pick<FlatInboxChannel, 'name' | 'icon' | 'color' | 'position'>
>;

type ChannelMaps = Pick<
  AllFlatEntityMaps,
  | 'flatAgentChatChannelMaps'
  | 'flatAgentChatChannelRoleMaps'
  | 'flatRoleMaps'
  | 'flatRolePermissionFlagMaps'
>;

@Injectable()
export class InboxChannelMetadataService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async findChannels(
    workspaceId: string,
  ): Promise<FlatInboxChannelWithRoleIds[]> {
    const { flatAgentChatChannelMaps, flatRolePermissionFlagMaps } =
      await this.getChannelMaps(workspaceId);
    const roleIdsByInboxChannelId = buildRoleIdsByInboxChannelId(
      flatRolePermissionFlagMaps,
    );

    return Object.values(flatAgentChatChannelMaps.byUniversalIdentifier)
      .filter(isDefined)
      .map((channel) =>
        addRoleIdsToFlatInboxChannel({
          channel,
          roleIdsByInboxChannelId,
        }),
      )
      .sort(
        (left, right) =>
          left.position - right.position ||
          left.name.localeCompare(right.name) ||
          left.id.localeCompare(right.id),
      );
  }

  async findChannelOrThrow({
    workspaceId,
    channelId,
  }: {
    workspaceId: string;
    channelId: string;
  }): Promise<FlatInboxChannelWithRoleIds> {
    const { flatAgentChatChannelMaps, flatRolePermissionFlagMaps } =
      await this.getChannelMaps(workspaceId);

    return addRoleIdsToFlatInboxChannel({
      channel: findFlatInboxChannelOrThrow({
        flatAgentChatChannelMaps,
        channelId,
      }),
      roleIdsByInboxChannelId: buildRoleIdsByInboxChannelId(
        flatRolePermissionFlagMaps,
      ),
    });
  }

  async createChannel({
    workspaceId,
    name,
    icon,
    color,
    roleIds,
  }: {
    workspaceId: string;
    name: string;
    icon: string | null;
    color: string | null;
    roleIds: string[];
  }): Promise<FlatInboxChannelWithRoleIds> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const channelMaps = await this.getChannelMaps(workspaceId);
    const now = new Date().toISOString();
    const channelId = v7();
    const channelUniversalIdentifier = v4();

    const lastPosition = Math.max(
      -1,
      ...Object.values(
        channelMaps.flatAgentChatChannelMaps.byUniversalIdentifier,
      )
        .filter(isDefined)
        .map(({ position }) => position),
    );

    const roleUniversalIdentifiers =
      findInboxChannelRoleUniversalIdentifiersOrThrow({
        flatRoleMaps: channelMaps.flatRoleMaps,
        roleIds,
      });

    await this.runMigration({
      workspaceId,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      channelsToCreate: [
        {
          id: channelId,
          universalIdentifier: channelUniversalIdentifier,
          name: validateInboxChannelNameOrThrow(name),
          icon,
          color,
          position: lastPosition + 1,
          channelRoleUniversalIdentifiers: [],
          navigationMenuItemUniversalIdentifiers: [],
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
          createdAt: now,
          updatedAt: now,
        },
      ],
      channelRolesToCreate: buildInboxChannelRolesToCreate({
        channelUniversalIdentifier,
        roleUniversalIdentifiers,
        applicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        now,
      }),
      rolePermissionFlagsToCreate: roleUniversalIdentifiers.map(
        (roleUniversalIdentifier) =>
          fromInboxChannelRoleToUniversalFlatRolePermissionFlag({
            inboxChannelUniversalIdentifier: channelUniversalIdentifier,
            roleUniversalIdentifier,
            applicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
            now,
          }),
      ),
      ...buildInboxChannelViewsToCreate({
        channelId,
        applicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
      }),
    });

    return this.findChannelOrThrow({ workspaceId, channelId });
  }

  // Name, icon, color, position and access stay the workspace's own on a
  // channel an application ships, so they are edited the same way
  async updateChannel({
    workspaceId,
    channelId,
    changes,
    getRoleIds,
  }: {
    workspaceId: string;
    channelId: string;
    changes: ChannelChanges;
    getRoleIds?: (currentRoles: FlatRole[]) => string[];
  }): Promise<FlatInboxChannelWithRoleIds> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const channelMaps = await this.getChannelMaps(workspaceId);
    const channel = findFlatInboxChannelOrThrow({
      flatAgentChatChannelMaps: channelMaps.flatAgentChatChannelMaps,
      channelId,
    });
    const now = new Date().toISOString();

    const definedChanges = removeUndefinedFields({
      ...changes,
      ...(isDefined(changes.name)
        ? { name: validateInboxChannelNameOrThrow(changes.name) }
        : {}),
    });

    const currentRolePermissionFlags = findInboxChannelFlatRolePermissionFlags({
      channelUniversalIdentifier: channel.universalIdentifier,
      flatRolePermissionFlagMaps: channelMaps.flatRolePermissionFlagMaps,
    });
    // Computed from the roles compared below, so a role added meanwhile is never deleted
    const roleIds = getRoleIds?.(
      findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: currentRolePermissionFlags.map(({ roleId }) => roleId),
        flatEntityMaps: channelMaps.flatRoleMaps,
      }),
    );

    // Grant roles are workspace-owned copies the application sync maintains
    const grantRoleUniversalIdentifiers = new Set(
      (
        await this.applicationService.findManyInstalledFlatApplications(
          workspaceId,
        )
      ).map((flatApplication) =>
        getApplicationGrantRoleUniversalIdentifier({
          grantedApplicationUniversalIdentifier:
            flatApplication.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        }),
      ),
    );
    const requestedRoleUniversalIdentifiers = isDefined(roleIds)
      ? findInboxChannelRoleUniversalIdentifiersOrThrow({
          flatRoleMaps: channelMaps.flatRoleMaps,
          roleIds,
        })
      : undefined;

    const rolePermissionFlagsToDelete = isDefined(
      requestedRoleUniversalIdentifiers,
    )
      ? currentRolePermissionFlags.filter(
          ({ applicationId, roleUniversalIdentifier }) =>
            applicationId === workspaceCustomFlatApplication.id &&
            !grantRoleUniversalIdentifiers.has(roleUniversalIdentifier) &&
            !requestedRoleUniversalIdentifiers.includes(
              roleUniversalIdentifier,
            ),
        )
      : [];
    const roleUniversalIdentifiersToOpenTo = (
      requestedRoleUniversalIdentifiers ?? []
    ).filter(
      (requestedRoleUniversalIdentifier) =>
        !currentRolePermissionFlags.some(
          ({ roleUniversalIdentifier }) =>
            roleUniversalIdentifier === requestedRoleUniversalIdentifier,
        ),
    );

    // Servers on 2.79 still read inboxChannelRole
    const currentChannelRoles = findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: channel.channelRoleIds,
      flatEntityMaps: channelMaps.flatAgentChatChannelRoleMaps,
    });
    const channelRolesToDelete = currentChannelRoles.filter((channelRole) =>
      rolePermissionFlagsToDelete.some(
        ({ applicationId, roleUniversalIdentifier }) =>
          applicationId === channelRole.applicationId &&
          roleUniversalIdentifier === channelRole.roleUniversalIdentifier,
      ),
    );
    const channelRolesToCreate = buildInboxChannelRolesToCreate({
      channelUniversalIdentifier: channel.universalIdentifier,
      roleUniversalIdentifiers: roleUniversalIdentifiersToOpenTo.filter(
        (roleUniversalIdentifierToOpenTo) =>
          !currentChannelRoles.some(
            ({ roleUniversalIdentifier }) =>
              roleUniversalIdentifier === roleUniversalIdentifierToOpenTo,
          ),
      ),
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      now,
    });

    const isChannelChanged = Object.keys(definedChanges).length > 0;

    if (
      !isChannelChanged &&
      roleUniversalIdentifiersToOpenTo.length === 0 &&
      rolePermissionFlagsToDelete.length === 0
    ) {
      return addRoleIdsToFlatInboxChannel({
        channel,
        roleIdsByInboxChannelId: buildRoleIdsByInboxChannelId(
          channelMaps.flatRolePermissionFlagMaps,
        ),
      });
    }

    await this.runMigration({
      workspaceId,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      channelsToUpdate: isChannelChanged
        ? [{ ...channel, ...definedChanges, updatedAt: now }]
        : [],
      channelRolesToCreate,
      channelRolesToDelete,
      rolePermissionFlagsToCreate: roleUniversalIdentifiersToOpenTo.map(
        (roleUniversalIdentifier) =>
          fromInboxChannelRoleToUniversalFlatRolePermissionFlag({
            inboxChannelUniversalIdentifier: channel.universalIdentifier,
            roleUniversalIdentifier,
            applicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
            now,
          }),
      ),
      rolePermissionFlagsToDelete,
    });

    return this.findChannelOrThrow({ workspaceId, channelId });
  }

  async deleteChannel({
    workspaceId,
    channelId,
  }: {
    workspaceId: string;
    channelId: string;
  }): Promise<FlatInboxChannelWithRoleIds> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const {
      flatAgentChatChannelMaps,
      flatAgentChatChannelRoleMaps,
      flatRolePermissionFlagMaps,
    } = await this.getChannelMaps(workspaceId);
    const { flatNavigationMenuItemMaps, flatViewMaps, flatViewFilterMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatNavigationMenuItemMaps',
            'flatViewMaps',
            'flatViewFilterMaps',
          ],
        },
      );
    const channel = findFlatInboxChannelOrThrow({
      flatAgentChatChannelMaps,
      channelId,
    });

    await this.runMigration({
      workspaceId,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      channelsToDelete: [channel],
      channelRolesToDelete: findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: channel.channelRoleIds,
        flatEntityMaps: flatAgentChatChannelRoleMaps,
      }),
      navigationMenuItemsToDelete: findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: channel.navigationMenuItemIds,
        flatEntityMaps: flatNavigationMenuItemMaps,
      }),
      viewsToDelete: findInboxChannelFlatViews({
        channelId,
        flatViewMaps,
        flatViewFilterMaps,
      }),
    });

    return addRoleIdsToFlatInboxChannel({
      channel,
      roleIdsByInboxChannelId: buildRoleIdsByInboxChannelId(
        flatRolePermissionFlagMaps,
      ),
    });
  }

  // Twenty or the application would bring the channel back on its next sync
  async assertChannelCanBeDeletedOrThrow({
    workspaceId,
    channel,
  }: {
    workspaceId: string;
    channel: FlatInboxChannel;
  }): Promise<void> {
    if (belongsToTwentyStandardApp(channel)) {
      throw new AiException(
        'A standard channel cannot be deleted',
        AiExceptionCode.CHAT_CHANNEL_IS_STANDARD,
      );
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    if (channel.applicationId !== workspaceCustomFlatApplication.id) {
      throw new AiException(
        'A channel an application ships cannot be deleted',
        AiExceptionCode.CHAT_CHANNEL_IS_FROM_APPLICATION,
      );
    }
  }

  async ensureChannelViewsExist(workspaceId: string): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const { flatAgentChatChannelMaps, flatViewMaps, flatViewFilterMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatAgentChatChannelMaps',
            'flatViewMaps',
            'flatViewFilterMaps',
          ],
        },
      );

    const {
      viewsToCreate,
      viewFiltersToCreate,
      viewFieldsToCreate,
      viewSortsToCreate,
    } = buildInboxChannelViewsToCreateForChannels({
      channelIds: Object.values(flatAgentChatChannelMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map(({ id }) => id),
      flatViewMaps,
      flatViewFilterMaps,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    if (viewsToCreate.length === 0) {
      return;
    }

    await this.runMigration({
      workspaceId,
      applicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
      viewsToCreate,
      viewFiltersToCreate,
      viewFieldsToCreate,
      viewSortsToCreate,
    });
  }

  private async getChannelMaps(workspaceId: string): Promise<ChannelMaps> {
    return this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
      {
        workspaceId,
        flatMapsKeys: [
          'flatAgentChatChannelMaps',
          'flatAgentChatChannelRoleMaps',
          'flatRoleMaps',
          'flatRolePermissionFlagMaps',
        ],
      },
    );
  }

  private async runMigration({
    workspaceId,
    applicationUniversalIdentifier,
    channelsToCreate = [],
    channelsToUpdate = [],
    channelsToDelete = [],
    channelRolesToCreate = [],
    channelRolesToDelete = [],
    rolePermissionFlagsToCreate = [],
    rolePermissionFlagsToDelete = [],
    navigationMenuItemsToDelete = [],
    viewsToCreate = [],
    viewFiltersToCreate = [],
    viewFieldsToCreate = [],
    viewSortsToCreate = [],
    viewsToDelete = [],
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    channelsToCreate?: FlatEntityToCreateDeleteUpdate<'agentChatChannel'>['flatEntityToCreate'];
    channelsToUpdate?: FlatInboxChannel[];
    channelsToDelete?: FlatInboxChannel[];
    channelRolesToCreate?: FlatEntityToCreateDeleteUpdate<'agentChatChannelRole'>['flatEntityToCreate'];
    channelRolesToDelete?: FlatInboxChannelRole[];
    rolePermissionFlagsToCreate?: FlatEntityToCreateDeleteUpdate<'rolePermissionFlag'>['flatEntityToCreate'];
    rolePermissionFlagsToDelete?: FlatRolePermissionFlag[];
    navigationMenuItemsToDelete?: FlatNavigationMenuItem[];
    viewsToCreate?: FlatEntityToCreateDeleteUpdate<'view'>['flatEntityToCreate'];
    viewFiltersToCreate?: FlatEntityToCreateDeleteUpdate<'viewFilter'>['flatEntityToCreate'];
    viewFieldsToCreate?: FlatEntityToCreateDeleteUpdate<'viewField'>['flatEntityToCreate'];
    viewSortsToCreate?: FlatEntityToCreateDeleteUpdate<'viewSort'>['flatEntityToCreate'];
    viewsToDelete?: FlatView[];
  }): Promise<void> {
    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            agentChatChannel: {
              flatEntityToCreate: channelsToCreate,
              flatEntityToUpdate: channelsToUpdate,
              flatEntityToDelete: channelsToDelete,
            },
            agentChatChannelRole: {
              flatEntityToCreate: channelRolesToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: channelRolesToDelete,
            },
            rolePermissionFlag: {
              flatEntityToCreate: rolePermissionFlagsToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: rolePermissionFlagsToDelete,
            },
            navigationMenuItem: {
              flatEntityToCreate: [],
              flatEntityToUpdate: [],
              flatEntityToDelete: navigationMenuItemsToDelete,
            },
            view: {
              flatEntityToCreate: viewsToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: viewsToDelete,
            },
            viewFilter: {
              flatEntityToCreate: viewFiltersToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: [],
            },
            viewField: {
              flatEntityToCreate: viewFieldsToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: [],
            },
            viewSort: {
              flatEntityToCreate: viewSortsToCreate,
              flatEntityToUpdate: [],
              flatEntityToDelete: [],
            },
          },
          workspaceId,
          isSystemBuild: false,
          applicationUniversalIdentifier,
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        'Multiple validation errors occurred while saving the channel',
      );
    }
  }
}
