import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';
import { Any } from 'typeorm';

import { PostgresAdvisoryLockService } from 'src/database/typeorm/postgres-advisory-lock.service';
import { InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { InboxChannelMetadataService } from 'src/engine/metadata-modules/inbox-channel/services/inbox-channel-metadata.service';
import { type FlatInboxChannelWithRoleIds } from 'src/engine/metadata-modules/inbox-channel/types/flat-inbox-channel-with-role-ids.type';
import { type InboxChannelRoleDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-role.dto';
import { InboxChannelAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-channel-access.service';
import { InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { isPrincipalBaseAccessRole } from 'src/engine/permissions/principal-base-access-role/utils/is-principal-base-access-role.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { InboxThreadRuleSyncService } from 'src/engine/permissions/inbox-thread-access/services/inbox-thread-rule-sync.service';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';
import { buildInboxChannelDeletionLockKey } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-channel-deletion-lock-key.util';
import { isInboxChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-inbox-channel-open-to-roles.util';
import { lockInboxChannelForThreadWriteOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/lock-inbox-channel-for-thread-write-or-throw.util';
import { throwInboxChannelBusy } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-channel-busy.util';
import { throwInboxChannelsUnavailable } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-channels-unavailable.util';
import { InboxThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-record-event.service';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { STANDARD_INBOX_CHANNEL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-inbox-channel.constant';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceSelectQueryBuilder } from 'src/engine/twenty-orm/query-builder/workspace-select-query-builder';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type ChannelChanges = {
  name?: string;
  icon?: string | null;
  color?: string | null;
  position?: number;
  roleIds?: string[];
};

@Injectable()
export class InboxChannelService {
  private readonly logger = new Logger(InboxChannelService.name);

  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    private readonly channelMetadataService: InboxChannelMetadataService,
    private readonly channelAccessService: InboxChannelAccessService,
    private readonly threadAccessService: InboxThreadAccessService,
    private readonly inboxThreadRuleSyncService: InboxThreadRuleSyncService,
    private readonly sharingService: InboxSharingService,
    private readonly threadRecordEventService: InboxThreadRecordEventService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly postgresAdvisoryLockService: PostgresAdvisoryLockService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectWorkspaceScopedRepository(InboxChannelEntity)
    private readonly channelRepository: WorkspaceScopedRepository<InboxChannelEntity>,
  ) {}

  async findChannels({
    authContext,
    canManageChannels,
  }: {
    authContext: PermissionsAuthContext;
    canManageChannels: boolean;
  }): Promise<(FlatInboxChannelWithRoleIds & { isAccessible: boolean })[]> {
    const [channels, callerRoles] = await Promise.all([
      this.channelMetadataService.findChannels(authContext.workspace.id),
      this.channelAccessService.findCallerRoles(authContext),
    ]);

    return channels
      .map((channel) => ({
        ...channel,
        isAccessible: isInboxChannelOpenToRoles({
          channel,
          ...callerRoles,
        }),
      }))
      .filter(({ isAccessible }) => canManageChannels || isAccessible);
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
    if (!(await this.sharingService.hasChannels(workspaceId))) {
      throwInboxChannelsUnavailable();
    }

    return this.channelMetadataService.createChannel({
      workspaceId,
      name,
      icon,
      color,
      roleIds,
    });
  }

  async updateChannel({
    workspaceId,
    channelId,
    changes: { roleIds, ...changes },
  }: {
    workspaceId: string;
    channelId: string;
    changes: ChannelChanges;
  }): Promise<FlatInboxChannelWithRoleIds> {
    const channel = await this.channelMetadataService.updateChannel({
      workspaceId,
      channelId,
      changes,
      roleIds: isDefined(roleIds)
        ? [
            ...roleIds,
            ...(await this.findMemberRoleIds({ workspaceId, channelId })),
          ]
        : undefined,
    });

    if (isDefined(roleIds)) {
      await this.inboxThreadRuleSyncService.syncWorkspace(workspaceId);
    }

    return channel;
  }

  // A channel's chats would read through nothing once it is gone, so they
  // move to another channel first
  async deleteChannel({
    workspaceId,
    callerAuthContext,
    channelId,
    destinationChannelId,
  }: {
    workspaceId: string;
    callerAuthContext: AgentInboxCallerAuthContext;
    channelId: string;
    destinationChannelId: string | null;
  }): Promise<void> {
    const channel = await this.channelMetadataService.findChannelOrThrow({
      workspaceId,
      channelId,
    });

    await this.channelMetadataService.assertChannelCanBeDeletedOrThrow({
      workspaceId,
      channel,
    });

    if (destinationChannelId === channelId) {
      throw new AiException(
        'A channel cannot move its chats to itself',
        AiExceptionCode.INVALID_CHAT_CHANNEL_DESTINATION,
      );
    }

    if (isDefined(destinationChannelId)) {
      await this.channelAccessService.assertCallerChannelAccessOrThrow({
        authContext: callerAuthContext,
        channelId: destinationChannelId,
      });
    }

    const lockResult = await this.postgresAdvisoryLockService.tryWithLock(
      buildInboxChannelDeletionLockKey({ workspaceId, channelId }),
      async () => {
        const movedThreads = await this.moveChannelThreads({
          workspaceId,
          channelId,
          destinationChannelId,
        });

        await this.threadRecordEventService.emitThreadsUpdated({
          workspaceId,
          threads: movedThreads,
        });

        await this.channelMetadataService.deleteChannel({
          workspaceId,
          channelId,
        });
      },
    );

    if (!lockResult.acquired) {
      throwInboxChannelBusy();
    }
  }

  // A sync or uninstall deletes an application's channels with no destination to ask for
  async moveThreadsOfDeletedChannelsToGeneral({
    workspaceId,
    channelIds,
  }: {
    workspaceId: string;
    channelIds: string[];
  }): Promise<void> {
    const { flatAgentChatChannelMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatAgentChatChannelMaps',
      ]);
    const generalChannel =
      flatAgentChatChannelMaps.byUniversalIdentifier[
        STANDARD_INBOX_CHANNEL.general.universalIdentifier
      ];

    // Only rolling back the channels upgrade removes General, and a retry would not bring it back
    if (!isDefined(generalChannel)) {
      this.logger.warn(
        `No General channel in workspace ${workspaceId}, so threads of deleted channels stay where they are`,
      );

      return;
    }

    // The sync deleted the channels without their locks, so taking each one waits out sends that filed a thread meanwhile
    for (const channelId of channelIds) {
      const lockResult = await this.postgresAdvisoryLockService.tryWithLock(
        buildInboxChannelDeletionLockKey({ workspaceId, channelId }),
        () =>
          this.moveThreads({
            workspaceId,
            sourceChannelIds: [channelId],
            destinationChannelId: generalChannel.id,
          }),
      );

      if (!lockResult.acquired) {
        return throwInboxChannelBusy();
      }

      if (lockResult.value.length > 0) {
        await this.threadRecordEventService.emitThreadsUpdated({
          workspaceId,
          threads: lockResult.value,
        });
      }
    }
  }

  // Channel managers may lack roles settings access, hence this list
  async findAssignableRoles(
    workspaceId: string,
  ): Promise<InboxChannelRoleDTO[]> {
    const { flatRoleMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatRoleMaps'],
    );

    return Object.values(flatRoleMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((role) => role.canBeAssignedToUsers)
      .map(({ id, label, icon, canAccessAllInboxChannels }) => ({
        id,
        label,
        icon,
        canAccessAllInboxChannels,
        canAccessAllAgentChatChannels: canAccessAllInboxChannels,
      }))
      .sort((left, right) => left.label.localeCompare(right.label));
  }

  // A list of roles says nothing of the people the channel is shared with
  private async findMemberRoleIds({
    workspaceId,
    channelId,
  }: {
    workspaceId: string;
    channelId: string;
  }): Promise<string[]> {
    const [{ roleIds }, { flatRoleMaps }] = await Promise.all([
      this.channelMetadataService.findChannelOrThrow({
        workspaceId,
        channelId,
      }),
      this.workspaceCacheService.getOrRecompute(workspaceId, ['flatRoleMaps']),
    ]);

    return findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: roleIds,
      flatEntityMaps: flatRoleMaps,
    })
      .filter(isPrincipalBaseAccessRole)
      .map(({ id }) => id);
  }

  // Moved chats keep their channel status
  private async moveChannelThreads({
    workspaceId,
    channelId,
    destinationChannelId,
  }: {
    workspaceId: string;
    channelId: string;
    destinationChannelId: string | null;
  }): Promise<
    {
      before: InboxThreadWorkspaceEntity;
      after: InboxThreadWorkspaceEntity;
    }[]
  > {
    const [doesSourceChannelExist, doesSourceChannelHaveThreads] =
      await Promise.all([
        this.channelRepository.existsBy(workspaceId, { id: channelId }),
        this.threadRepository.existsBy(workspaceId, { channelId }),
      ]);

    if (!doesSourceChannelExist) {
      throw new AiException(
        'Chat channel not found',
        AiExceptionCode.CHAT_CHANNEL_NOT_FOUND,
      );
    }

    if (!doesSourceChannelHaveThreads) {
      return [];
    }

    if (!isDefined(destinationChannelId)) {
      throw new AiException(
        'The channel still has chats',
        AiExceptionCode.CHAT_CHANNEL_NOT_EMPTY,
      );
    }

    return this.moveThreads({
      workspaceId,
      sourceChannelIds: [channelId],
      destinationChannelId,
    });
  }

  private async moveThreads({
    workspaceId,
    sourceChannelIds,
    destinationChannelId,
  }: {
    workspaceId: string;
    sourceChannelIds: string[];
    destinationChannelId: string;
  }): Promise<
    {
      before: InboxThreadWorkspaceEntity;
      after: InboxThreadWorkspaceEntity;
    }[]
  > {
    const { threadsBefore, threadsAfter } =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        async (transactionScope) => {
          await lockInboxChannelForThreadWriteOrThrow({
            transactionScope,
            channelRepository: this.channelRepository,
            workspaceId,
            channelId: destinationChannelId,
          });

          const threadRepository =
            transactionScope.getRepositoryWithoutPermissionChecks<InboxThreadWorkspaceEntity>(
              'inboxThread',
              { shouldSkipEventEmission: true },
            );
          const threadsBefore = await threadRepository.find({
            where: { channelId: Any(sourceChannelIds) },
            withDeleted: true,
          });
          const movedThreadIds = threadsBefore.map(({ id }) => id);

          await WorkspaceSelectQueryBuilder.toMutationQueryBuilder(
            threadRepository
              .createQueryBuilder()
              .where({ channelId: Any(sourceChannelIds) })
              .withDeleted(),
            'update',
          )
            .set({ channelId: destinationChannelId })
            .returning(['id'])
            .execute();

          const threadsAfter = await threadRepository.find({
            where: { id: Any(movedThreadIds) },
            withDeleted: true,
          });

          await this.threadAccessService.recomputeThreadsAccess({
            workspaceId,
            threadIds: movedThreadIds,
            participantIds: [],
            transactionScope,
          });

          return { threadsBefore, threadsAfter };
        },
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );
    const threadAfterById = new Map(
      threadsAfter.map((threadAfter) => [threadAfter.id, threadAfter]),
    );

    return threadsBefore.flatMap((before) => {
      const after = threadAfterById.get(before.id);

      return isDefined(after) ? [{ before, after }] : [];
    });
  }
}
