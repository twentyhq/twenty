import { randomUUID } from 'node:crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { resolveWorkspaceMemberAuthContext } from 'test/integration/utils/resolve-workspace-member-auth-context.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type InboxThreadConversationType } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { type InboxReplyExecutionPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-execution-policy.service';
import { type InboxAssistantParticipationService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-participation.service';
import { type InboxReplyPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-policy.service';
import { type InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { type InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { type InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { STANDARD_INBOX_CHANNEL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-inbox-channel.constant';

export const createChatParticipationTestContext = async () => {
  const workspaceId = SEED_APPLE_WORKSPACE_ID;
  const workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JANE;
  const userWorkspaceId = USER_WORKSPACE_DATA_SEED_IDS.JANE;
  const schema = getWorkspaceSchemaName(workspaceId);
  const threadIds = new Set<string>();
  const workspaceRepository =
    getCoreRepository<WorkspaceEntity>(WorkspaceEntity);
  const workspace = await workspaceRepository.findOneByOrFail({
    id: workspaceId,
  });
  const coreEntityCacheService =
    getAppProviderByClassName<CoreEntityCacheService>('CoreEntityCacheService');
  const setAssistantModes = async (
    modes: Partial<
      Pick<
        WorkspaceEntity,
        'aiChatDirectMessageAssistantMode' | 'aiChatInboxAssistantMode'
      >
    >,
  ) => {
    await workspaceRepository.update({ id: workspaceId }, modes);
    await coreEntityCacheService.invalidate('workspaceEntity', workspaceId);
  };

  await setAssistantModes({
    aiChatDirectMessageAssistantMode: AiChatAssistantMode.MENTION_ONLY,
    aiChatInboxAssistantMode: AiChatAssistantMode.AUTOMATIC,
  });
  const threadService =
    getAppProviderByClassName<InboxThreadService>('InboxThreadService');
  const inboxDeliveryService = getAppProviderByClassName<InboxDeliveryService>(
    'InboxDeliveryService',
  );
  const assistantParticipationService =
    getAppProviderByClassName<InboxAssistantParticipationService>(
      'InboxAssistantParticipationService',
    );
  const chatService = getAppProviderByClassName<InboxService>('InboxService');
  const sharingService = getAppProviderByClassName<InboxSharingService>(
    'InboxSharingService',
  );
  const replyPolicyService = getAppProviderByClassName<InboxReplyPolicyService>(
    'InboxReplyPolicyService',
  );
  const replyExecutionPolicyService =
    getAppProviderByClassName<InboxReplyExecutionPolicyService>(
      'InboxReplyExecutionPolicyService',
    );
  const featureFlagService =
    getAppProviderByClassName<FeatureFlagService>('FeatureFlagService');
  const wasInboxEnabled = await featureFlagService.isFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
    workspaceId,
  );
  await featureFlagService.upsertWorkspaceFeatureFlag({
    workspaceId,
    featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
    value: true,
  });

  const registerThread = (threadId: string = randomUUID()) => {
    threadIds.add(threadId);

    return threadId;
  };
  const setStoredAssistantParticipation = ({
    threadId,
    isAssistantParticipant,
  }: {
    threadId: string;
    isAssistantParticipant: boolean;
  }) =>
    global.testDataSource.query(
      `UPDATE "${schema}"."inboxThread"
       SET "isAssistantParticipant" = $2 WHERE id = $1`,
      [threadId, isAssistantParticipant],
    );
  const setConversationType = ({
    threadId,
    conversationType,
  }: {
    threadId: string;
    conversationType: InboxThreadConversationType;
  }) =>
    global.testDataSource.query(
      `UPDATE "${schema}"."inboxThread"
       SET "conversationType" = $2 WHERE id = $1`,
      [threadId, conversationType],
    );
  const createThread = async (isAssistantParticipant = true) => {
    const threadId = registerThread();

    await threadService.createThread({
      id: threadId,
      workspaceId,
      workspaceMemberId,
    });

    if (!isAssistantParticipant) {
      await setStoredAssistantParticipation({
        threadId,
        isAssistantParticipant,
      });
    }

    return threadId;
  };
  const findGeneralChannelIdOrThrow = async () => {
    const channel = await getCoreRepository<InboxChannelEntity>(
      InboxChannelEntity,
    ).findOneByOrFail({
      workspaceId,
      universalIdentifier: STANDARD_INBOX_CHANNEL.general.universalIdentifier,
    });

    return channel.id;
  };
  const createChannelThread = async () => {
    const threadId = registerThread();

    await threadService.createThread({
      id: threadId,
      workspaceId,
      workspaceMemberId,
      channelId: await findGeneralChannelIdOrThrow(),
      callerAuthContext: await resolveWorkspaceMemberAuthContext({
        workspaceId,
        workspaceMemberId,
      }),
    });

    return threadId;
  };
  const readThread = async (threadId: string) => {
    const [thread]: {
      isAssistantParticipant: boolean;
      conversationType: InboxThreadConversationType;
      channelId: string | null;
      workspaceMemberId: string;
      assigneeId: string | null;
      lastActivityAt: Date;
      deletedAt: Date | null;
      activeStreamId: string | null;
    }[] = await global.testDataSource.query(
      `SELECT "isAssistantParticipant", "conversationType", "channelId", "workspaceMemberId", "assigneeId", "lastActivityAt", "deletedAt", "activeStreamId"
       FROM "${schema}"."inboxThread" WHERE id = $1`,
      [threadId],
    );

    return thread;
  };
  const readParticipants = (
    threadId: string,
  ): Promise<
    {
      workspaceMemberId: string;
      lastReadAt: Date | null;
      archivedAt: Date | null;
      isSubscribed: boolean;
      lastMentionedAt: Date | null;
    }[]
  > =>
    global.testDataSource.query(
      `SELECT "workspaceMemberId", "lastReadAt", "archivedAt", "isSubscribed", "lastMentionedAt"
     FROM "${schema}"."inboxThreadParticipant" WHERE "threadId" = $1`,
      [threadId],
    );
  const addJonyAsParticipant = (threadId: string) =>
    inboxDeliveryService.deliverThreadToMemberInboxes({
      workspaceId,
      workspaceMemberId,
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      reason: InboxDeliveryReason.RECIPIENT,
    });
  const saveMessage = ({
    threadId,
    id = randomUUID(),
  }: {
    threadId: string;
    id?: string;
  }) =>
    chatService.addMessage({
      id,
      threadId,
      workspaceId,
      workspaceMemberId,
      turnStatus: AgentTurnStatus.COMPLETED,
      uiMessage: {
        role: InboxMessageRole.USER,
        parts: [{ type: 'text', text: 'Hello' }],
      },
    });

  return {
    workspaceId,
    workspaceMemberId,
    userWorkspaceId,
    schema,
    threadService,
    inboxDeliveryService,
    assistantParticipationService,
    chatService,
    sharingService,
    replyPolicyService,
    replyExecutionPolicyService,
    featureFlagService,
    setAssistantModes,
    setStoredAssistantParticipation,
    setConversationType,
    registerThread,
    createThread,
    findGeneralChannelIdOrThrow,
    createChannelThread,
    readThread,
    readParticipants,
    addJonyAsParticipant,
    saveMessage,
    cleanup: async () => {
      await waitForAllJobsToFinish();
      await global.testDataSource.query(
        `DELETE FROM "${schema}"."inboxThread" WHERE id = ANY($1::uuid[])`,
        [[...threadIds]],
      );
      await featureFlagService.upsertWorkspaceFeatureFlag({
        workspaceId,
        featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        value: wasInboxEnabled,
      });
      await setAssistantModes({
        aiChatDirectMessageAssistantMode:
          workspace.aiChatDirectMessageAssistantMode,
        aiChatInboxAssistantMode: workspace.aiChatInboxAssistantMode,
      });
    },
  };
};
