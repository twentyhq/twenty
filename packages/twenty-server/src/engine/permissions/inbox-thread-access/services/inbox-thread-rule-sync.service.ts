import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import {
  buildWorkspaceLockKey,
  WORKSPACE_LOCK_OPTIONS,
} from 'src/engine/core-modules/workspace/constants/workspace-lock.constant';
import { UpgradeStatusService } from 'src/engine/core-modules/upgrade/services/upgrade-status.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { BACKFILL_CHAT_MEMBERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-78/backfill-chat-members-upgrade-command-name.constant';
import { INBOX_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/internal/inbox-thread-access/constants/inbox-object-universal-identifiers.constant';
import { buildInboxThreadPrincipalObjectRecordsPermissions } from 'src/engine/permissions/internal/inbox-thread-access/utils/build-inbox-thread-principal-object-records-permissions.util';
import { findInboxThreadAccessibleChannelIdsByApplicationId } from 'src/engine/permissions/internal/inbox-thread-access/utils/find-inbox-thread-accessible-channel-ids-by-application-id.util';
import { findInboxThreadAccessibleChannelIdsByUserWorkspaceId } from 'src/engine/permissions/internal/inbox-thread-access/utils/find-inbox-thread-accessible-channel-ids-by-user-workspace-id.util';
import { PrincipalBaseAccessRoleService } from 'src/engine/permissions/principal-base-access-role/services/principal-base-access-role.service';
import { buildPrincipalBaseAccessRoleObjectsRecordsPermissions } from 'src/engine/permissions/internal/principal-base-access-role/utils/build-principal-base-access-role-objects-records-permissions.util';
import { getBaseAccessRolePrincipals } from 'src/engine/permissions/internal/principal-base-access-role/utils/get-base-access-role-principals.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class InboxThreadRuleSyncService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalBaseAccessRoleService: PrincipalBaseAccessRoleService,
    private readonly cacheLockService: CacheLockService,
    private readonly upgradeStatusService: UpgradeStatusService,
  ) {}

  async syncWorkspace(workspaceId: string): Promise<void> {
    await this.cacheLockService.withLock(
      () => this.syncExistingWorkspace(workspaceId),
      buildWorkspaceLockKey(workspaceId),
      WORKSPACE_LOCK_OPTIONS,
    );
  }

  private async syncExistingWorkspace(workspaceId: string): Promise<void> {
    const workspace = await this.workspaceRepository.findOneBy({
      id: workspaceId,
    });

    if (!isDefined(workspace)) {
      return;
    }

    await this.writeRules(workspaceId);
  }

  private async writeRules(workspaceId: string): Promise<void> {
    const {
      flatWorkspaceMemberMaps,
      flatApplicationMaps,
      roleIdsByTarget,
      flatObjectMetadataMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      rolesAccess,
      flatAgentChatChannelMaps,
      flatAgentChatChannelRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
      'flatApplicationMaps',
      'roleIdsByTarget',
      'flatObjectMetadataMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'rolesAccess',
      'flatAgentChatChannelMaps',
      'flatAgentChatChannelRoleMaps',
    ]);

    const inboxChannelIdsByUserWorkspaceId =
      findInboxThreadAccessibleChannelIdsByUserWorkspaceId({
        userWorkspaceIds: Object.keys(
          flatWorkspaceMemberMaps.idByUserWorkspaceId,
        ),
        flatRoleMaps,
        flatRoleTargetMaps,
        rolesAccess,
        flatAgentChatChannelMaps,
        flatAgentChatChannelRoleMaps,
      });
    const allInboxChannelIds = Object.values(
      flatAgentChatChannelMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .map(({ id }) => id);
    const principals = getBaseAccessRolePrincipals({
      flatWorkspaceMemberMaps,
      flatApplicationMaps,
      roleIdsByTarget,
    });
    const inboxChannelIdsByApplicationId =
      findInboxThreadAccessibleChannelIdsByApplicationId({
        applicationIds: principals.flatMap((principal) =>
          principal.type === 'application' ? [principal.applicationId] : [],
        ),
        roleIdsByTarget,
        flatRoleMaps,
        rolesAccess,
        flatAgentChatChannelMaps,
        flatAgentChatChannelRoleMaps,
      });

    // TODO(@FelixMalfait): remove the participant rule once 2.78 leaves the cross-upgrade window
    const isParticipantRuleKept =
      !(await this.upgradeStatusService.hasWorkspaceCompletedCommand({
        workspaceId,
        commandName: BACKFILL_CHAT_MEMBERS_UPGRADE_COMMAND_NAME,
      }));

    await this.principalBaseAccessRoleService.syncPrincipalBaseAccessRoles({
      workspaceId,
      objectUniversalIdentifiers: INBOX_OBJECT_UNIVERSAL_IDENTIFIERS,
      principalBaseAccessRoles: principals.map((principal) => ({
        principal,
        recordsPermissions: {
          objects: buildPrincipalBaseAccessRoleObjectsRecordsPermissions({
            objectUniversalIdentifiers: INBOX_OBJECT_UNIVERSAL_IDENTIFIERS,
            flatObjectMetadataMaps,
            objectsRecordsPermissions:
              buildInboxThreadPrincipalObjectRecordsPermissions({
                principal,
                inboxChannelIdsByUserWorkspaceId,
                inboxChannelIdsByApplicationId,
                allInboxChannelIds,
                isParticipantRuleKept,
              }),
          }),
        },
      })),
    });
  }
}
