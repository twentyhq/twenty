import { Injectable, Logger } from '@nestjs/common';

import { InboxThreadConversationType } from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { FeatureFlagKey } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { AiChatAssistantMode } from 'src/engine/core-modules/workspace/enums/ai-chat-assistant-mode.enum';
import { WorkspaceNotFoundDefaultError } from 'src/engine/core-modules/workspace/workspace.exception';
import { InboxThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant.service';
import { type InboxAssistantDecision } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-decision.type';
import { InboxAudience } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-audience.enum';
import { resolveInboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-assistant-participation.util';
import { resolveInboxReplyDecision } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-reply-decision.util';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

type AssistantAudienceThread = Pick<
  InboxThreadWorkspaceEntity,
  | 'id'
  | 'conversationType'
  | 'channelId'
  | 'workspaceMemberId'
  | 'writerWorkspaceMemberIds'
>;

type AssistantPolicyThread = AssistantAudienceThread &
  Pick<InboxThreadWorkspaceEntity, 'isAssistantParticipant'>;

@Injectable()
export class InboxAssistantPolicyService {
  private readonly logger = new Logger(InboxAssistantPolicyService.name);

  constructor(
    private readonly participantService: InboxThreadParticipantService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async resolveAssistantMessageDecisionOrThrow({
    workspaceId,
    thread,
    candidateWorkspaceMemberIds = [],
    isAssistantMentioned = false,
    isInitialAssistantParticipant,
    isInitialMessage,
    isReplyRequested = true,
    hasRequestedRecipients = false,
    isUncommittedThread = false,
  }: {
    workspaceId: string;
    thread: AssistantPolicyThread;
    candidateWorkspaceMemberIds?: string[];
    isAssistantMentioned?: boolean;
    isInitialAssistantParticipant?: boolean;
    isInitialMessage: boolean;
    isReplyRequested?: boolean;
    hasRequestedRecipients?: boolean;
    isUncommittedThread?: boolean;
  }): Promise<InboxAssistantDecision> {
    const workspaceAssistantMode = await this.resolveWorkspaceAssistantMode({
      workspaceId,
      thread,
    });
    const chatAudience = await this.resolveChatAudience({
      workspaceId,
      thread,
      candidateWorkspaceMemberIds,
      isUncommittedThread,
    });
    const isAssistantOptOutLeftAlone =
      isInitialMessage &&
      !isInitialAssistantParticipant &&
      !isAssistantMentioned &&
      hasRequestedRecipients &&
      chatAudience === InboxAudience.ASSISTANT_CHAT;

    if (isAssistantOptOutLeftAlone) {
      throw new AiException(
        'None of the requested recipients can reply in this chat',
        AiExceptionCode.CHAT_RECIPIENTS_CANNOT_REPLY,
      );
    }

    const isAssistantParticipant = resolveInboxAssistantParticipation({
      mode: workspaceAssistantMode,
      audience: chatAudience,
      isAssistantParticipant: thread.isAssistantParticipant,
      isAssistantMentioned,
      isInitialAssistantParticipant,
      isInitialMessage,
    });
    const replyDecision = resolveInboxReplyDecision({
      mode: workspaceAssistantMode,
      audience: chatAudience,
      isAssistantParticipant,
      isAssistantMentioned,
      isReplyRequested,
    });

    return { isAssistantParticipant, replyDecision };
  }

  // the reply was decided when its message was sent; only a workspace that has since turned the assistant off stops it
  async isDecidedReplyStillAllowed({
    workspaceId,
    thread,
  }: {
    workspaceId: string;
    thread: AssistantAudienceThread;
  }): Promise<boolean> {
    const isDirectMessage =
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE;

    if (!isDirectMessage && !(await this.isInboxEnabled(workspaceId))) {
      return true;
    }

    const workspaceAssistantMode = await this.resolveWorkspaceAssistantMode({
      workspaceId,
      thread,
    });

    if (workspaceAssistantMode !== AiChatAssistantMode.NEVER) {
      return true;
    }

    const chatAudience = await this.resolveChatAudience({
      workspaceId,
      thread,
      candidateWorkspaceMemberIds: [],
    });

    return chatAudience === InboxAudience.ASSISTANT_CHAT;
  }

  async countChatMembers({
    workspaceId,
    thread,
    candidateWorkspaceMemberIds,
  }: {
    workspaceId: string;
    thread: Pick<
      AssistantPolicyThread,
      'id' | 'workspaceMemberId' | 'writerWorkspaceMemberIds'
    >;
    candidateWorkspaceMemberIds: string[];
  }): Promise<number> {
    return this.participantService.countMembers({
      workspaceId,
      threadId: thread.id,
      additionalWorkspaceMemberIds: [
        thread.workspaceMemberId,
        ...(thread.writerWorkspaceMemberIds ?? []),
        ...candidateWorkspaceMemberIds,
      ].filter(isDefined),
    });
  }

  private async resolveWorkspaceAssistantMode({
    workspaceId,
    thread,
  }: {
    workspaceId: string;
    thread: Pick<AssistantPolicyThread, 'conversationType'>;
  }): Promise<AiChatAssistantMode> {
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

    if (
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE
    ) {
      return this.resolveDirectMessageAssistantMode({
        workspaceId,
        configuredMode: workspace.aiChatDirectMessageAssistantMode,
      });
    }

    return workspace.aiChatInboxAssistantMode ?? AiChatAssistantMode.AUTOMATIC;
  }

  private async resolveDirectMessageAssistantMode({
    workspaceId,
    configuredMode,
  }: {
    workspaceId: string;
    configuredMode: AiChatAssistantMode;
  }): Promise<AiChatAssistantMode> {
    if (!(await this.isInboxEnabled(workspaceId))) {
      return AiChatAssistantMode.NEVER;
    }

    if (!isDefined(configuredMode)) {
      this.logger.warn(
        doNotTranslate(
          `Skipping assistant replies because the direct message mode is missing for workspace ${workspaceId}`,
        ),
      );

      return AiChatAssistantMode.NEVER;
    }

    return configuredMode;
  }

  private async isInboxEnabled(workspaceId: string): Promise<boolean> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    return featureFlagsMap[FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED] === true;
  }

  private async resolveChatAudience({
    workspaceId,
    thread,
    candidateWorkspaceMemberIds,
    isUncommittedThread = false,
  }: {
    workspaceId: string;
    thread: AssistantAudienceThread;
    candidateWorkspaceMemberIds: string[];
    isUncommittedThread?: boolean;
  }): Promise<InboxAudience> {
    if (
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE
    ) {
      return InboxAudience.DIRECT_MESSAGE;
    }

    if (
      (isDefined(thread.conversationType) &&
        thread.conversationType !== InboxThreadConversationType.STANDARD) ||
      isDefined(thread.channelId) ||
      !isDefined(thread.workspaceMemberId)
    ) {
      return InboxAudience.CONVERSATION;
    }

    if (isUncommittedThread) {
      const audienceMemberIds = new Set([
        thread.workspaceMemberId,
        ...candidateWorkspaceMemberIds,
      ]);

      return audienceMemberIds.size <= 1
        ? InboxAudience.ASSISTANT_CHAT
        : InboxAudience.CONVERSATION;
    }

    const audienceMemberCount = await this.countChatMembers({
      workspaceId,
      thread,
      candidateWorkspaceMemberIds,
    });

    return audienceMemberCount <= 1
      ? InboxAudience.ASSISTANT_CHAT
      : InboxAudience.CONVERSATION;
  }
}
