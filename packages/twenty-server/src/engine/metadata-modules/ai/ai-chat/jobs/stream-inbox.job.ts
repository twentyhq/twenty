import { InboxTurnCancellationReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-turn-cancellation-reason.enum';
import { Inject, Logger, Scope } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString } from '@sniptt/guards';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { type MessageQueueJobContext } from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';

import { buildActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/build-actor-metadata-from-auth-context.util';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { STREAM_INBOX_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/stream-inbox-job-name.constant';
import { type StreamInboxJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/stream-inbox-job.types';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxAssistantPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-policy.service';
import { AgentTurnStreamService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';
import { InboxMemberConversationCallerService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-conversation-caller.service';
import { buildAssistantRunSpec } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-assistant-run-spec.util';
import { AgentRunPersonaService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-persona.service';
import { AgentRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-runner.service';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type InboxTurnOutcome } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-turn-outcome.type';
import { type InboxStreamClaim } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';
import { tagAiChatStreamScope } from 'src/engine/metadata-modules/ai/ai-chat/utils/tag-ai-chat-stream-scope.util';
import { AiBillingService } from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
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

  @Inject(InboxAssistantPolicyService)
  private readonly assistantPolicyService: InboxAssistantPolicyService;

  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    private readonly memberConversationCallerService: InboxMemberConversationCallerService,
    private readonly agentRunnerService: AgentRunnerService,
    private readonly agentRunPersonaService: AgentRunPersonaService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly turnStreamService: AgentTurnStreamService,
    private readonly metricsService: MetricsService,
    private readonly aiModelRegistryService: AiModelRegistryService,
    private readonly actorService: InboxActorService,
    private readonly turnRecorderService: AgentTurnRecorderService,
    private readonly workspaceAiDataPolicyService: WorkspaceAiDataPolicyService,
    private readonly aiBillingService: AiBillingService,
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
    const { sender, authorizedConversation } =
      await this.actorService.authorizeJob({
        workspaceId: data.workspaceId,
        threadId: data.threadId,
        messageId: data.messageId,
        turnId,
        userWorkspaceId: data.userWorkspaceId,
      });

    const isReplyStillAllowed =
      await this.assistantPolicyService.isDecidedReplyStillAllowed({
        workspaceId: data.workspaceId,
        thread: authorizedConversation.thread,
      });

    if (!isReplyStillAllowed) {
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

    const caller = this.memberConversationCallerService.buildCaller({
      threadId: data.threadId,
      sender,
    });
    const spec = buildAssistantRunSpec({
      title: authorizedConversation.thread.title ?? '',
      modelId: data.modelId ?? null,
    });
    const [executionContext, persona] = await Promise.all([
      this.memberConversationCallerService.buildExecutionContext({
        workspaceId: data.workspaceId,
        caller,
      }),
      this.agentRunPersonaService.resolveOrThrow({
        workspaceId: data.workspaceId,
        spec,
      }),
    ]);

    const { turnOutcome } = await workspaceAuthContextStorage.run(
      executionContext.authContext,
      () =>
        this.agentRunnerService.runTurn({
          input: {
            workspaceId: data.workspaceId,
            conversation: { threadId: data.threadId, isCreated: false },
            turnId,
            caller,
            spec,
            persona,
            prompt: null,
            executionContext: {
              ...executionContext,
              browsingContext: data.browsingContext,
            },
          },
          suspension: null,
          stream: { claim, abortSignal },
          // the assistant's turn reads its conversation itself
          openedTurn: { turnId, priorMessages: [] },
        }),
    );

    if (isDefined(turnOutcome)) {
      this.recordTurnOutcome(turnOutcome, turnModelId);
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
            arePremiumModelsAllowed:
              await this.aiBillingService.arePremiumModelsAllowed(workspace.id),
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
