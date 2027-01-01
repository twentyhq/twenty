import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type InboxChannelSharingDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-sharing.dto';
import { buildInboxChannelShares } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-channel-shares.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { InboxChannelMetadataService } from 'src/engine/metadata-modules/inbox-channel/services/inbox-channel-metadata.service';
import { findFlatInboxChannelOrThrow } from 'src/engine/metadata-modules/inbox-channel/utils/find-flat-inbox-channel-or-throw.util';
import { InboxThreadRuleSyncService } from 'src/engine/permissions/inbox-thread-access/services/inbox-thread-rule-sync.service';
import { type RecordSharePrincipalInput } from 'src/engine/permissions/record-share/dtos/record-sharing.dto';
import { findPrincipalBaseAccessFlatRole } from 'src/engine/permissions/principal-base-access-role/utils/find-principal-base-access-flat-role.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type SharingWorkspace = Pick<
  WorkspaceEntity,
  'id' | 'workspaceCustomApplicationId'
>;

type InboxChannelSharingArgs = {
  workspace: SharingWorkspace;
  channelId: string;
};

type InboxChannelShareArgs = InboxChannelSharingArgs & {
  principal: RecordSharePrincipalInput;
};

@Injectable()
export class InboxChannelSharingService {
  constructor(
    private readonly channelMetadataService: InboxChannelMetadataService,
    private readonly inboxThreadRuleSyncService: InboxThreadRuleSyncService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly cacheLockService: CacheLockService,
  ) {}

  async findSharing({
    workspace,
    channelId,
  }: InboxChannelSharingArgs): Promise<InboxChannelSharingDTO> {
    const {
      flatAgentChatChannelMaps,
      flatAgentChatChannelRoleMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatWorkspaceMemberMaps,
      roleIdsByTarget,
      rolesAccess,
    } = await this.workspaceCacheService.getOrRecompute(workspace.id, [
      'flatAgentChatChannelMaps',
      'flatAgentChatChannelRoleMaps',
      'flatRoleMaps',
      'flatRoleTargetMaps',
      'flatWorkspaceMemberMaps',
      'roleIdsByTarget',
      'rolesAccess',
    ]);
    const { channelRoleIds } = findFlatInboxChannelOrThrow({
      flatAgentChatChannelMaps,
      channelId,
    });
    const flatRoles = Object.values(flatRoleMaps.byUniversalIdentifier).filter(
      isDefined,
    );

    return {
      roles: flatRoles
        .filter(({ canBeAssignedToUsers }) => canBeAssignedToUsers)
        .map(({ id, label }) => ({ id, label })),
      shares: buildInboxChannelShares({
        flatRoles,
        flatInboxChannelRoles: findManyFlatEntityByIdInFlatEntityMaps({
          flatEntityIds: channelRoleIds,
          flatEntityMaps: flatAgentChatChannelRoleMaps,
        }),
        flatRoleTargetMaps,
        flatWorkspaceMemberMaps,
        roleIdsByTarget,
        rolesAccess,
        workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
      }),
    };
  }

  async setShare(args: InboxChannelShareArgs): Promise<InboxChannelSharingDTO> {
    return this.changeRoleIds({
      ...args,
      getRoleIds: ({ roleIds, principalRoleId }) => [
        ...roleIds,
        principalRoleId,
      ],
    });
  }

  async removeShare(
    args: InboxChannelShareArgs,
  ): Promise<InboxChannelSharingDTO> {
    return this.changeRoleIds({
      ...args,
      getRoleIds: ({ roleIds, principalRoleId }) =>
        roleIds.filter((roleId) => roleId !== principalRoleId),
    });
  }

