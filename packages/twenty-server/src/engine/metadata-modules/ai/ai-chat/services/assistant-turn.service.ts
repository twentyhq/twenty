import { getAuthContextLimits } from 'src/engine/core-modules/auth/utils/get-auth-context-limits.util';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type TextUIPart } from 'ai';
import {
  type CodeExecutionData,
  InboxThreadConversationType,
} from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type StartedAgentRunTurn } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn.service';
import {
  type AgentRunTurnStarter,
  AgentRunTurnStarterRegistryService,
  type AssistantRunTurnInput,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn-starter-registry.service';
import { ChatExecutionService } from 'src/engine/metadata-modules/ai/ai-chat/services/chat-execution.service';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import {
  type AgentTurnFinish,
  type AgentTurnStreamResult,
} from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { InboxStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-streaming.service';
import { InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { type InboxSender } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-sender.type';
import { findInboxReplyMentionedWorkspaceMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-inbox-reply-mentioned-workspace-member-ids.util';
import { getInboxThreadMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-inbox-thread-member-ids.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';

@Injectable()
export class AssistantTurnService implements AgentRunTurnStarter, OnModuleInit {
  private readonly logger = new Logger(AssistantTurnService.name);

  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly turnStarterRegistry: AgentRunTurnStarterRegistryService,
    private readonly chatExecutionService: ChatExecutionService,
    private readonly actorService: InboxActorService,
    private readonly inboxStreamingService: InboxStreamingService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly inboxService: InboxService,
    private readonly inboxDeliveryService: InboxDeliveryService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  onModuleInit(): void {
    this.turnStarterRegistry.register('assistant', this);
  }

  async startTurn({
    persona,
    workspaceId,
    threadId,
    turnId,
    streamId,
    writer,
    executionContext: {
      authContext: callerAuthContext,
      userWorkspaceId,
      conversationViewer,
      browsingContext,
    },
    pausingTools = {},
    abortSignal,
  }: AssistantRunTurnInput): Promise<StartedAgentRunTurn> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id: workspaceId },
    });

    if (
      !isDefined(workspace) ||
      !isDefined(threadId) ||
      !isDefined(streamId) ||
      !isDefined(userWorkspaceId) ||
      !isDefined(abortSignal)
    ) {
      throw new AiException(
        `The assistant's turn ${turnId} has no conversation to continue`,
        AiExceptionCode.AGENT_EXECUTION_FAILED,
      );
    }

    const sender = {
      userWorkspaceId,
      applicationId: conversationViewer?.applicationId ?? null,
      limits: getAuthContextLimits(callerAuthContext),
    };
    const authorizedConversation =
      await this.actorService.resolveAuthorizedConversation({
        workspaceId,
        threadId,
        sender,
      });
    const { workspaceMemberId } = authorizedConversation.authContext;
    // read as the chat reads it, with the contexts and senders the engine's reader leaves out
    const messages = await this.inboxStreamingService.loadConversationMessages({
      threadId,
      workspaceId,
      workspaceMemberId,
    });
    const titlePromise = this.inboxService
      .generateTitleIfNeeded({
        userWorkspaceId,
        threadId,
        messageContent:
          [...messages]
            .reverse()
            .find(({ role }) => role === 'user')
            ?.parts.find((part): part is TextUIPart => part.type === 'text')
            ?.text ?? '',
        workspaceId,
      })
      .catch((error: unknown) => {
        this.logger.warn(
          `Could not title thread ${threadId}: ${formatErrorWithCause(error)}`,
        );

        return null;
      });
    const turn = await this.chatExecutionService.streamChat({
      workspace,
      userWorkspaceId,
      sender,
      authorizedConversation,
      streamId,
      turnId,
      messages,
      browsingContext: browsingContext ?? null,
      waitTools: pausingTools,
      modelId: persona.modelId ?? undefined,
      abortSignal,
      conversationSizeTokens: authorizedConversation.thread.conversationSize,
      onCodeExecutionUpdate: (codeExecutionData: CodeExecutionData) => {
        writer.write({
          type: 'data-code-execution' as const,
          id: `code-execution-${codeExecutionData.executionId}`,
          data: codeExecutionData,
        });
      },
      onCompaction: () => {
        writer.write({
          type: 'data-compaction' as const,
          id: `compaction-${threadId}`,
          data: {},
        });
      },
      onUserCreditsExhausted: ({ renewsAt, isFallingBackToWorkspaceCredits }) =>
        this.eventPublisherService
          .publish({
            threadId,
            workspaceId,
            event: {
              type: 'user-credits-exhausted',
              workspaceMemberId,
              isFallingBackToWorkspaceCredits,
              renewsAt: renewsAt.toISOString(),
            },
          })
          .catch((error: unknown) =>
            this.logger.warn(
              `Could not publish the user credits notice for stream ${streamId}: ${formatErrorWithCause(error)}`,
            ),
          ),
    });

    return {
      turn,
      source: {
        parts: turn.stream.stream,
        modelConfig: turn.modelConfig,
        getStreamError: turn.getStreamError,
        canEndWithToolsOnly: await this.featureFlagService.isFeatureEnabled(
          FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
          workspaceId,
        ),
        pendingWrites: titlePromise.then((generatedTitle) => {
          if (isDefined(generatedTitle)) {
            writer.write({
              type: 'data-thread-title' as const,
              id: `thread-title-${threadId}`,
              data: { title: generatedTitle },
            });
          }
        }),
      },
      isStructuredOutputInSameRequest: false,
      onFinished: ({ streamed, finish }) =>
        this.recordFinish({
          workspaceId,
          threadId,
          sender,
          workspaceMemberId,
          streamed,
          finish,
        }),
    };
  }

  private async recordFinish({
    workspaceId,
    threadId,
    sender,
    workspaceMemberId,
    streamed: { replyParts, assistantMessageId },
    finish,
  }: {
    workspaceId: string;
    threadId: string;
    sender: InboxSender;
    workspaceMemberId: string;
    streamed: Pick<AgentTurnStreamResult, 'replyParts' | 'assistantMessageId'>;
    finish: AgentTurnFinish | null;
  }): Promise<void> {
    const threadBefore = finish?.threadBefore;

    if (!isDefined(finish) || !isDefined(threadBefore)) {
      return;
    }

    const mentionedWorkspaceMemberIds =
      findInboxReplyMentionedWorkspaceMemberIds({
        replyParts,
        threadMemberIds: getInboxThreadMemberIds(threadBefore),
      });

    if (
      threadBefore.conversationType !==
        InboxThreadConversationType.DIRECT_MESSAGE &&
      isNonEmptyArray(mentionedWorkspaceMemberIds) &&
      (await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        workspaceId,
      ))
    ) {
      await this.inboxDeliveryService
        .deliverThreadToMemberInboxes({
          workspaceId,
          threadId,
          workspaceMemberId,
          applicationId: sender.applicationId,
          workspaceMemberIds: mentionedWorkspaceMemberIds,
          reason: InboxDeliveryReason.MENTION,
        })
        .catch((error: unknown) =>
          this.exceptionHandlerService.captureExceptions([error], {
            workspace: { id: workspaceId },
            additionalData: { threadId, assistantMessageId },
          }),
        );
    }

    if (!finish.isSuperseded) {
      await this.inboxService.notifyThreadUsageUpdated({
        threadBefore,
        workspaceMemberId,
        workspaceId,
      });
    }
  }
}
