import { Injectable, Logger } from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import { isNonEmptyString } from '@sniptt/guards';
import { type AgentRunSummary, type ExtendedUIMessage } from 'twenty-shared/ai';
import { type PendingWakeUpCondition } from 'twenty-shared/pending-wake-up';
import {
  assertIsDefinedOrThrow,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { AGENT_RUN_CONVERSATION_BUSY } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-conversation-busy.constant';
import { AGENT_RUN_OUT_OF_CREDITS_ERROR } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-out-of-credits-error.constant';
import { AGENT_RUN_STOPPED_ERROR } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-run-stopped-error.constant';
import { RUN_AGENT_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/run-agent-job-name.constant';
import { AGENT_WAIT_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/agent-wait-prompt.constant';
import { findAwaitingPausingToolParts } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/find-awaiting-pausing-tool-parts.util';
import { type AgentRunDelegation } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/agent-run-delegation.type';
import { createAgentWaitTools } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/create-agent-wait-tools.util';
import { findAgentRunWait } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/find-agent-run-wait.util';
import { AgentRunCallerHandlerRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-handler-registry.service';
import { AgentRunDelegationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-delegation.service';
import { AgentRunConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-conversation.service';
import { AgentRunJobScopeService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-job-scope.service';
import { AgentRunPersonaService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-persona.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { AgentRunTurnService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn.service';
import { type AgentRunTurnStarter } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn-starter-registry.service';
import {
  type AgentRunSpec,
  type ConfiguredAgentRunSpec,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-spec.type';
import { AgentRunStopService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-run-stop.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { isUniqueViolationError } from 'src/engine/workspace-query-executor/utils/is-unique-violation-error.util';
import { type AgentExecutionResult } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-execution-result.type';
import { type AgentRunCaller } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller.type';
import { type AgentRunCallerHandler } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-handler.type';
import { type AgentRunCallerOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-outcome.type';
import { type AgentRunContinuationCompletion } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-continuation-completion.type';
import { type AgentRunStream } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-stream.type';
import { type AgentRunSuspension } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-suspension.type';
import { type AgentRunnerOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-runner-outcome.type';
import { type AgentRunnerResult } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-runner-result.type';
import { type AgentRunnerRunInput } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-runner-run-input.type';
import { type InRequestAgentRun } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/in-request-agent-run.type';
import { type RunAgentJobData } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/run-agent-job-data.type';
import { buildAgentRunFailedOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-failed-outcome.util';
import { buildAgentRunSummary } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-summary.util';
import { sumAgentRunSummaries } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/sum-agent-run-summaries.util';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-record-event.service';
import {
  type AgentTurnStreamResult,
  AgentTurnStreamService,
} from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';
import { AGENT_TURN_INTERRUPTED_ERROR } from 'src/engine/metadata-modules/ai/ai-history/constants/agent-turn-interrupted-error.constant';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentConversationReaderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-reader.service';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';
import { addStepToAgentTurnUsage } from 'src/engine/metadata-modules/ai/ai-billing/utils/add-step-to-agent-turn-usage.util';
import { withDedicatedAiTrace } from 'src/engine/metadata-modules/ai/ai-models/utils/with-dedicated-ai-trace.util';

const AGENT_RUN_MAX_CONTINUATIONS = 50;

const buildRunAlreadyExistsException = (runId: string) =>
  new AiException(
    `Run ${runId} already exists; pass a new runId`,
    AiExceptionCode.INVALID_AGENT_INPUT,
  );

type InRequestAgentRunInput = Omit<
  AgentRunnerRunInput,
  'conversation' | 'caller' | 'persona' | 'spec'
> & {
  // where the caller follows the run, which it then names with turnId
  streamChannelId?: string;
} & (
    | { spec: ConfiguredAgentRunSpec; turnStarter?: never }
    // the assistant has no conversation here whose chat would build its turn, so its caller does
    | {
        spec: Exclude<AgentRunSpec, ConfiguredAgentRunSpec>;
        turnStarter: AgentRunTurnStarter;
      }
  );

type OpenedAgentRunTurn = {
  turnId: string;
  priorMessages: ExtendedUIMessage[];
};

@Injectable()
export class AgentRunnerService {
  private readonly logger = new Logger(AgentRunnerService.name);

  constructor(
    private readonly agentRunTurnService: AgentRunTurnService,
    private readonly agentRunConversationService: AgentRunConversationService,
    private readonly agentRunDelegationService: AgentRunDelegationService,
    private readonly conversationReaderService: AgentConversationReaderService,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly agentRunSuspensionService: AgentRunSuspensionService,
    private readonly callerHandlerRegistry: AgentRunCallerHandlerRegistryService,
    private readonly pendingWakeUpService: PendingWakeUpService,
    private readonly turnStreamService: AgentTurnStreamService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly agentRunJobScopeService: AgentRunJobScopeService,
    @InjectMessageQueue(MessageQueue.aiQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly agentRunPersonaService: AgentRunPersonaService,
    private readonly turnRecorderService: AgentTurnRecorderService,
    private readonly agentRunStopService: AgentRunStopService,
    private readonly threadRecordEventService: InboxThreadRecordEventService,
  ) {}

  async start(input: RunAgentJobData): Promise<void> {
    await this.messageQueueService.add<RunAgentJobData>(
      RUN_AGENT_JOB_NAME,
      { ...input, turnId: input.turnId ?? randomUUID() },
      await this.agentRunJobScopeService.resolve({
        workspaceId: input.workspaceId,
        spec: input.spec,
      }),
    );
  }

  // a run its caller follows carries the id its caller chose, so it is the one that can be stopped
  async runInRequest({
    streamChannelId,
    ...input
  }: InRequestAgentRunInput): Promise<InRequestAgentRun> {
    const { workspaceId, turnId } = input;

    if (!isDefined(streamChannelId) || !isDefined(turnId)) {
      return this.runUnclaimedTurn({ input });
    }

    // a concurrent call that passes this check still fails on the turn's primary key
    if (
      isDefined(
        await this.turnRecorderService.findTurn({ workspaceId, turnId }),
      )
    ) {
      throw buildRunAlreadyExistsException(turnId);
    }

    return this.agentRunStopService
      .runStoppable({
        workspaceId,
        streamChannelId,
        work: (abortSignal) =>
          this.runUnclaimedTurn({ input, streamChannelId, abortSignal }),
      })
      .catch((error: unknown) => {
        if (isUniqueViolationError(error)) {
          throw buildRunAlreadyExistsException(turnId);
        }

        throw error;
      });
  }

  // a failure after the turn is recorded comes back as the outcome, so the caller still gets the run id
  private async runUnclaimedTurn({
    input: { turnStarter, ...input },
    streamChannelId,
    abortSignal,
  }: {
    input: Omit<InRequestAgentRunInput, 'streamChannelId'>;
    streamChannelId?: string;
    abortSignal?: AbortSignal;
  }): Promise<InRequestAgentRun> {
    const persona = await this.agentRunPersonaService.resolveOrThrow({
      workspaceId: input.workspaceId,
      spec: input.spec,
    });
    const runInput: AgentRunnerRunInput = {
      ...input,
      conversation: null,
      caller: null,
      persona,
    };

    return workspaceAuthContextStorage.run(
      input.executionContext.authContext,
      async () => {
        const openedTurn = await this.openTurn({
          input: runInput,
          suspension: null,
        });
        const { turnId } = openedTurn;
        const outcome = await this.runTurn({
          input: runInput,
          suspension: null,
          stream: null,
          streamChannelId,
          abortSignal,
          turnStarter,
          openedTurn,
        }).then(
          (result): AgentRunnerOutcome => result.outcome,
          (error: unknown): AgentRunnerOutcome => {
            this.logger.error(
              `Agent run ${turnId} of workspace ${input.workspaceId} failed`,
              error instanceof Error ? error.stack : error,
            );

            return buildAgentRunFailedOutcome(error);
          },
        );

        return {
          runId: turnId,
          outcome,
          usage: await this.turnRecorderService.findUsageOrThrow({
            workspaceId: input.workspaceId,
            turnId,
          }),
        };
      },
    );
  }

  async runStarted(jobData: RunAgentJobData): Promise<void> {
    const { workspaceId, conversation, caller } = jobData;
    const threadId = conversation?.threadId ?? null;

    const handler = this.callerHandlerRegistry.getHandlerOrThrow(caller.type);

    // a caller that stopped waiting while the run was queued, such as a stopped workflow, must not have it act
    if ((await handler.getWaitingState({ workspaceId, caller })) === 'GONE') {
      await this.deliverFailure({
        workspaceId,
        caller,
        threadId,
        outcome: {
          status: 'FAILED',
          error: 'The caller stopped waiting before the run started',
        },
      });

      return;
    }

    const result = await this.runOrDeliverFailure({ jobData, handler });

    if (!isDefined(result)) {
      return;
    }

    if (
      result !== AGENT_RUN_CONVERSATION_BUSY &&
      result.outcome.status !== 'SUSPENDED'
    ) {
      await this.agentRunSuspensionService.deliverOutcome({
        workspaceId,
        caller,
        threadId,
        outcome: result.outcome,
        summary: result.summary,
      });

      return;
    }

    // only a run holding a conversation finds it busy or pauses in it
    if (!isDefined(threadId)) {
      return;
    }

    if (result === AGENT_RUN_CONVERSATION_BUSY) {
      await this.agentRunConversationService.waitForThread({
        workspaceId,
        threadId,
        jobName: RUN_AGENT_JOB_NAME,
        jobData,
        spec: jobData.spec,
      });

      return;
    }

    await this.agentRunSuspensionService.showSuspension({
      workspaceId,
      caller,
      threadId,
      summary: result.summary,
    });
  }

  // a run that fails before it settles is delivered as failed here, so null means nothing is left to do
  private async runOrDeliverFailure({
    jobData: { workspaceId, conversation, turnId, caller, spec, prompt },
    handler,
  }: {
    jobData: RunAgentJobData;
    handler: AgentRunCallerHandler;
  }): Promise<AgentRunnerResult | typeof AGENT_RUN_CONVERSATION_BUSY | null> {
    try {
      const [executionContext, persona] = await Promise.all([
        handler.buildExecutionContext({ workspaceId, caller }),
        this.agentRunPersonaService.resolveOrThrow({ workspaceId, spec }),
      ]);
      const run = async (
        stream: AgentRunStream | null,
      ): Promise<AgentRunnerResult | null> => {
        const retriedTurn = isDefined(turnId)
          ? await this.turnRecorderService.findTurn({ workspaceId, turnId })
          : null;

        // a stalled job's retry must not act twice; a waiting run goes on through its wake-up
        if (isDefined(retriedTurn)) {
          if (retriedTurn.status === AgentTurnStatus.RUNNING) {
            await this.turnRecorderService.finish({
              workspaceId,
              turnId: retriedTurn.id,
              status: AgentTurnStatus.FAILED,
              error: AGENT_TURN_INTERRUPTED_ERROR,
            });
          }

          if (retriedTurn.status !== AgentTurnStatus.WAITING_FOR_INPUT) {
            await this.deliverFailure({
              workspaceId,
              caller,
              threadId: conversation?.threadId ?? null,
              outcome: {
                status: 'FAILED',
                error: AGENT_TURN_INTERRUPTED_ERROR.message,
              },
            });
          }

          return null;
        }

        const input: AgentRunnerRunInput = {
          workspaceId,
          conversation,
          turnId,
          caller,
          spec,
          persona,
          prompt,
          executionContext,
        };

        return workspaceAuthContextStorage.run(
          executionContext.authContext,
          async () =>
            this.runTurn({
              input,
              suspension: null,
              stream,
              openedTurn: await this.openTurn({ input, suspension: null }),
            }),
        );
      };

      return isDefined(conversation)
        ? await this.agentRunConversationService.runClaimed({
            workspaceId,
            threadId: conversation.threadId,
            title: spec.title,
            work: run,
          })
        : await run(null);
    } catch (error) {
      this.logger.error(
        `Agent run in thread ${conversation?.threadId ?? 'none'} of workspace ${workspaceId} failed`,
        error instanceof Error ? error.stack : error,
      );

      await this.deliverFailure({
        workspaceId,
        caller,
        threadId: conversation?.threadId ?? null,
        outcome: buildAgentRunFailedOutcome(error),
      });

      return null;
    }
  }

  async runTurn({
    input,
    suspension,
    stream,
    streamChannelId,
    // a claimed run is stopped through its thread; an unclaimed one only by the signal its caller passes
    abortSignal = stream?.abortSignal,
    turnStarter,
    continuationWakeUpId,
    openedTurn: { turnId, priorMessages },
  }: {
    input: AgentRunnerRunInput;
    suspension: AgentRunSuspension | null;
    stream: AgentRunStream | null;
    streamChannelId?: string;
    abortSignal?: AbortSignal;
    turnStarter?: AgentRunTurnStarter;
    continuationWakeUpId?: string;
    openedTurn: OpenedAgentRunTurn;
  }): Promise<AgentRunnerResult> {
    const { workspaceId, spec, persona, prompt, executionContext } = input;
    const canPause = isDefined(stream);

    const isAssistant = persona.type === 'assistant';
    const startedAtMs = Date.now();
    const turnInput = {
      persona,
      turnId,
      streamId: stream?.claim.streamId,
      messages: prompt?.messages ?? [],
      priorMessages,
      // every run here goes on in the background, unlike a chat, so it can wait. The wait tools are
      // the engine's, so it explains them; the caller's own instructions come last
      baseSystemPrompt: [
        spec.baseSystemPrompt,
        ...(canPause ? [AGENT_WAIT_PROMPT] : []),
        ...(isNonEmptyString(spec.instructions) ? [spec.instructions] : []),
      ].join('\n\n'),
      pausingTools: canPause
        ? createAgentWaitTools({ delegation: await this.findDelegation(input) })
        : {},
      canAskHumans: canPause && spec.capabilities.canAskHumans,
      responseFormat:
        spec.responseFormat ?? persona.responseFormat ?? undefined,
      workspaceId,
      threadId: input.conversation?.threadId,
      executionContext,
      toolLoadingStrategy: spec.toolLoadingStrategy,
      abortSignal,
    };

    // the toolset and prompt come from the spec alone, so a continued run gets those it paused with
    const {
      streamed,
      completion: { execution, wait, isAborted, continuationCompletion },
      finish,
    } = await withDedicatedAiTrace(() =>
      this.turnStreamService.streamTurn({
        workspaceId,
        claim: stream?.claim ?? null,
        streamChannelId,
        turnId,
        agentId: persona.agentId,
        isBuiltInAssistant: isAssistant,
        abortSignal,
        startTurn: (writer) =>
          this.agentRunTurnService.startTurn(
            { ...turnInput, writer },
            turnStarter,
          ),
        completeTurn: async (streamed) => {
          if (isDefined(streamed.streamError)) {
            throw streamed.streamError;
          }

          const execution = await this.agentRunTurnService.completeTurn({
            ...turnInput,
            started: streamed.started,
          });
          const wait = execution.isPaused
            ? findAgentRunWait(
                execution.steps[execution.steps.length - 1]?.toolResults ?? [],
              )
            : undefined;
          // a stop can land after the stream ended; read once so the turn and its caller agree
          const isAborted = streamed.isAborted || abortSignal?.aborted === true;
          const continuationCompletion =
            await this.recordContinuationCompletion({
              workspaceId,
              wakeUpId: continuationWakeUpId,
              suspension,
              turnId,
              execution,
              startedAtMs,
              streamed,
              waitCondition: wait?.condition ?? null,
              isAborted,
            });

          return {
            execution,
            wait,
            isAborted,
            continuationCompletion,
            modelId: execution.modelId,
            stopReason: execution.stopReason,
            isWaiting: isDefined(wait),
            usage: execution.structuredOutputSteps.reduce(
              (usage, step) => ({
                ...usage,
                ...addStepToAgentTurnUsage(
                  streamed.started.source.modelConfig,
                  usage,
                  step,
                ),
              }),
              streamed.usage,
            ),
          };
        },
        // the assistant's reply in a conversation is the member's to read, where any other result goes to its caller
        isBackgroundRun: !isAssistant || !isDefined(stream),
      }),
    );

    await this.tryRecording(`finish turn ${turnId} for its builder`, async () =>
      streamed.started.onFinished?.({ streamed, finish }),
    );

    const threadBefore = finish?.threadBefore;

    if (
      finish?.isAwaitingAnswer === true &&
      !finish.isSuperseded &&
      isDefined(threadBefore)
    ) {
      await this.tryRecording(
        `emit the update of thread ${threadBefore.id}`,
        () =>
          this.threadRecordEventService.emitThreadUpdated({
            workspaceId,
            threadBefore,
          }),
      );
    }

    const summary =
      continuationCompletion?.summary ??
      sumAgentRunSummaries({
        previousSummary: suspension?.summary ?? null,
        nextSummary: buildAgentRunSummary({
          execution,
          durationMs: Date.now() - startedAtMs,
        }),
      });
    // a pause needs its conversation, which a turn that was taken over or lost its thread no longer has
    const hasLostConversation =
      execution.isPaused && finish?.isSuperseded === true;

    if (isAborted || hasLostConversation) {
      return {
        summary,
        outcome: { status: 'FAILED', error: AGENT_RUN_STOPPED_ERROR },
        continuationCompletion,
        turnOutcome: finish?.outcome,
      };
    }

    const outcome = await this.settleTurn({
      input,
      execution,
      wait,
      isAwaitingAnswer: finish?.isAwaitingAnswer ?? false,
      summary,
      suspension,
      stream,
    });

    return {
      summary,
      outcome,
      continuationCompletion,
      turnOutcome: finish?.outcome,
    };
  }

  private async findDelegation({
    workspaceId,
    conversation,
    caller,
    spec,
    persona,
    executionContext,
  }: Pick<
    AgentRunnerRunInput,
    | 'workspaceId'
    | 'conversation'
    | 'caller'
    | 'spec'
    | 'persona'
    | 'executionContext'
  >): Promise<AgentRunDelegation | undefined> {
    if (
      spec.capabilities.canDelegate !== true ||
      persona.type === 'assistant' ||
      !isDefined(conversation) ||
      !isDefined(caller)
    ) {
      return undefined;
    }

    return this.agentRunDelegationService.findDelegation({
      workspaceId,
      parent: {
        threadId: conversation.threadId,
        caller,
        persona,
        executionContext,
      },
      startRun: (run) => this.start(run),
    });
  }

  private async recordContinuationCompletion({
    workspaceId,
    wakeUpId,
    suspension,
    turnId,
    execution,
    startedAtMs,
    streamed,
    waitCondition,
    isAborted,
  }: {
    workspaceId: string;
    wakeUpId?: string;
    suspension: AgentRunSuspension | null;
    turnId: string;
    execution: AgentExecutionResult;
    startedAtMs: number;
    streamed: Pick<AgentTurnStreamResult, 'assistantMessageId' | 'replyParts'>;
    waitCondition: PendingWakeUpCondition | null;
    isAborted: boolean;
  }): Promise<AgentRunContinuationCompletion | undefined> {
    if (!isDefined(wakeUpId) || !isDefined(suspension)) {
      return undefined;
    }

    const awaitingParts = findAwaitingPausingToolParts(streamed.replyParts);
    const isAwaitingAnswer =
      isNonEmptyArray(awaitingParts) &&
      awaitingParts.every(({ isAnswerable }) => isAnswerable);
    const continuationCompletion: AgentRunContinuationCompletion = {
      turnId,
      execution: {
        result: execution.result,
        stopReason: execution.stopReason,
        isPaused: execution.isPaused,
      },
      summary: sumAgentRunSummaries({
        previousSummary: suspension.summary,
        nextSummary: buildAgentRunSummary({
          execution,
          durationMs: Date.now() - startedAtMs,
        }),
      }),
      waitCondition,
      isAborted,
      isAwaitingAnswer,
      questionMessageId: isAwaitingAnswer ? streamed.assistantMessageId : null,
    };

    await this.pendingWakeUpService.updatePayload({
      workspaceId,
      wakeUpId,
      payload: { ...suspension, continuationCompletion },
    });

    return continuationCompletion;
  }

  private async openTurn({
    input: {
      workspaceId,
      conversation,
      turnId,
      persona,
      prompt,
      executionContext,
    },
    suspension,
  }: {
    input: Pick<
      AgentRunnerRunInput,
      | 'workspaceId'
      | 'conversation'
      | 'turnId'
      | 'persona'
      | 'prompt'
      | 'executionContext'
    >;
    suspension: AgentRunSuspension | null;
  }): Promise<OpenedAgentRunTurn> {
    if (!isDefined(conversation)) {
      return {
        turnId: await this.conversationWriterService.insertTurn({
          workspaceId,
          id: turnId,
          threadId: null,
          agentId: persona.agentId,
          status: AgentTurnStatus.RUNNING,
          createdBy: executionContext.turnCreatedBy,
        }),
        priorMessages: [],
      };
    }

    const { threadId, isCreated } = conversation;

    if (!isCreated && !isDefined(suspension)) {
      await this.agentRunSuspensionService.assertConversationNotSuspended({
        workspaceId,
        threadId,
      });
    }

    const openedTurn = await this.agentRunConversationService.openTurn({
      workspaceId,
      threadId,
      agentId: persona.agentId,
      turnId,
      senderWorkspaceMemberId: prompt?.senderWorkspaceMemberId ?? null,
      senderApplicationId: prompt?.senderApplicationId ?? null,
      createdBy: executionContext.turnCreatedBy,
      messages: prompt?.messages ?? [],
    });

    assertIsDefinedOrThrow(openedTurn);

    const {
      turnId: openedTurnId,
      promptMessageIds,
      hasTakenQueuedMessages,
    } = openedTurn;

    if (hasTakenQueuedMessages) {
      await this.eventPublisherService.publish({
        workspaceId,
        threadId,
        event: { type: 'queue-updated' },
      });
    }

    // read once the turn is open, so it holds the messages the turn took, while its prompt goes to the model as is
    const conversationMessages =
      await this.conversationReaderService.loadMessages({
        workspaceId,
        threadId,
        viewer: executionContext.conversationViewer,
      });

    return {
      turnId: openedTurnId,
      priorMessages: conversationMessages.filter(
        ({ id }) => !promptMessageIds.includes(id),
      ),
    };
  }

  async settleTurn({
    input: { workspaceId, caller, spec },
    execution,
    wait,
    isAwaitingAnswer,
    summary,
    suspension,
    stream,
  }: {
    input: Pick<AgentRunnerRunInput, 'workspaceId' | 'caller' | 'spec'>;
    execution: Pick<AgentExecutionResult, 'result' | 'stopReason' | 'isPaused'>;
    wait:
      | Pick<NonNullable<ReturnType<typeof findAgentRunWait>>, 'condition'>
      | undefined;
    isAwaitingAnswer: boolean;
    // null for a turn that keeps no count of what it spent
    summary: AgentRunSummary | null;
    suspension: AgentRunSuspension | null;
    stream: AgentRunStream | null;
  }): Promise<AgentRunnerOutcome> {
    if (!isDefined(execution.stopReason) && !execution.isPaused) {
      return { status: 'COMPLETED', result: execution.result };
    }

    // offered no way to pause, a run without a conversation or a caller stops early only when out of credits
    if (!isDefined(stream) || !isDefined(caller)) {
      return { status: 'FAILED', error: AGENT_RUN_OUT_OF_CREDITS_ERROR };
    }

    const { threadId, streamId } = stream.claim;
    const continuationCount = isDefined(suspension)
      ? suspension.continuationCount + 1
      : 0;
    const hasPausedTooOften = continuationCount >= AGENT_RUN_MAX_CONTINUATIONS;
    // a run waits on the questions it asked rather than on a wait it called alongside them
    const condition: PendingWakeUpCondition | undefined = isAwaitingAnswer
      ? { type: 'ANSWER', threadId }
      : wait?.condition;

    // A failure to suspend only fails the run, like a pause that could not be recorded
    const isSuspended =
      !isDefined(execution.stopReason) &&
      !hasPausedTooOften &&
      isDefined(condition) &&
      (await this.tryRecording(
        `suspend the agent run in thread ${threadId}`,
        async () => {
          await this.agentRunSuspensionService.suspend({
            workspaceId,
            threadId,
            condition,
            suspension: { caller, runSpec: spec, summary, continuationCount },
          });

          // a caller that stopped waiting while a continued run went on found no wake-up to release,
          // and it stops waiting before it releases, so reading it after the pause is saved misses none.
          // A caller that cannot be read fails the run, rather than leave a pause no one may release
          const isCallerGone =
            isDefined(suspension) &&
            (await this.callerHandlerRegistry
              .getHandlerOrThrow(caller.type)
              .getWaitingState({ workspaceId, caller })
              .catch(() => 'GONE')) === 'GONE';

          if (isCallerGone) {
            await this.pendingWakeUpService.cancel({
              workspaceId,
              owner: { type: 'AGENT_RUN', id: threadId },
            });
          }

          return !isCallerGone;
        },
      )) === true;

    if (isSuspended) {
      return { status: 'SUSPENDED' };
    }

    // a pause the run could not keep leaves nothing to answer
    await this.agentRunSuspensionService.closeAwaitedCalls({
      workspaceId,
      threadId,
      isAwaitingAnswer,
      streamId,
    });

    if (isDefined(execution.stopReason)) {
      return {
        status: 'FAILED',
        error: AGENT_RUN_OUT_OF_CREDITS_ERROR,
      };
    }

    if (hasPausedTooOften) {
      return {
        status: 'FAILED',
        error: `Agent stopped: it paused more than ${AGENT_RUN_MAX_CONTINUATIONS} times in one run.`,
      };
    }

    return {
      status: 'FAILED',
      error: isDefined(wait)
        ? 'Agent paused to wait but its conversation could not be recorded.'
        : 'Agent asked a question that could not be recorded.',
    };
  }

  private async deliverFailure({
    workspaceId,
    caller,
    threadId,
    outcome,
  }: {
    workspaceId: string;
    caller: AgentRunCaller;
    threadId: string | null;
    outcome: AgentRunCallerOutcome;
  }): Promise<void> {
    await this.agentRunSuspensionService.deliverOutcome({
      workspaceId,
      caller,
      threadId,
      outcome,
      summary: null,
    });
  }

  // A record of the run, not its outcome, so a write failure must not fail the run
  private async tryRecording<TResult>(
    description: string,
    record: () => Promise<TResult>,
  ): Promise<TResult | null> {
    try {
      return await record();
    } catch (error) {
      this.logger.error(
        `Failed to ${description}`,
        error instanceof Error ? error.stack : error,
      );

      return null;
    }
  }
}
