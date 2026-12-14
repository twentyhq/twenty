import { randomUUID } from 'node:crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { resolveWorkspaceMemberAuthContext } from 'test/integration/utils/resolve-workspace-member-auth-context.util';
import { setManualRecordShare } from 'test/integration/utils/set-manual-record-share.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { type AgentChatThreadConversationType } from 'twenty-shared/ai';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FeatureFlagKey,
  RecordShareAccessLevel,
  RecordSharePrincipalType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AgentChatChannelEntity } from 'src/engine/metadata-modules/agent-chat-channel/entities/agent-chat-channel.entity';
import { type AgentChatReplyExecutionPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-reply-execution-policy.service';
import { type AgentChatAssistantParticipationService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-assistant-participation.service';
import { type AgentChatReplyPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-reply-policy.service';
import { type AgentChatInboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-inbox-delivery.service';
import { type AgentChatService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat.service';
import { type AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { type AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { STANDARD_AGENT_CHAT_CHANNEL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-agent-chat-channel.constant';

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
  const threadService = getAppProviderByClassName<AgentChatThreadService>(
    'AgentChatThreadService',
  );
  const inboxDeliveryService =
    getAppProviderByClassName<AgentChatInboxDeliveryService>(
      'AgentChatInboxDeliveryService',
    );
  const assistantParticipationService =
    getAppProviderByClassName<AgentChatAssistantParticipationService>(
      'AgentChatAssistantParticipationService',
    );
  const chatService =
    getAppProviderByClassName<AgentChatService>('AgentChatService');
  const sharingService = getAppProviderByClassName<AgentChatSharingService>(
    'AgentChatSharingService',
  );
  const replyPolicyService =
    getAppProviderByClassName<AgentChatReplyPolicyService>(
      'AgentChatReplyPolicyService',
    );
  const replyExecutionPolicyService =
    getAppProviderByClassName<AgentChatReplyExecutionPolicyService>(
      'AgentChatReplyExecutionPolicyService',
    );
  const featureFlagService =
    getAppProviderByClassName<FeatureFlagService>('FeatureFlagService');
  const wasInboxEnabled = await featureFlagService.isFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
    workspaceId,
  );
  const wasRecordSharingEnabled = await featureFlagService.isFeatureEnabled(
    FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED,
    workspaceId,
  );
  await featureFlagService.upsertWorkspaceFeatureFlag({
    workspaceId,
    featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
    value: true,
  });
  await featureFlagService.upsertWorkspaceFeatureFlag({
    workspaceId,
    featureFlag: FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED,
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
    conversationType: AgentChatThreadConversationType;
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
      callerAuthContext: await resolveWorkspaceMemberAuthContext({
        workspaceId,
        workspaceMemberId,
      }),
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
    const channel = await getCoreRepository<AgentChatChannelEntity>(
      AgentChatChannelEntity,
    ).findOneByOrFail({
      workspaceId,
      universalIdentifier:
        STANDARD_AGENT_CHAT_CHANNEL.general.universalIdentifier,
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
      conversationType: AgentChatThreadConversationType;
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
  const share = async ({
    threadId,
    recipientWorkspaceMemberId,
    accessLevel,
  }: {
    threadId: string;
    recipientWorkspaceMemberId: string;
    accessLevel: RecordShareAccessLevel;
  }) => {
    const cache = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );
    const { flatObjectMetadataMaps } = await cache.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
    ]);
    const objectMetadata =
      flatObjectMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.agentChatThread.universalIdentifier
      ];

    expect(objectMetadata).toBeDefined();

    if (!isDefined(objectMetadata)) {
      return;
    }

    await setManualRecordShare({
      workspaceId,
      enabled: true,
      share: {
        objectMetadataId: objectMetadata.id,
        recordId: threadId,
        sourceId: threadId,
        principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
        principalId: recipientWorkspaceMemberId,
        accessLevel,
      },
    });
  };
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
        role: AgentMessageRole.USER,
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
    share,
    saveMessage,
    cleanup: async () => {
      await waitForAllJobsToFinish();
      await global.testDataSource.query(
        `DELETE FROM "${schema}"."recordShare" WHERE "recordId" IN (
          SELECT id FROM "${schema}"."inboxThread" WHERE id = ANY($1::uuid[])
          UNION ALL SELECT id FROM "${schema}"."agentTurn" WHERE "threadId" = ANY($1::uuid[])
          UNION ALL SELECT id FROM "${schema}"."inboxMessage" WHERE "threadId" = ANY($1::uuid[])
          UNION ALL SELECT part.id FROM "${schema}"."inboxMessagePart" part
            JOIN "${schema}"."inboxMessage" message ON message.id = part."messageId"
            WHERE message."threadId" = ANY($1::uuid[])
        )`,
        [[...threadIds]],
      );
      await global.testDataSource.query(
        `DELETE FROM "${schema}"."inboxThread" WHERE id = ANY($1::uuid[])`,
        [[...threadIds]],
      );
      await featureFlagService.upsertWorkspaceFeatureFlag({
        workspaceId,
        featureFlag: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        value: wasInboxEnabled,
      });
      await featureFlagService.upsertWorkspaceFeatureFlag({
        workspaceId,
        featureFlag: FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED,
        value: wasRecordSharingEnabled,
      });
      await setAssistantModes({
        aiChatDirectMessageAssistantMode:
          workspace.aiChatDirectMessageAssistantMode,
        aiChatInboxAssistantMode: workspace.aiChatInboxAssistantMode,
      });
    },
  };
};
