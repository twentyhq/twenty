import { Inject, Injectable, Logger } from '@nestjs/common';

import { isUndefined } from '@sniptt/guards';
import { type AgentStreamEvent, type AgentRunSummary } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { AGENT_RUN_CONVERSATION_BUSY } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-conversation-busy.constant';
import { AGENT_RUN_STOPPED_ERROR } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-stopped-error.constant';
import { CONTINUE_AGENT_RUN_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/continue-agent-run-job-name.constant';
import { AgentRunCallerHandlerRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-handler-registry.service';
import { AgentRunConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-conversation.service';
import { AgentRunPersonaService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-persona.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { AgentRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-runner.service';
import { type AgentRunContinuationCompletion } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-continuation-completion.type';
import { type AgentRunExecutionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-execution-context.type';
import { type AgentRunStream } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-stream.type';
import { type AgentRunSuspension } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-suspension.type';
import { type AgentRunnerOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-runner-outcome.type';
import { type AgentRunnerResult } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-runner-result.type';
import { type ContinueAgentRunJobData } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/continue-agent-run-job-data.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { findAgentRunWaker } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/find-agent-run-waker.util';
import { buildAgentRunContinuationTurnId } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-continuation-turn-id.util';
import { buildAgentRunFailedOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-failed-outcome.util';
import { canRecoverAgentRunContinuationCompletion } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/can-recover-agent-run-continuation-completion.util';
import { readAgentRunSuspensionOrThrow } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/read-agent-run-suspension-or-throw.util';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxReplyContinuationPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-continuation-policy.service';
import { InboxStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';
import { AGENT_TURN_INTERRUPTED_ERROR } from 'src/engine/metadata-modules/ai/ai-history/constants/agent-turn-interrupted-error.constant';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { getAgentHistoryRepositoryToken } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentConversationReaderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-reader.service';
import { AgentTurnRunIdFenceService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-run-id-fence.service';
import { AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { mapErrorToStreamError } from 'src/engine/metadata-modules/ai/ai-history/utils/map-error-to-stream-error.util';
import { markTurnCreatorAsBuiltInAssistant } from 'src/engine/metadata-modules/ai/ai-history/utils/mark-turn-creator-as-built-in-assistant.util';

const CONTINUATION_INPUT_REJECTED = Symbol('continuation-input-rejected');

type RunContinuation = {
  turnId: string;
  wakeUpId: string;
  queuedMessageIds: string[];
  requiresQueuedMessages: boolean;
};

type PreparedRunContinuation = {
  turnId: string;
  wakeUpId: string;
  persona: ResolvedAgentRunPersona;
  executionContext: AgentRunExecutionContext;
};

@Injectable()
export class AgentRunContinuationService {
  private readonly logger = new Logger(AgentRunContinuationService.name);

  @Inject(InboxReplyContinuationPolicyService)
  private readonly replyContinuationPolicyService: InboxReplyContinuationPolicyService;

  @Inject(AgentTurnRunIdFenceService)
  private readonly agentTurnRunIdFenceService: AgentTurnRunIdFenceService;

  @Inject(getAgentHistoryRepositoryToken('inboxThread'))
  private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>;

  constructor(
    private readonly agentRunnerService: AgentRunnerService,
    private readonly agentRunConversationService: AgentRunConversationService,
    private readonly conversationReaderService: AgentConversationReaderService,
    private readonly agentRunSuspensionService: AgentRunSuspensionService,
    private readonly callerHandlerRegistry: AgentRunCallerHandlerRegistryService,
    private readonly pendingWakeUpService: PendingWakeUpService,
    private readonly streamRecoveryService: InboxStreamRecoveryService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly agentRunPersonaService: AgentRunPersonaService,
    private readonly turnRecorderService: AgentTurnRecorderService,
  ) {}

  // the wake-up is removed only once the caller has the outcome, so a job that died midway finds it again
  async continue(jobData: ContinueAgentRunJobData): Promise<void> {
    const { workspaceId, threadId, wakeUpId, outcome } = jobData;

    const wakeUp = await this.pendingWakeUpService.find({
      workspaceId,
      wakeUpId,
    });

    if (!isDefined(wakeUp)) {
      return;
    }

    const suspension = readAgentRunSuspensionOrThrow(wakeUp.payload);

    const continued = await this.agentRunConversationService.runClaimed({
      workspaceId,
      threadId,
      title: suspension.runSpec.title,
      work: async (stream) => {
        // a duplicate job waited for the conversation while the first one went on and claimed the wake-up
        const currentWakeUp = await this.pendingWakeUpService.find({
          workspaceId,
          wakeUpId,
        });

        if (!isDefined(currentWakeUp)) {
          return null;
        }

        const currentSuspension = readAgentRunSuspensionOrThrow(
          currentWakeUp.payload,
        );
        const turnId = buildAgentRunContinuationTurnId(wakeUpId);
        const recoveredContinuation = await this.recoverContinuation({
          workspaceId,
          threadId,
          turnId,
          wakeUpId,
          suspension: currentSuspension,
          isAwaitingAnswer: currentWakeUp.condition.type === 'ANSWER',
          stream,
        });

        if (!isUndefined(recoveredContinuation)) {
          return recoveredContinuation;
        }

        const continuation = await this.findContinuation({
          workspaceId,
          threadId,
          turnId,
          wakeUpId,
          outcomeType: outcome.type,
        });
        const result = await this.continueSuspendedRun({
          workspaceId,
          threadId,
          suspension: currentSuspension,
          isAwaitingAnswer: currentWakeUp.condition.type === 'ANSWER',
          outcome,
          stream,
          continuation,
        });

        if (result === CONTINUATION_INPUT_REJECTED) {
          await this.publishContinuationEvent({
            workspaceId,
            threadId,
            event: { type: 'stream-ended' },
          });

          return null;
        }

        await this.pendingWakeUpService.claim({ workspaceId, wakeUpId });

        return result;
      },
    });

    if (continued === AGENT_RUN_CONVERSATION_BUSY) {
      await this.agentRunConversationService.waitForThread({
        workspaceId,
        threadId,
        jobName: CONTINUE_AGENT_RUN_JOB_NAME,
        jobData,
        spec: suspension.runSpec,
      });

      return;
    }

    if (continued?.outcome.status === 'SUSPENDED') {
      await this.agentRunSuspensionService.showSuspension({
        workspaceId,
        caller: suspension.caller,
        threadId,
        summary: continued.summary,
      });
    }
  }

  private async findContinuation({
    workspaceId,
    threadId,
    turnId,
    wakeUpId,
    outcomeType,
  }: {
    workspaceId: string;
    threadId: string;
    turnId: string;
    wakeUpId: string;
    outcomeType: ContinueAgentRunJobData['outcome']['type'];
  }): Promise<RunContinuation | typeof CONTINUATION_INPUT_REJECTED> {
    const queuedMessageIds =
      await this.replyContinuationPolicyService.findAllowedQueuedMessageIds({
        workspaceId,
        threadId,
      });

    const requiresQueuedMessages = outcomeType === 'MESSAGE_RECEIVED';

    if (requiresQueuedMessages && !isNonEmptyArray(queuedMessageIds)) {
      return CONTINUATION_INPUT_REJECTED;
    }

    return { turnId, wakeUpId, queuedMessageIds, requiresQueuedMessages };
  }

  private async recoverContinuation({
    workspaceId,
    threadId,
    turnId,
    wakeUpId,
    suspension,
    isAwaitingAnswer,
    stream,
  }: {
    workspaceId: string;
    threadId: string;
    turnId: string;
    wakeUpId: string;
    suspension: AgentRunSuspension;
    isAwaitingAnswer: boolean;
    stream: AgentRunStream;
  }): Promise<AgentRunnerResult | null | undefined> {
    const turn = await this.turnRecorderService.findTurn({
      workspaceId,
      turnId,
    });

    if (!isDefined(turn)) {
      return undefined;
    }

    const completion = suspension.continuationCompletion;
    const canRecoverCompletion = canRecoverAgentRunContinuationCompletion({
      turn,
      completion,
    });
    const result =
      canRecoverCompletion && isDefined(completion)
        ? await this.recoverCompletedContinuation({
            workspaceId,
            threadId,
            wakeUpId,
            suspension,
            completion,
            stream,
          })
        : null;

    if (!canRecoverCompletion) {
      await this.settleInterruptedContinuation({
        workspaceId,
        threadId,
        turnId,
        turnStatus: turn.status,
        suspension,
        isAwaitingAnswer,
        stream,
      });
    }

    await this.pendingWakeUpService.claim({ workspaceId, wakeUpId });
    await this.publishContinuationEvent({
      workspaceId,
      threadId,
      event: { type: 'stream-ended' },
    });

    return result;
  }

  private async settleInterruptedContinuation({
    workspaceId,
    threadId,
    turnId,
    turnStatus,
    suspension,
    isAwaitingAnswer,
    stream,
  }: {
    workspaceId: string;
    threadId: string;
    turnId: string;
    turnStatus: AgentTurnStatus;
    suspension: AgentRunSuspension;
    isAwaitingAnswer: boolean;
    stream: AgentRunStream;
  }): Promise<void> {
    if (turnStatus === AgentTurnStatus.RUNNING) {
      await this.turnRecorderService.finish({
        workspaceId,
        turnId,
        status: AgentTurnStatus.FAILED,
        error: AGENT_TURN_INTERRUPTED_ERROR,
      });
    }

    await this.agentRunSuspensionService.settle({
      workspaceId,
      threadId,
      suspension,
      outcome: {
        status: 'FAILED',
        error: AGENT_TURN_INTERRUPTED_ERROR.message,
      },
      isAwaitingAnswer,
      streamId: stream.claim.streamId,
    });
  }

  private async recoverCompletedContinuation({
    workspaceId,
    threadId,
    wakeUpId,
    suspension,
    completion,
    stream,
  }: {
    workspaceId: string;
    threadId: string;
    wakeUpId: string;
    suspension: AgentRunSuspension;
    completion: AgentRunContinuationCompletion;
    stream: AgentRunStream;
  }): Promise<AgentRunnerResult> {
    const hasAnsweredQuestion =
      completion.isAwaitingAnswer &&
      (!isDefined(completion.questionMessageId) ||
        !(await this.threadRepository.existsBy(workspaceId, {
          id: threadId,
          pendingQuestionMessageId: completion.questionMessageId,
        })));
    const answeredQuestionOutcome: AgentRunnerOutcome | undefined =
      hasAnsweredQuestion && !isDefined(completion.execution.stopReason)
        ? { status: 'FAILED', error: AGENT_TURN_INTERRUPTED_ERROR.message }
        : undefined;
    const abortedOutcome: AgentRunnerOutcome | undefined = completion.isAborted
      ? { status: 'FAILED', error: AGENT_RUN_STOPPED_ERROR }
      : undefined;
    const outcome =
      completion.settledOutcome ??
      abortedOutcome ??
      answeredQuestionOutcome ??
      (await this.agentRunnerService.settleTurn({
        input: {
          workspaceId,
          caller: suspension.caller,
          spec: suspension.runSpec,
        },
        turnId: completion.turnId,
        execution: completion.execution,
        wait: isDefined(completion.waitCondition)
          ? { condition: completion.waitCondition }
          : undefined,
        isAwaitingAnswer: completion.isAwaitingAnswer && !hasAnsweredQuestion,
        summary: completion.summary,
        suspension,
        stream,
      }));

    await this.settleContinuation({
      workspaceId,
      threadId,
      wakeUpId,
      suspension,
      completion,
      outcome,
      summary: completion.summary,
      isAwaitingAnswer: completion.isAwaitingAnswer && !hasAnsweredQuestion,
      streamId: stream.claim.streamId,
    });

    return { outcome, summary: completion.summary };
  }

  // kept with the completion, so a job retried after settling settles again with the same outcome
  private async settleContinuation({
    workspaceId,
    threadId,
    wakeUpId,
    suspension,
    completion,
    outcome,
    summary,
    isAwaitingAnswer,
    streamId,
  }: {
    workspaceId: string;
    threadId: string;
    wakeUpId: string;
    suspension: AgentRunSuspension;
    completion: AgentRunContinuationCompletion | undefined;
    outcome: AgentRunnerOutcome;
    summary: AgentRunSummary;
    isAwaitingAnswer: boolean;
    streamId: string;
  }): Promise<void> {
    if (isDefined(completion)) {
      await this.pendingWakeUpService.updatePayload({
        workspaceId,
        wakeUpId,
        payload: {
          ...suspension,
          continuationCompletion: { ...completion, settledOutcome: outcome },
        },
      });
    }

    if (outcome.status !== 'SUSPENDED') {
      await this.agentRunSuspensionService.settle({
        workspaceId,
        threadId,
        suspension,
        outcome,
        summary,
        isAwaitingAnswer,
        streamId,
      });
    }
  }

  private async publishContinuationEvent({
    workspaceId,
    threadId,
    event,
  }: {
    workspaceId: string;
    threadId: string;
    event: AgentStreamEvent;
  }): Promise<void> {
    await this.eventPublisherService
      .publish({ workspaceId, threadId, event })
      .catch((error: unknown) =>
        this.logger.warn(
          `Could not publish ${event.type} for workspace ${workspaceId}, thread ${threadId}: ${formatErrorWithCause(error)}`,
        ),
      );
  }

  private async continueSuspendedRun({
    workspaceId,
    threadId,
    suspension,
    isAwaitingAnswer,
    outcome,
    stream,
    continuation,
  }: Omit<ContinueAgentRunJobData, 'wakeUpId'> & {
    suspension: AgentRunSuspension;
    isAwaitingAnswer: boolean;
    stream: AgentRunStream;
    continuation: RunContinuation | typeof CONTINUATION_INPUT_REJECTED;
  }): Promise<AgentRunnerResult | typeof CONTINUATION_INPUT_REJECTED | null> {
    if (continuation === CONTINUATION_INPUT_REJECTED) {
      return CONTINUATION_INPUT_REJECTED;
    }

    const { runSpec } = suspension;
    const handler = this.callerHandlerRegistry.getHandlerOrThrow(
      suspension.caller.type,
    );
    const waker = findAgentRunWaker({
      outcome,
      queuedMessageIds: continuation.queuedMessageIds,
    });

    let caller = suspension.caller;
    let result: AgentRunnerResult;

    try {
      if (isDefined(waker)) {
        caller =
          (await handler.onWokenByMember?.({
            workspaceId,
            caller,
            threadId,
            waker,
          })) ?? caller;
      }

      if ((await handler.getWaitingState({ workspaceId, caller })) === 'GONE') {
        await this.agentRunSuspensionService.closeAwaitedCalls({
          workspaceId,
          threadId,
          isAwaitingAnswer,
          streamId: stream.claim.streamId,
        });

        return null;
      }

      if (outcome.type === 'ANSWERED' && 'error' in outcome.answer) {
        throw new Error(outcome.answer.error);
      }

      const preparedContinuation = await this.prepareContinuation({
        workspaceId,
        threadId,
        caller,
        runSpec,
        runId: suspension.runId,
        continuation,
      });

      if (preparedContinuation === CONTINUATION_INPUT_REJECTED) {
        return CONTINUATION_INPUT_REJECTED;
      }

      // a wait the run called alongside a question is over once the question is answered
      await this.agentRunSuspensionService.recordWaitOutcome({
        workspaceId,
        threadId,
        outcome: outcome.type === 'ANSWERED' ? { type: 'CANCELLED' } : outcome,
      });

      if (outcome.type === 'MESSAGE_RECEIVED' && isAwaitingAnswer) {
        // a member who writes instead of answering moves on from the question, as in chat
        await this.agentRunSuspensionService.closePendingQuestion({
          workspaceId,
          threadId,
          streamId: stream.claim.streamId,
          turnStatus: AgentTurnStatus.COMPLETED,
        });
      }

      const { persona, executionContext } = preparedContinuation;

      result = await workspaceAuthContextStorage.run(
        executionContext.authContext,
        async () =>
          this.agentRunnerService.runTurn({
            input: {
              workspaceId,
              conversation: { threadId, isCreated: false },
              caller,
              spec: runSpec,
              persona,
              prompt: null,
              executionContext,
            },
            suspension: { ...suspension, caller },
            stream,
            continuationWakeUpId: preparedContinuation.wakeUpId,
            openedTurn: {
              turnId: preparedContinuation.turnId,
              priorMessages: await this.conversationReaderService.loadMessages({
                workspaceId,
                threadId,
                viewer: executionContext.conversationViewer,
              }),
            },
          }),
      );
    } catch (error) {
      if (
        await this.hasRecoverableContinuationCompletion({
          workspaceId,
          wakeUpId: continuation.wakeUpId,
          turnId: continuation.turnId,
        })
      ) {
        throw error;
      }

      await this.agentRunSuspensionService.settle({
        workspaceId,
        threadId,
        suspension,
        outcome: buildAgentRunFailedOutcome(error),
        isAwaitingAnswer,
        streamId: stream.claim.streamId,
      });
      await this.streamRecoveryService.release({
        ...stream.claim,
        turnError: mapErrorToStreamError(error),
        shouldFlush: true,
      });

      return null;
    }

    await this.settleContinuation({
      workspaceId,
      threadId,
      wakeUpId: continuation.wakeUpId,
      suspension,
      completion: result.continuationCompletion,
      outcome: result.outcome,
      summary: result.summary,
      isAwaitingAnswer: false,
      streamId: stream.claim.streamId,
    });

    return result;
  }

  private async hasRecoverableContinuationCompletion({
    workspaceId,
    wakeUpId,
    turnId,
  }: {
    workspaceId: string;
    wakeUpId: string;
    turnId: string;
  }): Promise<boolean> {
    const wakeUp = await this.pendingWakeUpService.find({
      workspaceId,
      wakeUpId,
    });

    if (!isDefined(wakeUp)) {
      return true;
    }

    const turn = await this.turnRecorderService.findTurn({
      workspaceId,
      turnId,
    });

    return (
      isDefined(turn) &&
      canRecoverAgentRunContinuationCompletion({
        turn,
        completion: readAgentRunSuspensionOrThrow(wakeUp.payload)
          .continuationCompletion,
      })
    );
  }

  private async prepareContinuation({
    workspaceId,
    threadId,
    caller,
    runSpec,
    runId,
    continuation: {
      turnId,
      wakeUpId,
      queuedMessageIds,
      requiresQueuedMessages,
    },
  }: Pick<AgentRunSuspension, 'caller' | 'runSpec' | 'runId'> & {
    workspaceId: string;
    threadId: string;
    continuation: RunContinuation;
  }): Promise<PreparedRunContinuation | typeof CONTINUATION_INPUT_REJECTED> {
    const execution = await this.resolveContinuationExecution({
      workspaceId,
      caller,
      runSpec,
    });
    const openedTurn = await this.agentRunConversationService.openTurn({
      workspaceId,
      threadId,
      turnId,
      queuedMessageIds,
      requiresQueuedMessages,
      agentId: execution.persona.agentId,
      runId: (await this.agentTurnRunIdFenceService.hasRunId(workspaceId))
        ? runId
        : undefined,
      createdBy:
        execution.persona.type === 'assistant'
          ? markTurnCreatorAsBuiltInAssistant(
              execution.executionContext.turnCreatedBy,
            )
          : execution.executionContext.turnCreatedBy,
      senderWorkspaceMemberId: null,
      senderApplicationId: null,
      messages: [],
    });

    if (!isDefined(openedTurn)) {
      return CONTINUATION_INPUT_REJECTED;
    }

    if (openedTurn.hasTakenQueuedMessages) {
      await this.publishContinuationEvent({
        workspaceId,
        threadId,
        event: { type: 'queue-updated' },
      });
    }

    return { ...execution, turnId: openedTurn.turnId, wakeUpId };
  }

  private async resolveContinuationExecution({
    workspaceId,
    caller,
    runSpec,
  }: Pick<AgentRunSuspension, 'caller' | 'runSpec'> & {
    workspaceId: string;
  }): Promise<Pick<PreparedRunContinuation, 'persona' | 'executionContext'>> {
    const [persona, executionContext] = await Promise.all([
      this.agentRunPersonaService.resolveOrThrow({
        workspaceId,
        spec: runSpec,
      }),
      this.callerHandlerRegistry
        .getHandlerOrThrow(caller.type)
        .buildExecutionContext({ workspaceId, caller }),
    ]);

    return { persona, executionContext };
  }
}
