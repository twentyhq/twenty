import { InboxTurnCancellationReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-turn-cancellation-reason.enum';
import { Inject, Logger, Scope } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import {
  InboxThreadConversationType,
  type CodeExecutionData,
} from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import {
  assertUnreachable,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { type MessageQueueJobContext } from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';

import { buildActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/build-actor-metadata-from-auth-context.util';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { STREAM_INBOX_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/stream-inbox-job-name.constant';
import { type StreamInboxJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/stream-inbox-job.types';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { InboxReplyExecutionPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-execution-policy.service';
import { AgentTurnStreamService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';
import { ChatExecutionService } from 'src/engine/metadata-modules/ai/ai-chat/services/chat-execution.service';
import { type InboxTurnOutcome } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-turn-outcome.type';
import { type InboxStreamClaim } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { findInboxReplyMentionedWorkspaceMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-inbox-reply-mentioned-workspace-member-ids.util';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';
import { getInboxThreadMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-inbox-thread-member-ids.util';
import { tagAiChatStreamScope } from 'src/engine/metadata-modules/ai/ai-chat/utils/tag-ai-chat-stream-scope.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { mapErrorToStreamError } from 'src/engine/metadata-modules/ai/ai-history/utils/map-error-to-stream-error.util';
import { AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { WorkspaceAiDataPolicyService } from 'src/engine/metadata-modules/ai/ai-models/services/workspace-ai-data-policy.service';
import { getChatModelId } from 'src/engine/metadata-modules/ai/ai-models/utils/get-chat-model-id.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

@Processor({ queueName: MessageQueue.aiStreamQueue, scope: Scope.REQUEST })
export class StreamInboxJob {
  private readonly logger = new Logger(StreamInboxJob.name);

  // keeps the catch in handle() from counting a turn the stream already classified
  private hasRecordedTurnOutcome = false;

  @Inject(InboxReplyExecutionPolicyService)
  private readonly replyExecutionPolicyService: InboxReplyExecutionPolicyService;

  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly inboxService: InboxService,
    private readonly chatExecutionService: ChatExecutionService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly turnStreamService: AgentTurnStreamService,
    private readonly metricsService: MetricsService,
    private readonly aiModelRegistryService: AiModelRegistryService,
    private readonly actorService: InboxActorService,
    private readonly turnRecorderService: AgentTurnRecorderService,
    private readonly workspaceAiDataPolicyService: WorkspaceAiDataPolicyService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly inboxDeliveryService: InboxDeliveryService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  @Process(STREAM_INBOX_JOB_NAME)
  async handle(
    data: StreamInboxJobData,
    context?: MessageQueueJobContext,
  ): Promise<void> {
    tagAiChatStreamScope({
      streamId: data.streamId,
      turnId: data.existingTurnId,
      threadId: data.threadId,
      workspaceId: data.workspaceId,
    });

    const thread = await this.threadRepository.findOne(data.workspaceId, {
      where: { id: data.threadId },
      select: ['id', 'activeStreamId'],
    });

    if (thread?.activeStreamId !== data.streamId) {
      this.logger.warn(
        `Skipping stream ${data.streamId} for thread ${data.threadId}: the thread no longer holds this claim`,
      );

      return;
    }

    const workspace = await this.workspaceRepository.findOne({
      where: { id: data.workspaceId },
    });

    const turnModelId = await this.resolveTurnModelId(data.modelId, workspace);

    this.metricsService.incrementCounterBy({
      key: MetricsKeys.AiChatTurnStarted,
      amount: 1,
      attributes: { model: turnModelId },
    });

    const claim = {
      threadId: data.threadId,
      workspaceId: data.workspaceId,
      streamId: data.streamId,
    };

    try {
      await this.turnStreamService.runClaimed({
        claim,
        jobAbortSignal: context?.abortSignal,
        work: (abortSignal) =>
          this.runTurn({ workspace, data, claim, turnModelId, abortSignal }),
      });
    } catch (error) {
      this.logger.error(
        `[AI_CHAT_TURN_FAILED] failurePhase=execution, model=${turnModelId}, threadId=${data.threadId}, workspaceId=${data.workspaceId}, streamId=${data.streamId}: ${formatErrorWithCause(error)}`,
      );

      this.recordTurnOutcome(
        {
          kind: 'failed',
          failurePhase: 'execution',
          errorCode: mapErrorToStreamError(error).code,
        },
        turnModelId,
      );

      await this.eventPublisherService
        .publish({
          threadId: data.threadId,
          workspaceId: data.workspaceId,
          event: { type: 'queue-updated' },
        })
        .catch(() => {});
      throw error;
    }
  }

  private async runTurn({
    workspace,
    data,
    claim,
    turnModelId,
    abortSignal,
  }: {
    workspace: WorkspaceEntity | null;
    data: StreamInboxJobData;
    claim: InboxStreamClaim;
    turnModelId: string;
    abortSignal: AbortSignal;
  }): Promise<void> {
    if (!workspace) {
      throw new AiException(
        `Workspace ${data.workspaceId} not found`,
        AiExceptionCode.WORKSPACE_NOT_FOUND,
      );
    }

    const turnId = data.existingTurnId;
    const { sender, authorizedConversation, message } =
      await this.actorService.authorizeJob({
        workspaceId: data.workspaceId,
        threadId: data.threadId,
        messageId: data.messageId,
        turnId,
        userWorkspaceId: data.userWorkspaceId,
      });

    const isExecutionAllowed =
      await this.replyExecutionPolicyService.shouldExecute({
        threadId: data.threadId,
        workspaceId: data.workspaceId,
        userWorkspaceId: sender.userWorkspaceId,
        messageId: message?.id,
      });

    if (!isExecutionAllowed) {
      await this.cancelTurnForWorkspacePolicy({
        claim,
        turnId,
        turnModelId,
      });

      return;
    }

    const isRunning = await this.turnRecorderService.markRunning({
      workspaceId: data.workspaceId,
      turnId,
      modelId: turnModelId,
      createdBy: buildActorMetadataFromAuthContext(
        authorizedConversation.authContext,
      ),
      isBuiltInAssistant: true,
      streamClaim: claim,
    });

    // the stream was stopped while starting, and its turn already ended
    if (!isRunning) {
      return;
    }

    const titlePromise = data.hasTitle
      ? Promise.resolve(null)
      : this.inboxService
          .generateTitleIfNeeded({
            userWorkspaceId: data.userWorkspaceId,
            threadId: data.threadId,
            messageContent: data.lastUserMessageText,
            workspaceId: data.workspaceId,
          })
          .catch(() => null);

    const isAiChatInboxEnabled = await this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
      data.workspaceId,
    );

    const { streamed, finish } = await this.turnStreamService.streamTurn({
      workspaceId: data.workspaceId,
      claim,
      turnId,
      agentId: null,
      isBuiltInAssistant: true,
      abortSignal,
      canEndWithToolsOnly: isAiChatInboxEnabled,
      startTurn: async (writer) => {
        const turn = await this.chatExecutionService.streamChat({
          workspace,
          userWorkspaceId: data.userWorkspaceId,
          sender,
          authorizedConversation,
          streamId: data.streamId,
          turnId,
          messages: data.messages,
          browsingContext: data.browsingContext,
          modelId: data.modelId,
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
              id: `compaction-${data.threadId}`,
              data: {},
            });
          },
          abortSignal,
          conversationSizeTokens: data.conversationSizeTokens,
          onUserCreditsExhausted: ({
            renewsAt,
            isFallingBackToWorkspaceCredits,
          }) =>
            this.eventPublisherService
              .publish({
                threadId: data.threadId,
                workspaceId: data.workspaceId,
                event: {
                  type: 'user-credits-exhausted',
                  workspaceMemberId:
                    authorizedConversation.authContext.workspaceMemberId,
                  isFallingBackToWorkspaceCredits,
                  renewsAt: renewsAt.toISOString(),
                },
              })
              .catch((error: unknown) =>
                this.logger.warn(
                  `Could not publish the user credits notice for stream ${data.streamId}: ${formatErrorWithCause(error)}`,
                ),
              ),
        });

        return {
          source: {
            parts: turn.stream.stream,
            modelConfig: turn.modelConfig,
            getStreamError: turn.getStreamError,
            pendingWrites: titlePromise.then((generatedTitle) => {
              if (generatedTitle) {
                writer.write({
                  type: 'data-thread-title' as const,
                  id: `thread-title-${data.threadId}`,
                  data: { title: generatedTitle },
                });
              }
            }),
          },
          getStopReason: turn.getStopReason,
        };
      },
      completeTurn: async ({ started }) => ({
        modelId: turnModelId,
        stopReason: started.getStopReason(),
      }),
    });

    if (isDefined(finish)) {
      this.recordTurnOutcome(finish.outcome, turnModelId);

      if (isDefined(finish.threadBefore)) {
        const mentionedWorkspaceMemberIds =
          findInboxReplyMentionedWorkspaceMemberIds({
            replyParts: streamed.replyParts,
            threadMemberIds: getInboxThreadMemberIds(finish.threadBefore),
          });

        if (
          isAiChatInboxEnabled &&
          finish.threadBefore.conversationType !==
            InboxThreadConversationType.DIRECT_MESSAGE &&
          isNonEmptyArray(mentionedWorkspaceMemberIds)
        ) {
          await this.inboxDeliveryService
            .deliverThreadToMemberInboxes({
              workspaceId: data.workspaceId,
              threadId: data.threadId,
              workspaceMemberId:
                authorizedConversation.authContext.workspaceMemberId,
              applicationId: sender.applicationId,
              workspaceMemberIds: mentionedWorkspaceMemberIds,
              reason: InboxDeliveryReason.MENTION,
            })
            .catch((error: unknown) =>
              this.exceptionHandlerService.captureExceptions([error], {
                workspace: { id: data.workspaceId },
                additionalData: {
                  threadId: data.threadId,
                  assistantMessageId: streamed.assistantMessageId,
                },
              }),
            );
        }

        if (!finish.isSuperseded) {
          await this.inboxService.notifyThreadUsageUpdated({
            threadBefore: finish.threadBefore,
            workspaceMemberId:
              authorizedConversation.authContext.workspaceMemberId,
            workspaceId: data.workspaceId,
          });
        }
      }
    }
  }

  private async cancelTurnForWorkspacePolicy({
    claim,
    turnId,
    turnModelId,
  }: {
    claim: InboxStreamClaim;
    turnId: string;
    turnModelId: string;
  }): Promise<void> {
    const { threadId, workspaceId } = claim;
    const isCancelled = await this.turnRecorderService.finish({
      workspaceId,
      turnId,
      status: AgentTurnStatus.CANCELLED,
      streamClaim: claim,
    });

    if (!isCancelled) {
      return;
    }

    this.recordTurnOutcome(
      {
        kind: 'cancelled',
        reason: InboxTurnCancellationReason.WORKSPACE_POLICY,
      },
      turnModelId,
    );

    await this.eventPublisherService
      .publish({
        threadId,
        workspaceId,
        event: { type: 'stream-ended' },
      })
      .catch((error: unknown) =>
        this.logger.warn(
          `Could not publish workspace-policy stream-ended event for workspace ${workspaceId}, stream ${claim.streamId}: ${formatErrorWithCause(error)}`,
        ),
      );
    await this.eventPublisherService
      .publish({
        threadId,
        workspaceId,
        event: { type: 'queue-updated' },
      })
      .catch((error: unknown) =>
        this.logger.warn(
          `Could not publish workspace-policy queue-updated event for workspace ${workspaceId}, stream ${claim.streamId}: ${formatErrorWithCause(error)}`,
        ),
      );
  }

  // resolve auto-select ids here so turn-start and outcome metrics carry the same model label
  private async resolveTurnModelId(
    requestedModelId: string | undefined,
    workspace: WorkspaceEntity | null,
  ): Promise<string> {
    const modelId = isDefined(workspace)
      ? getChatModelId({ requestedModelId, workspace })
      : requestedModelId;

    if (!isNonEmptyString(modelId)) {
      return 'unknown';
    }

    try {
      const workspaceSettings = isDefined(workspace)
        ? {
            ...workspace,
            effectiveAiDataPolicy:
              await this.workspaceAiDataPolicyService.getEffectiveAiDataPolicy(
                workspace,
              ),
          }
        : undefined;

      return this.aiModelRegistryService.getEffectiveModelConfig(
        modelId,
        workspaceSettings,
      ).modelId;
    } catch {
      return modelId;
    }
  }

  private recordTurnOutcome(
    outcome: InboxTurnOutcome,
    turnModelId: string,
  ): void {
    if (this.hasRecordedTurnOutcome) {
      return;
    }

    this.hasRecordedTurnOutcome = true;

    switch (outcome.kind) {
      case 'completed':
        this.metricsService.incrementCounterBy({
          key: MetricsKeys.AiChatTurnCompleted,
          amount: 1,
          attributes: { model: turnModelId, outcome: outcome.outcome },
        });

        return;
      case 'cancelled':
        this.metricsService.incrementCounterBy({
          key: MetricsKeys.AiChatTurnCancelled,
          amount: 1,
          attributes: { model: turnModelId, reason: outcome.reason },
        });

        return;
      case 'failed':
        this.metricsService.incrementCounterBy({
          key: MetricsKeys.AiChatTurnFailed,
          amount: 1,
          attributes: {
            model: turnModelId,
            failure_phase: outcome.failurePhase,
            ...(isDefined(outcome.errorCode) && {
              error_code: outcome.errorCode,
            }),
          },
        });

        return;
      default:
        return assertUnreachable(outcome);
    }
  }
}
