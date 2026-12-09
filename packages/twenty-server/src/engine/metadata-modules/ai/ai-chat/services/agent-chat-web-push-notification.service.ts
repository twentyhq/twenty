import { Injectable, Logger } from '@nestjs/common';

import {
  type AgentChatInboxState,
  getInboxThreadQuestionOwnerId,
  INBOX_PREFERENCE_DEFINITIONS,
  type InboxAttentionPreferences,
  type InboxPreferenceKey,
  isAgentChatMentionUnresolved,
} from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { TabPresenceService } from 'src/engine/core-modules/tab-presence/services/tab-presence.service';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { type WebPushSubscriptionEntity } from 'src/engine/core-modules/web-push/web-push-subscription.entity';
import { WebPushService } from 'src/engine/core-modules/web-push/services/web-push.service';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type SendAgentChatWebPushNotificationsJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-agent-chat-web-push-notifications-job.types';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { InboxAttentionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-attention.service';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { type AgentChatWebPushEvent } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-web-push-event.type';
import { buildAgentChatWebPushNotification } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-web-push-notification.util';
import { getAgentChatWebPushPreferenceKey } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-chat-web-push-preference-key.util';
import { isAgentChatWebPushEventOutdated } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-agent-chat-web-push-event-outdated.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { toIsoStringOrNull } from 'src/utils/date/toIsoStringOrNull';

