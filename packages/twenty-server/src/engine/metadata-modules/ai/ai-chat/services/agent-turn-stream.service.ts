import { Injectable, Logger } from '@nestjs/common';

import {
  createUIMessageStream,
  type FinishReason,
  getToolName,
  isToolUIPart,
  readUIMessageStream,
  type TextStreamPart,
  type ToolSet,
  toUIMessageStream,
  type UIMessageStreamWriter,
} from 'ai';
import {
  type AgentStreamEvent,
  type ExtendedUIMessage,
  type ExtendedUIMessagePart,
  isSilentInboxMessageParts,
  isToolsOnlyInboxMessageParts,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { v5 as uuidv5 } from 'uuid';

import { toDisplayCredits } from 'src/engine/core-modules/usage/utils/to-display-credits.util';
import { findAwaitingPausingToolParts } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/find-awaiting-pausing-tool-parts.util';
import { type AgentTurn } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-turn.service';
import { type AgentTurnUsage } from 'src/engine/metadata-modules/ai/ai-billing/types/agent-turn-usage.type';
import { type StepDebitResult } from 'src/engine/metadata-modules/ai/ai-billing/types/step-debit-result.type';
import {
  addStepToAgentTurnUsage,
  type AgentTurnUsageStep,
} from 'src/engine/metadata-modules/ai/ai-billing/utils/add-step-to-agent-turn-usage.util';
import { INBOX_CHECKPOINT_INTERVAL_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-checkpoint-interval-ms.constant';
import { InboxCancelSubscriberService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-cancel-subscriber.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxStreamHeartbeatService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-heartbeat.service';
import {
  type InboxStreamClaim,
  InboxStreamRecoveryService,
} from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { InboxThreadLastMessageTextService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-last-message-text.service';
import { type InboxTurnOutcome } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-turn-outcome.type';
import {
  classifyInboxTurnOutcome,
  resolveSupersededTurnOutcome,
} from 'src/engine/metadata-modules/ai/ai-chat/utils/classify-inbox-turn-outcome.util';
import { hasReplyText } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-reply-text.util';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';
import {
  mapErrorToStreamError,
  type StreamErrorPayload,
} from 'src/engine/metadata-modules/ai/ai-history/utils/map-error-to-stream-error.util';
import { getCancelChannel } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-cancel-channel.util';
import { mapInboxTurnOutcomeToTurnStatus } from 'src/engine/metadata-modules/ai/ai-chat/utils/map-inbox-turn-outcome-to-turn-status.util';
import { updateInboxThreadUsage } from 'src/engine/metadata-modules/ai/ai-chat/utils/update-inbox-thread-usage.util';
import { AGENT_TURN_INTERRUPTED_ERROR } from 'src/engine/metadata-modules/ai/ai-history/constants/agent-turn-interrupted-error.constant';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type AiModelConfig } from 'src/engine/metadata-modules/ai/ai-models/types/ai-model-config.type';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

// the reply id derives from the stream, so a retried job overwrites its own reply while each resume writes its own
const ASSISTANT_MESSAGE_ID_NAMESPACE = '0b9c2a3d-4e5f-4a1b-8c2d-3e4f5a6b7c8d';

export type AgentTurnStreamUsage = AgentTurnUsage & {
  conversationSize: number;
};

export type AgentTurnStreamSource = Pick<AgentTurn, 'modelConfig'> & {
  parts: ReadableStream<TextStreamPart<ToolSet>>;
  getStreamError?: () => unknown;
  // writes that must land before the stream closes, such as a generated title
  pendingWrites?: Promise<unknown>;
  canEndWithToolsOnly?: boolean;
};

export type AgentTurnStreamResult = {
  assistantMessageId: string;
  replyParts: ExtendedUIMessagePart[];
  isAborted: boolean;
  streamError: unknown;
  finishReason: FinishReason | undefined;
  usage: AgentTurnStreamUsage;
  modelConfig: AiModelConfig | null;
};

export type AgentTurnCompletion = {
  modelId: string;
  stopReason: StepDebitResult['stopReason'];
  isWaiting?: boolean;
  // a stop the caller saw land after the stream ended, so the turn is recorded as stopped too
  isAborted?: boolean;
  usage?: AgentTurnStreamUsage;
};

export type AgentTurnStreamInput<
  TStarted extends { source: AgentTurnStreamSource },
  TCompletion extends AgentTurnCompletion,
> = {
  workspaceId: string;
  claim: InboxStreamClaim | null;
  // where a turn without a claim streams, when its caller follows it; a claimed turn streams to its thread
  streamChannelId?: string;
  turnId: string;
  agentId: string | null;
  isBuiltInAssistant?: boolean;
  abortSignal?: AbortSignal;
  startTurn: (
    writer: UIMessageStreamWriter<ExtendedUIMessage>,
  ) => Promise<TStarted>;
  completeTurn: (
    streamed: AgentTurnStreamResult & { started: TStarted },
  ) => Promise<TCompletion>;
  isBackgroundRun?: boolean;
};

export type AgentTurnStreamOutput<
  TStarted extends { source: AgentTurnStreamSource },
  TCompletion extends AgentTurnCompletion,
> = {
  streamed: AgentTurnStreamResult & { started: TStarted };
  completion: TCompletion;
  finish: AgentTurnFinish | null;
};

export type AgentTurnFinish = {
  outcome: InboxTurnOutcome;
  isAwaitingAnswer: boolean;
  // the thread as it was before this turn, absent when no reply was saved to it
  threadBefore: InboxThreadWorkspaceEntity | null;
  isSuperseded: boolean;
};

const getTurnEndEvent = ({
  turnId,
  threadId,
  assistantMessageId,
  stopReason,
  outcome,
}: {
  turnId: string;
  threadId: string | null;
  assistantMessageId: string;
  stopReason: StepDebitResult['stopReason'];
  outcome: InboxTurnOutcome | undefined;
}): AgentStreamEvent => {
  if (stopReason === 'workspaceAllowance') {
    return { type: 'credits-exhausted', turnId };
  }

  if (outcome?.kind === 'failed' && outcome.failurePhase === 'interrupted') {
    return { type: 'stream-error', ...AGENT_TURN_INTERRUPTED_ERROR };
  }

  if (isDefined(threadId)) {
    return { type: 'message-persisted', messageId: assistantMessageId, turnId };
  }

  return { type: 'run-finished', turnId };
};

const getTurnWithoutTextReason = ({
  isAborted,
  streamError,
  finishReason,
  stopReason,
}: {
  isAborted: boolean;
  streamError: unknown;
  finishReason: FinishReason | undefined;
  stopReason: StepDebitResult['stopReason'];
}): string => {
  if (isAborted) {
    return 'user-cancelled';
  }

  if (isDefined(streamError)) {
    return 'stream-error';
  }

  if (finishReason === 'content-filter') {
    return 'content-filtered';
  }

  if (stopReason === 'userAllowance') {
    return 'user-credits-exhausted';
  }

  if (stopReason === 'workspaceAllowance') {
    return 'credits-exhausted';
  }

  return 'empty-completion';
};

@Injectable()
export class AgentTurnStreamService {
  private readonly logger = new Logger(AgentTurnStreamService.name);

  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly cancelSubscriberService: InboxCancelSubscriberService,
    private readonly streamHeartbeatService: InboxStreamHeartbeatService,
    private readonly streamRecoveryService: InboxStreamRecoveryService,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly turnRecorderService: AgentTurnRecorderService,
    private readonly threadService: InboxThreadService,
    private readonly inboxThreadLastMessageTextService: InboxThreadLastMessageTextService,
  ) {}

  // Keeps the claim alive and stoppable while the work runs, and releases it however the work ends
  async runClaimed<TResult>({
    claim,
    jobAbortSignal,
    work,
  }: {
    claim: InboxStreamClaim;
    jobAbortSignal?: AbortSignal;
    work: (abortSignal: AbortSignal) => Promise<TResult>;
  }): Promise<TResult> {
    const { threadId, workspaceId, streamId } = claim;
    const abortController = new AbortController();
    const cancelChannel = getCancelChannel(threadId, streamId);
    let stopHeartbeat: (() => void) | undefined;
    let unsubscribeFromCancel: (() => Promise<void>) | undefined;
    let isStoppedByMember = false;
    let turnError: StreamErrorPayload | undefined;

    try {
      await this.eventPublisherService.startStreamState({
        threadId,
        workspaceId,
        streamId,
      });
      stopHeartbeat = this.streamHeartbeatService.startRunning(streamId);

      unsubscribeFromCancel = await this.cancelSubscriberService.subscribe(
        cancelChannel,
        () => {
          isStoppedByMember = true;
          abortController.abort();
        },
      );

      jobAbortSignal?.addEventListener(
        'abort',
        () => {
          abortController.abort(
            new AiException(
              'The response was interrupted before it could finish.',
              AiExceptionCode.STREAM_INTERRUPTED,
            ),
          );
        },
        { once: true },
      );

      return await work(abortController.signal);
    } catch (error) {
      turnError = mapErrorToStreamError(error);

      throw error;
    } finally {
      stopHeartbeat?.();
      await unsubscribeFromCancel?.();
      // what a member queued while they stopped the turn stays queued; a worker shutdown sends it
      await this.streamRecoveryService.release({
        ...claim,
        turnError,
        shouldFlush: !isStoppedByMember,
      });
    }
  }

  // a turn whose completion fails still records the usage it streamed, as billing does
  async streamTurn<
    TStarted extends { source: AgentTurnStreamSource },
    TCompletion extends AgentTurnCompletion,
  >(
    input: AgentTurnStreamInput<TStarted, TCompletion>,
  ): Promise<AgentTurnStreamOutput<TStarted, TCompletion>> {
    const { workspaceId, claim, streamChannelId, turnId } = input;

    return this.streamAndFinishTurn(input).catch(async (error: unknown) => {
      // a claimed turn's failure is recorded and published when its claim is released
      if (!isDefined(claim)) {
        const turnError = mapErrorToStreamError(error);

        // a failure to record it must not hide why the turn failed
        await this.turnRecorderService
          .finish({
            workspaceId,
            turnId,
            status: AgentTurnStatus.FAILED,
            error: turnError,
          })
          .catch((finishError: unknown) =>
            this.logger.warn(
              `Could not record the failure of turn ${turnId} in workspace ${workspaceId}: ${formatErrorWithCause(finishError)}`,
            ),
          );

        if (isDefined(streamChannelId)) {
          await this.eventPublisherService
            .publish({
              threadId: streamChannelId,
              workspaceId,
              event: { type: 'stream-error', ...turnError },
              shouldKeepCatchup: false,
            })
            .catch((publishError: unknown) =>
              this.logger.warn(
                `Could not publish the failure of channel ${streamChannelId} in workspace ${workspaceId}: ${formatErrorWithCause(publishError)}`,
              ),
            );
        }
      }

      throw error;
    });
  }

  private async streamAndFinishTurn<
    TStarted extends { source: AgentTurnStreamSource },
    TCompletion extends AgentTurnCompletion,
  >({
    workspaceId,
    claim,
    streamChannelId,
    turnId,
    agentId,
    isBuiltInAssistant = false,
    abortSignal,
    startTurn,
    completeTurn,
    isBackgroundRun = false,
  }: AgentTurnStreamInput<TStarted, TCompletion>): Promise<
    AgentTurnStreamOutput<TStarted, TCompletion>
  > {
    const threadId = claim?.threadId ?? null;
    const channelId = threadId ?? streamChannelId;
    const streamed = await this.stream({
      workspaceId,
      claim,
      channelId,
      turnId,
      agentId,
      isBuiltInAssistant,
      startTurn,
    });
    const completion = await completeTurn(streamed).catch(
      async (error: unknown) => {
        await this.turnRecorderService.recordUsage({
          workspaceId,
          threadId,
          turnId,
          usage: streamed.usage,
        });

        throw error;
      },
    );

    const finish = await this.finishTurn({
      workspaceId,
      claim,
      turnId,
      agentId,
      result: {
        ...streamed,
        isAborted: streamed.isAborted || (completion.isAborted ?? false),
        usage: completion.usage ?? streamed.usage,
      },
      modelId: completion.modelId,
      stopReason: completion.stopReason,
      isWaiting: completion.isWaiting,
      isBackgroundRun,
      canEndWithToolsOnly: streamed.started.source.canEndWithToolsOnly,
    });

    // a worker shutting down interrupted the turn, which fails rather than ends as stopped
    if (abortSignal?.reason instanceof AiException) {
      throw abortSignal.reason;
    }

    if (isDefined(streamed.streamError)) {
      throw streamed.streamError;
    }

    if (!isDefined(channelId)) {
      return { streamed, completion, finish };
    }

    // the end event follows every chunk, so a subscriber that sees it has the whole reply. The turn is
    // already finished, so a failed send keeps its outcome: live subscribers see the connection as lost,
    // and the saved reply shows once the thread reloads
    await this.eventPublisherService
      .publish({
        threadId: channelId,
        workspaceId,
        event: getTurnEndEvent({
          turnId,
          threadId,
          assistantMessageId: streamed.assistantMessageId,
          stopReason: completion.stopReason,
          outcome: finish?.outcome,
        }),
        shouldKeepCatchup: isDefined(threadId),
      })
      .catch((error: unknown) =>
        this.logger.warn(
          `Could not publish the end of turn ${turnId} on channel ${channelId}: ${formatErrorWithCause(error)}`,
        ),
      );

    return { streamed, completion, finish };
  }

  private async stream<TStarted extends { source: AgentTurnStreamSource }>({
    workspaceId,
    claim,
    channelId,
    turnId,
    agentId,
    isBuiltInAssistant,
    startTurn,
  }: Pick<
    AgentTurnStreamInput<TStarted, AgentTurnCompletion>,
    'workspaceId' | 'claim' | 'turnId' | 'agentId' | 'startTurn'
  > & {
    channelId: string | undefined;
    isBuiltInAssistant: boolean;
  }): Promise<AgentTurnStreamResult & { started: TStarted }> {
    // a turn without a claim keeps no reply, so its id only has to be its own
    const assistantMessageId = uuidv5(
      claim?.streamId ?? turnId,
      ASSISTANT_MESSAGE_ID_NAMESPACE,
    );
    const usage: AgentTurnStreamUsage = {
      inputTokens: 0,
      outputTokens: 0,
      inputCredits: 0,
      outputCredits: 0,
      cacheReadTokens: 0,
      cacheCreationTokens: 0,
      conversationSize: 0,
    };
    const result: AgentTurnStreamResult = {
      assistantMessageId,
      replyParts: [],
      isAborted: false,
      streamError: undefined,
      finishReason: undefined,
      usage,
      modelConfig: null,
    };

    let started: TStarted | undefined;
    let isFinalizing = false;
    let checkpoints: Promise<void> = Promise.resolve();
    let lastCheckpointAt = 0;

    // onEnd fires before the stream drains, so the result is read once it has run
    let markEnded: () => void = () => {};
    const ended = new Promise<void>((resolve) => {
      markEnded = resolve;
    });

    const uiStream = createUIMessageStream<ExtendedUIMessage>({
      execute: async ({ writer }) => {
        started = await startTurn(writer);

        const { source } = started;

        result.modelConfig = source.modelConfig;

        writer.merge(
          toUIMessageStream({
            stream: source.parts,
            onError: formatErrorWithCause,
            sendStart: true,
            sendReasoning: true,
            generateMessageId: () => assistantMessageId,
            messageMetadata: ({ part }) =>
              this.computeMessageMetadata({
                part,
                modelConfig: source.modelConfig,
                usage,
                turnId,
                agentId,
                isBuiltInAssistant,
              }),
            onEnd: async ({ responseMessage, isAborted, finishReason }) => {
              try {
                result.streamError ??= source.getStreamError?.();
                result.replyParts = responseMessage.parts;
                result.isAborted = isAborted;
                result.finishReason = finishReason;
                isFinalizing = true;
                await source.pendingWrites;
              } finally {
                markEnded();
              }
            },
          }),
        );
      },
      // errors thrown before the model stream merges never reach onEnd
      onError: (error) => {
        result.streamError = error;
        markEnded();

        return formatErrorWithCause(error);
      },
    });

    const [publishStream, checkpointStream] = isDefined(claim)
      ? uiStream.tee()
      : [uiStream, null];

    if (isDefined(claim) && isDefined(checkpointStream)) {
      void (async () => {
        try {
          for await (const message of readUIMessageStream<ExtendedUIMessage>({
            stream: checkpointStream,
            terminateOnError: false,
          })) {
            const now = Date.now();

            if (
              isFinalizing ||
              message.parts.length === 0 ||
              now - lastCheckpointAt < INBOX_CHECKPOINT_INTERVAL_MS
            ) {
              continue;
            }

            lastCheckpointAt = now;
            const parts = message.parts;

            checkpoints = checkpoints
              .then(async () => {
                if (isFinalizing) {
                  return;
                }

                await this.conversationWriterService.upsertAssistantMessage({
                  workspaceId,
                  id: assistantMessageId,
                  threadId: claim.threadId,
                  turnId,
                  agentId,
                  parts,
                });
              })
              .catch((error) => {
                this.logger.warn(
                  `Failed to checkpoint assistant message for stream ${claim.streamId}: ${formatErrorWithCause(error)}`,
                );
              });
          }
        } catch {
          // best-effort; the reply is saved whole once the turn ends
        }
      })();
    }

    for await (const chunk of publishStream) {
      if (!isDefined(channelId) || chunk.type === 'error') {
        continue;
      }

      await this.eventPublisherService.publish({
        threadId: channelId,
        workspaceId,
        event: {
          type: 'stream-chunk',
          chunk: chunk as Record<string, unknown>,
        },
        shouldKeepCatchup: isDefined(claim),
      });
    }

    await ended;
    await checkpoints;

    if (!isDefined(started)) {
      throw result.streamError;
    }

    return { ...result, started };
  }

  // Saves the reply and ends the turn, unless another stream took the thread over meanwhile. A turn that
  // waits on a person or an event is recorded as waiting rather than done. A turn whose stream failed
  // only records its usage: its failure is recorded with the stream's claim, or by streamTurn without one
  private async finishTurn({
    workspaceId,
    claim,
    turnId,
    agentId,
    result,
    modelId,
    stopReason,
    isWaiting = false,
    isBackgroundRun = false,
    canEndWithToolsOnly = false,
  }: Pick<
    AgentTurnStreamInput<
      { source: AgentTurnStreamSource },
      AgentTurnCompletion
    >,
    'workspaceId' | 'claim' | 'turnId' | 'agentId'
  > &
    Pick<AgentTurnStreamSource, 'canEndWithToolsOnly'> & {
      result: AgentTurnStreamResult;
      modelId: string;
      stopReason: StepDebitResult['stopReason'];
      isWaiting?: boolean;
      // a background run's reply stays out of the inbox unless it asks something, and its result
      // stands in for a written reply
      isBackgroundRun?: boolean;
    }): Promise<AgentTurnFinish | null> {
    const threadId = claim?.threadId ?? null;
    const { replyParts, assistantMessageId } = result;
    const hasText = hasReplyText(replyParts);
    const awaitingParts = findAwaitingPausingToolParts(replyParts);
    // without an answerable call nothing can resume the turn, so fail rather than wait forever
    const isAwaitingAnswer =
      awaitingParts.length > 0 &&
      awaitingParts.every(({ isAnswerable }) => isAnswerable);
    const outcome = classifyInboxTurnOutcome({
      hasText,
      isAborted: result.isAborted,
      isInterrupted: result.finishReason === 'interrupted',
      isAwaitingUserAnswer: awaitingParts.length > 0 || isWaiting,
      isSilent: isSilentInboxMessageParts(replyParts),
      isToolsOnly:
        canEndWithToolsOnly &&
        result.finishReason === 'stop' &&
        isToolsOnlyInboxMessageParts(replyParts),
      isContentFiltered: result.finishReason === 'content-filter',
      stopReason,
      isTextReplyRequired: !isBackgroundRun,
    });
    const isQuiet =
      outcome.kind === 'completed' &&
      (outcome.outcome === 'silent' || outcome.outcome === 'tools_only');

    if (!isBackgroundRun && isDefined(claim)) {
      this.logTurnWithoutText({
        claim,
        result,
        modelId,
        stopReason,
        hasText,
        isQuiet,
        hasAwaitingCall: awaitingParts.length > 0,
      });
    }

    const turnStatus = mapInboxTurnOutcomeToTurnStatus(outcome);
    const finishTurn = () =>
      this.turnRecorderService.finish({
        workspaceId,
        turnId,
        ...turnStatus,
        modelId,
        streamClaim: claim ?? undefined,
      });

    await this.turnRecorderService.recordUsage({
      workspaceId,
      threadId,
      turnId,
      usage: result.usage,
    });

    if (isDefined(result.streamError)) {
      return null;
    }

    if (replyParts.length === 0 || !isDefined(claim)) {
      await finishTurn();

      return {
        outcome,
        isAwaitingAnswer,
        threadBefore: null,
        isSuperseded: false,
      };
    }

    const threadBefore = await this.threadRepository.findOne(workspaceId, {
      where: { id: claim.threadId },
    });

    if (!isDefined(threadBefore) || isDefined(threadBefore.deletedAt)) {
      return {
        outcome: resolveSupersededTurnOutcome(outcome),
        isAwaitingAnswer,
        threadBefore: null,
        isSuperseded: true,
      };
    }

    const shouldRecordActivity =
      !isQuiet && (!isBackgroundRun || isAwaitingAnswer);
    const lastMessageText = shouldRecordActivity
      ? await this.inboxThreadLastMessageTextService.fromReplyParts({
          workspaceId,
          replyParts,
        })
      : null;

    await this.conversationWriterService.upsertAssistantMessage({
      workspaceId,
      id: assistantMessageId,
      threadId: claim.threadId,
      turnId,
      agentId,
      parts: replyParts,
    });

    const totalsUpdate = await updateInboxThreadUsage({
      repository: this.threadRepository,
      workspaceId,
      threadId: claim.threadId,
      streamId: claim.streamId,
      lastMessageText,
      shouldRecordActivity,
      usage: {
        contextWindowTokens: result.modelConfig?.contextWindowTokens ?? null,
        conversationSize: result.usage.conversationSize,
        pendingQuestionMessageId: isAwaitingAnswer ? assistantMessageId : null,
      },
    });

    if (!totalsUpdate.affected) {
      // the reply is saved even though a newer stream owns the thread, and its activity is
      // best-effort so it never turns the saved reply into an error
      if (!isQuiet && !isBackgroundRun) {
        await this.threadService
          .recordThreadActivity({
            workspaceId,
            threadId: claim.threadId,
            text: lastMessageText,
          })
          .catch((error: unknown) =>
            this.logger.warn(
              `Could not record reply activity on thread ${claim.threadId}: ${formatErrorWithCause(error)}`,
            ),
          );
      }

      return {
        outcome: resolveSupersededTurnOutcome(outcome),
        isAwaitingAnswer,
        threadBefore,
        isSuperseded: true,
      };
    }

    if (awaitingParts.length > 0 && !isAwaitingAnswer) {
      throw new AiException(
        'A call waiting on the user could not be read',
        AiExceptionCode.INVALID_TOOL_CALL_OUTPUT,
      );
    }

    await finishTurn();

    return { outcome, isAwaitingAnswer, threadBefore, isSuperseded: false };
  }

  private logTurnWithoutText({
    claim: { threadId, workspaceId },
    result: { replyParts, isAborted, streamError, finishReason, usage },
    modelId,
    stopReason,
    hasText,
    isQuiet,
    hasAwaitingCall,
  }: {
    claim: Pick<InboxStreamClaim, 'threadId' | 'workspaceId'>;
    result: Pick<
      AgentTurnStreamResult,
      'replyParts' | 'isAborted' | 'streamError' | 'finishReason' | 'usage'
    >;
    modelId: string;
    stopReason: StepDebitResult['stopReason'];
    hasText: boolean;
    isQuiet: boolean;
    hasAwaitingCall: boolean;
  }): void {
    if ((!isAborted && hasText) || hasAwaitingCall || isQuiet) {
      return;
    }

    const reason = getTurnWithoutTextReason({
      isAborted,
      streamError,
      finishReason,
      stopReason,
    });

    const errorDetail = isDefined(streamError)
      ? formatErrorWithCause(streamError)
      : 'none';

    const partLabels = replyParts.map((part) =>
      isToolUIPart(part) ? `tool:${getToolName(part)}` : part.type,
    );

    this.logger.warn(
      `[AI_CHAT_NO_TEXT] Assistant turn ended without a text reply — ` +
        `reason=${reason}, model=${modelId}, ` +
        `threadId=${threadId}, workspaceId=${workspaceId}, ` +
        `isAborted=${isAborted}, stopReason=${stopReason}, hasText=${hasText}, ` +
        `streamError=${errorDetail}, ` +
        `inputTokens=${usage.inputTokens},` +
        `responseMessage.parts=${partLabels.length} [${partLabels.join(', ')}]`,
    );

    if (streamError instanceof Error && isDefined(streamError.stack)) {
      this.logger.warn(
        `[AI_CHAT_NO_TEXT] streamError stack — threadId=${threadId}: ${streamError.stack}`,
      );
    }
  }

  private computeMessageMetadata({
    part,
    modelConfig,
    usage,
    turnId,
    agentId,
    isBuiltInAssistant,
  }: {
    part: { type: string } & AgentTurnUsageStep;
    modelConfig: AiModelConfig;
    usage: AgentTurnStreamUsage;
    turnId: string;
    agentId: string | null;
    isBuiltInAssistant: boolean;
  }) {
    // a step that failed before the model answered still ends with a finish-step, one without token counts;
    // one whose model answered with an error finish reason reports real usage and is billed
    if (
      part.type === 'finish-step' &&
      (isDefined(part.usage?.inputTokens) ||
        isDefined(part.usage?.outputTokens))
    ) {
      Object.assign(usage, addStepToAgentTurnUsage(modelConfig, usage, part));
      usage.conversationSize =
        part.usage?.inputTokens ?? usage.conversationSize;
    }

    if (part.type === 'start') {
      return {
        startedAt: new Date().toISOString(),
        turnId,
        agentId,
        isBuiltInAssistant,
      };
    }

    if (part.type === 'finish') {
      const finishedAt = new Date().toISOString();

      return {
        createdAt: finishedAt,
        finishedAt,
        usage: {
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          cachedInputTokens: usage.cacheReadTokens,
          inputCredits: toDisplayCredits(usage.inputCredits),
          outputCredits: toDisplayCredits(usage.outputCredits),
          conversationSize: usage.conversationSize,
        },
        model: {
          contextWindowTokens: modelConfig.contextWindowTokens,
        },
      };
    }

    return undefined;
  }
}