  private async changeRoleIds({
    workspace,
    channelId,
    principal,
    getRoleIds,
  }: InboxChannelShareArgs & {
    getRoleIds: (args: {
      roleIds: string[];
      principalRoleId: string;
    }) => string[];
  }): Promise<InboxChannelSharingDTO> {
    const principalRoleId = await this.findPrincipalRoleIdOrThrow({
      workspace,
      principal,
    });

    // The channel saves its roles as a whole, so overlapping changes would undo each other
    await this.cacheLockService.withLock(async () => {
      const { roleIds } = await this.channelMetadataService.findChannelOrThrow({
        workspaceId: workspace.id,
        channelId,
      });

      await this.channelMetadataService.updateChannel({
        workspaceId: workspace.id,
        channelId,
        changes: {},
        roleIds: getRoleIds({ roleIds, principalRoleId }),
      });
    }, `inbox-channel-share:${workspace.id}:${channelId}`);

    await this.inboxThreadRuleSyncService.syncWorkspace(workspace.id);

    return this.findSharing({ workspace, channelId });
  }

  private async findPrincipalRoleIdOrThrow({
    workspace,
    principal: { roleId, workspaceMemberId },
  }: Pick<InboxChannelShareArgs, 'workspace' | 'principal'>): Promise<string> {
    if (isDefined(roleId) === isDefined(workspaceMemberId)) {
      throw new AiException(
        'A channel share names exactly one of roleId or workspaceMemberId',
        AiExceptionCode.INVALID_CHAT_CHANNEL_ROLE,
        {
          userFriendlyMessage: msg`Choose one person or one role to share with.`,
        },
      );
    }

    const principalRoleId = isDefined(workspaceMemberId)
      ? await this.findMemberRoleId({ workspace, workspaceMemberId })
      : await this.findAssignableRoleId({ workspace, roleId });

    if (!isDefined(principalRoleId)) {
      throw new AiException(
        'A channel can only be shared with a member or an assignable role of its workspace',
        AiExceptionCode.INVALID_CHAT_CHANNEL_ROLE,
        {
          userFriendlyMessage: msg`This person or role can't be added to a channel.`,
        },
      );
    }

    return principalRoleId;
  }

  private async findAssignableRoleId({
    workspace,
    roleId,
  }: {
    workspace: SharingWorkspace;
    roleId: string | undefined;
  }): Promise<string | undefined> {
    const { flatRoleMaps } = await this.workspaceCacheService.getOrRecompute(
      workspace.id,
      ['flatRoleMaps'],
    );
    const flatRole = isDefined(roleId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: roleId,
          flatEntityMaps: flatRoleMaps,
        })
      : undefined;

    return flatRole?.canBeAssignedToUsers ? flatRole.id : undefined;
  }

  private async findMemberRoleId(args: {
    workspace: SharingWorkspace;
    workspaceMemberId: string;
  }): Promise<string | undefined> {
    const memberRoleId = await this.findExistingMemberRoleId(args);

    if (isDefined(memberRoleId)) {
      return memberRoleId;
    }

    // Creates the individual role of a member who does not have one yet
    await this.inboxThreadRuleSyncService.syncWorkspace(args.workspace.id);

    return this.findExistingMemberRoleId(args);
  }

  private async findExistingMemberRoleId({
    workspace,
    workspaceMemberId,
  }: {
    workspace: SharingWorkspace;
    workspaceMemberId: string;
  }): Promise<string | undefined> {
    const { flatRoleMaps, flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspace.id, [
        'flatRoleMaps',
        'flatWorkspaceMemberMaps',
      ]);
    const flatWorkspaceMember = flatWorkspaceMemberMaps.byId[workspaceMemberId];

    if (
      !isDefined(flatWorkspaceMember) ||
      isDefined(flatWorkspaceMember.deletedAt)
    ) {
      return undefined;
    }

    const userWorkspaceId =
      flatWorkspaceMemberMaps.userWorkspaceIdByUserId[
        flatWorkspaceMember.userId
      ];

    return isDefined(userWorkspaceId)
      ? findPrincipalBaseAccessFlatRole({
          flatRoleMaps,
          principal: { type: 'userWorkspace', userWorkspaceId },
          workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
        })?.id
      : undefined;
  }
}