const RENOTIFY_COOLDOWN_MS = 15_000;
const ALERTED_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AgentChatWebPushNotificationService {
  private readonly logger = new Logger(
    AgentChatWebPushNotificationService.name,
  );

  constructor(
    @InjectAgentHistoryRepository('agentChatThread')
    private readonly threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>,
    @InjectCacheStorage(CacheStorageNamespace.EngineWebPush)
    private readonly cacheStorageService: CacheStorageService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly i18nService: I18nService,
    private readonly inboxAttentionService: InboxAttentionService,
    private readonly sharingService: AgentChatSharingService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly webPushService: WebPushService,
    private readonly tabPresenceService: TabPresenceService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async sendWebPushNotifications({
    workspaceId,
    threadId,
    event,
  }: SendAgentChatWebPushNotificationsJobData): Promise<void> {
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    if (workspace?.activationStatus !== WorkspaceActivationStatus.ACTIVE) {
      return;
    }

    const thread = await this.threadRepository.findOne(workspaceId, {
      where: { id: threadId },
    });

    if (
      !isDefined(thread) ||
      isDefined(thread.deletedAt) ||
      isAgentChatWebPushEventOutdated({ event, thread })
    ) {
      return;
    }

    const participants = await this.findParticipants({
      workspaceId,
      threadId: thread.id,
    });
    const workspaceMemberIdsWithUnalertedMention =
      await this.claimUnalertedMentions({
        workspaceId,
        threadId: thread.id,
        participants,
        event,
      });
    const focusedWorkspaceMemberIds =
      await this.tabPresenceService.findWorkspaceMemberIdsWithFocusedTab({
        workspaceId,
        workspaceMemberIds: [...participants.keys()],
      });
    const unfocusedWorkspaceMemberIds = [...participants.keys()].filter(
      (workspaceMemberId) => !focusedWorkspaceMemberIds.has(workspaceMemberId),
    );

    if (unfocusedWorkspaceMemberIds.length === 0) {
      return;
    }

    const workspaceMemberById = await this.findWorkspaceMembersById({
      workspaceId,
      workspaceMemberIds: [
        ...unfocusedWorkspaceMemberIds,
        thread.lastMessageSenderWorkspaceMemberId,
        thread.directMessageFirstWorkspaceMemberId,
        thread.directMessageSecondWorkspaceMemberId,
        event.kind === 'ASSIGNMENT' ? event.assignerWorkspaceMemberId : null,
      ].filter(isDefined),
    });
    const inboxNotificationSettingsByUserId =
      await this.userWorkspaceService.findInboxNotificationSettingsByUserId({
        workspaceId,
        userIds: unfocusedWorkspaceMemberIds
          .map(
            (workspaceMemberId) =>
              workspaceMemberById[workspaceMemberId]?.userId,
          )
          .filter(isDefined),
      });
    const questionOwnerId = getInboxThreadQuestionOwnerId({
      assigneeId: thread.assigneeId,
      ownerWorkspaceMemberId: thread.workspaceMemberId,
    });
    const hasUnalertedQuestion =
      event.kind === 'MESSAGE' &&
      isDefined(thread.pendingQuestionMessageId) &&
      isDefined(questionOwnerId) &&
      unfocusedWorkspaceMemberIds.includes(questionOwnerId) &&
      (await this.claimUnalertedQuestion({
        workspaceId,
        thread,
        workspaceMemberId: questionOwnerId,
      }));
    const recipients = unfocusedWorkspaceMemberIds.flatMap(
      (workspaceMemberId) => {
        const workspaceMember = workspaceMemberById[workspaceMemberId];
        const participant = participants.get(workspaceMemberId);
        const inboxNotificationSettings = isDefined(workspaceMember)
          ? inboxNotificationSettingsByUserId[workspaceMember.userId]
          : undefined;

        if (
          !isDefined(workspaceMember) ||
          !isDefined(participant) ||
          !isDefined(inboxNotificationSettings)
        ) {
          return [];
        }

        const preferenceKey = getAgentChatWebPushPreferenceKey({
          event,
          thread,
          workspaceMemberId,
          participant,
          preferences: inboxNotificationSettings.inboxAttentionPreferences,
          hasUnalertedMention:
            workspaceMemberIdsWithUnalertedMention.has(workspaceMemberId),
          hasUnalertedQuestion:
            hasUnalertedQuestion && workspaceMemberId === questionOwnerId,
        });

        return isDefined(preferenceKey)
          ? [
              {
                workspaceMember,
                preferenceKey,
                preferences:
                  inboxNotificationSettings.inboxAttentionPreferences,
                isPreviewEnabled:
                  inboxNotificationSettings.isInboxNotificationPreviewEnabled,
              },
            ]
          : [];
      },
    );

    if (recipients.length === 0) {
      return;
    }

    const webPushSubscriptionsByUserId =
      await this.webPushService.findWebPushSubscriptionsByUserId({
        workspaceId,
        userIds: recipients.map(
          ({ workspaceMember }) => workspaceMember.userId,
        ),
      });

    for (const {
      workspaceMember,
      preferenceKey,
      preferences,
      isPreviewEnabled,
    } of recipients) {
      const webPushSubscriptions =
        webPushSubscriptionsByUserId[workspaceMember.userId];

      if (!isNonEmptyArray(webPushSubscriptions)) {
        continue;
      }

      try {
        await this.sendWebPushNotificationToRecipient({
          workspaceId,
          thread,
          event,
          recipient: workspaceMember,
          preferenceKey,
          preferences,
          isPreviewEnabled,
          webPushSubscriptions,
          workspaceMemberById,
          assistantDisplayName: workspace.aiChatAssistantProfile.displayName,
        });
      } catch (error) {
        this.logger.warn(
          `Could not send the push notification of thread ${thread.id} to workspace member ${workspaceMember.id} in workspace ${workspaceId}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  private async sendWebPushNotificationToRecipient({
    workspaceId,
    thread,
    event,
    recipient,
    preferenceKey,
    preferences,
    isPreviewEnabled,
    webPushSubscriptions,
    workspaceMemberById,
    assistantDisplayName,
  }: {
    workspaceId: string;
    thread: AgentChatThreadWorkspaceEntity;
    event: AgentChatWebPushEvent;
    recipient: Pick<FlatWorkspaceMember, 'id' | 'userId' | 'locale'>;
    preferenceKey: InboxPreferenceKey;
    preferences: InboxAttentionPreferences;
    isPreviewEnabled: boolean;
    webPushSubscriptions: WebPushSubscriptionEntity[];
    workspaceMemberById: Partial<Record<string, FlatWorkspaceMember>>;
    assistantDisplayName: string;
  }): Promise<void> {
    const authContext = await this.sharingService.getAuthContextOrThrow({
      workspaceId,
      workspaceMemberId: recipient.id,
    });
    const [readableThreadId] =
      await this.sharingService.findCallerReadableThreadIds({
        authContext,
        threadIds: [thread.id],
      });

    if (!isDefined(readableThreadId)) {
      return;
    }

    const badgeCount = await this.inboxAttentionService.countInboxAttention({
      authContext,
      preferences,
    });
    const isOutsideRenotifyCooldown =
      await this.cacheStorageService.setIfAbsent(
        `agent-chat-renotify-cooldown:${workspaceId}:${thread.id}:${recipient.id}`,
        true,
        RENOTIFY_COOLDOWN_MS,
      );

    await this.webPushService.sendNotification({
      workspaceId,
      userId: recipient.userId,
      webPushSubscriptions,
      notification: {
        ...buildAgentChatWebPushNotification({
          i18n: this.i18nService.getI18nInstance(recipient.locale),
          thread,
          recipientWorkspaceMemberId: recipient.id,
          workspaceMemberById,
          isPreviewEnabled,
          assistantDisplayName,
          preferenceKey,
          event,
        }),
        renotify:
          INBOX_PREFERENCE_DEFINITIONS[preferenceKey].isAlwaysRealerted ||
          isOutsideRenotifyCooldown,
        badgeCount,
      },
    });
  }

  private async claimUnalertedMentions({
    workspaceId,
    threadId,
    participants,
    event,
  }: {
    workspaceId: string;
    threadId: string;
    participants: Map<string, AgentChatInboxState>;
    event: AgentChatWebPushEvent;
  }): Promise<Set<string>> {
    if (event.kind !== 'MESSAGE') {
      return new Set();
    }

    const claimedWorkspaceMemberIds = await Promise.all(
      [...participants].map(async ([workspaceMemberId, participant]) => {
        if (!isAgentChatMentionUnresolved(participant)) {
          return null;
        }

        const isFirstClaim = await this.cacheStorageService.setIfAbsent(
          `agent-chat-alerted-mention:${workspaceId}:${threadId}:${workspaceMemberId}:${participant.lastMentionedAt}`,
          true,
          ALERTED_TTL_MS,
        );

        return isFirstClaim ? workspaceMemberId : null;
      }),
    );

    return new Set(claimedWorkspaceMemberIds.filter(isDefined));
  }

  private claimUnalertedQuestion({
    workspaceId,
    thread,
    workspaceMemberId,
  }: {
    workspaceId: string;
    thread: Pick<
      AgentChatThreadWorkspaceEntity,
      'id' | 'pendingQuestionMessageId'
    >;
    workspaceMemberId: string;
  }): Promise<boolean> {
    return this.cacheStorageService.setIfAbsent(
      `agent-chat-alerted-question:${workspaceId}:${thread.id}:${thread.pendingQuestionMessageId}:${workspaceMemberId}`,
      true,
      ALERTED_TTL_MS,
    );
  }

  private async findParticipants({
    workspaceId,
    threadId,
  }: {
    workspaceId: string;
    threadId: string;
  }): Promise<Map<string, AgentChatInboxState>> {
    const participants =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<AgentChatThreadParticipantRow>(
              'inboxThreadParticipant',
            )
            .find({
              select: [
                'workspaceMemberId',
                'lastReadAt',
                'archivedAt',
                'snoozedUntil',
                'isSubscribed',
                'lastMentionedAt',
                'mentionsResolvedAt',
              ],
              where: { threadId },
            }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    return new Map(
      participants.map((participant) => [
        participant.workspaceMemberId,
        {
          lastReadAt: toIsoStringOrNull(participant.lastReadAt),
          archivedAt: toIsoStringOrNull(participant.archivedAt),
          snoozedUntil: toIsoStringOrNull(participant.snoozedUntil),
          isSubscribed: participant.isSubscribed,
          lastMentionedAt: toIsoStringOrNull(participant.lastMentionedAt),
          mentionsResolvedAt: toIsoStringOrNull(participant.mentionsResolvedAt),
        },
      ]),
    );
  }

  private async findWorkspaceMembersById({
    workspaceId,
    workspaceMemberIds,
  }: {
    workspaceId: string;
    workspaceMemberIds: string[];
  }): Promise<Partial<Record<string, FlatWorkspaceMember>>> {
    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);

    return Object.fromEntries(
      workspaceMemberIds.flatMap((workspaceMemberId) => {
        const workspaceMember = flatWorkspaceMemberMaps.byId[workspaceMemberId];

        if (
          !isDefined(workspaceMember) ||
          isDefined(workspaceMember.deletedAt)
        ) {
          return [];
        }

        return [[workspaceMemberId, workspaceMember]];
      }),
    );
  }
}
