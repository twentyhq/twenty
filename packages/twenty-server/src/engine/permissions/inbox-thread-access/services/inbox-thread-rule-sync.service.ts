import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import {
  buildWorkspaceLockKey,
  WORKSPACE_LOCK_OPTIONS,
} from 'src/engine/core-modules/workspace/constants/workspace-lock.constant';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { UpgradeSequenceReaderService } from 'src/engine/core-modules/upgrade/services/upgrade-sequence-reader.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { BACKFILL_CHAT_MEMBERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-78/backfill-chat-members-upgrade-command-name.constant';
import { type FlatRowLevelPermissionRuleMaps } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-rule-maps.type';
import { INBOX_THREAD_PARTICIPANT_RULE_SEED } from 'src/engine/permissions/internal/inbox-thread-access/constants/inbox-thread-participant-rule-seed.constant';
import { buildInboxThreadRuleUniversalIdentifier } from 'src/engine/permissions/internal/inbox-thread-access/utils/build-inbox-thread-rule-universal-identifier.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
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
    private readonly upgradeMigrationService: UpgradeMigrationService,
    private readonly upgradeSequenceReaderService: UpgradeSequenceReaderService,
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
      flatRowLevelPermissionRuleMaps,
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
      'flatRowLevelPermissionRuleMaps',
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

    const isParticipantRuleKept = await this.isParticipantRuleKept({
      workspaceId,
      principals,
      flatRowLevelPermissionRuleMaps,
    });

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

  // Remove once 2.78 leaves the cross-upgrade window
  private async isParticipantRuleKept({
    workspaceId,
    principals,
    flatRowLevelPermissionRuleMaps,
  }: {
    workspaceId: string;
    principals: BaseAccessRolePrincipal[];
    flatRowLevelPermissionRuleMaps: FlatRowLevelPermissionRuleMaps;
  }): Promise<boolean> {
    const hasParticipantRule = principals.some((principal) =>
      isDefined(
        flatRowLevelPermissionRuleMaps.byUniversalIdentifier[
          buildInboxThreadRuleUniversalIdentifier({
            roleUniversalIdentifier:
              getPrincipalBaseAccessRoleUniversalIdentifier({ principal }),
            seed: INBOX_THREAD_PARTICIPANT_RULE_SEED,
            kind: 'rule',
          })
        ],
      ),
    );

    if (!hasParticipantRule) {
      return false;
    }

    const lastCommand = (
      await this.upgradeMigrationService.getWorkspaceLastAttemptedCommandName([
        workspaceId,
      ])
    ).get(workspaceId);

    if (!isDefined(lastCommand)) {
      return false;
    }

    // Workspaces created after the backfill start past it, with no record of it
    const stepNames = this.upgradeSequenceReaderService.getUpgradeStepNames();
    const backfillIndex = stepNames.indexOf(
      BACKFILL_CHAT_MEMBERS_UPGRADE_COMMAND_NAME,
    );
    const lastCommandIndex = stepNames.indexOf(lastCommand.name);

    return (
      lastCommandIndex < backfillIndex ||
      (lastCommandIndex === backfillIndex && lastCommand.status !== 'completed')
    );
  }
}
