import { buildAgentChatAssistantReplyProviderMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-assistant-reply-provider-metadata.util';
import { Injectable, Logger } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { generateId } from 'ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { ToolCallAnswerRecorderService } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/services/tool-call-answer-recorder.service';
import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import {
  withWorkspaceAuthContext,
  workspaceAuthContextStorage,
} from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { type PendingWakeUpEntity } from 'src/engine/core-modules/pending-wake-up/entities/pending-wake-up.entity';
import { PendingWakeUpOwnerHandlerRegistryService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up-owner-handler-registry.service';
import { PendingWakeUpResolverService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up-resolver.service';
import { PendingWakeUpService } from 'src/engine/core-modules/pending-wake-up/services/pending-wake-up.service';
import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { type PausingToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-call.type';
import { type PausingToolCompletion } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion.type';
import { type PausingToolCompletionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion-context.type';
import { isAwaitingPausingToolOutput } from 'src/engine/metadata-modules/ai/ai-history/utils/is-awaiting-pausing-tool-output.util';
import { parsePausingToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/parse-pausing-tool-call.util';
import { readProposedToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/read-proposed-tool-call-answer.util';
import { AgentActorContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { AgentChatActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-actor.service';
import { AgentChatEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-event-publisher.service';
import { AgentChatStreamHeartbeatService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-stream-heartbeat.service';
import { AgentChatStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-stream-recovery.service';
import { AgentChatStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-streaming.service';
import { AgentChatThreadLifecycleService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-lifecycle.service';
import { AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';
import { AgentChatTurnPreflightService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-turn-preflight.service';
import { AgentChatService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat.service';
import { formatErrorWithCause } from 'src/engine/metadata-modules/ai/ai-chat/utils/format-error-with-cause.util';
import { resolveMessageSenderApplicationId } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-message-sender-application-id.util';
import { mapErrorToStreamError } from 'src/engine/metadata-modules/ai/ai-history/utils/map-error-to-stream-error.util';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { AgentConversationReaderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-reader.service';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';
import { type AgentMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-message-part.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { type QueuedToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/types/queued-tool-call-answer.type';
import { buildToolCallNotPendingException } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/build-tool-call-not-pending-exception.util';
import { addDecidedByToToolResult } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/add-decided-by-to-tool-result.util';
import { readQueuedToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/read-queued-tool-call-answer.util';

type AnswerToolCallArgs = {
  threadId: string;
  toolCallId: string;
  response: Record<string, unknown>;
  modelId?: string;
  userWorkspaceId: string;
  workspaceMemberId: string;
  workspace: WorkspaceEntity;
};

type AnswerToolCallOutcome = {
  streamId: string | null;
  turnId: string;
};

// an answer takes the stream claim only while the conversation still waits, so each call is answered once
@Injectable()
export class ToolCallAnswerService {
  private readonly logger = new Logger(ToolCallAnswerService.name);

  constructor(
    @InjectAgentHistoryRepository('agentChatThread')
    private readonly threadRepository: AgentHistoryRepository<AgentChatThreadWorkspaceEntity>,
    private readonly agentChatService: AgentChatService,
    private readonly toolCallAnswerRecorderService: ToolCallAnswerRecorderService,
    private readonly agentChatStreamingService: AgentChatStreamingService,
    private readonly streamRecoveryService: AgentChatStreamRecoveryService,
    private readonly streamHeartbeatService: AgentChatStreamHeartbeatService,
    private readonly threadService: AgentChatThreadService,
    private readonly actorService: AgentChatActorService,
    private readonly eventPublisherService: AgentChatEventPublisherService,
    private readonly pendingWakeUpService: PendingWakeUpService,
    private readonly pendingWakeUpOwnerHandlerRegistry: PendingWakeUpOwnerHandlerRegistryService,
    private readonly pendingWakeUpResolverService: PendingWakeUpResolverService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly turnPreflightService: AgentChatTurnPreflightService,
    private readonly agentActorContextService: AgentActorContextService,
    private readonly toolRegistryService: ToolRegistryService,
    private readonly conversationReaderService: AgentConversationReaderService,
    private readonly threadLifecycleService: AgentChatThreadLifecycleService,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
  ) {}

  // a run holds its conversation's stream until it has suspended, so an answer that comes sooner is
  // turned away as busy rather than starting a chat turn
  async answer(args: AnswerToolCallArgs): Promise<AnswerToolCallOutcome> {
    const { threadId, toolCallId, userWorkspaceId, workspace } = args;
    const workspaceId = workspace.id;

    const [thread, toolPart] = await Promise.all([
      this.threadRepository.findOne(workspaceId, {
        where: { id: threadId },
        select: ['id', 'activeStreamId', 'pendingQuestionMessageId'],
      }),
      this.conversationReaderService.findToolPart({
        threadId,
        toolCallId,
        workspaceId,
      }),
    ]);
    const pausingToolCall = parsePausingToolCall(toolPart);

    if (
      !isDefined(thread) ||
      !isDefined(toolPart) ||
      !isDefined(pausingToolCall)
    ) {
      throw new AiException(
        'The tool call to answer could not be found',
        AiExceptionCode.TOOL_CALL_NOT_FOUND,
      );
    }

    // a suspended run, or a caller such as a workflow step, that waits on the call takes the answer
    // instead of a chat turn. A call no longer pending starts nothing and is refused below
    const wakeUp = await this.pendingWakeUpService.findAnswerWakeUp({
      workspaceId,
      threadId,
      toolCallId,
    });
    const isToolCallPending =
      thread.pendingQuestionMessageId === toolPart.messageId &&
      isAwaitingPausingToolOutput(toolPart.toolOutput);

    await this.assertCanAnswerInChat({
      ...args,
      messageId: toolPart.messageId,
      isStartingChatTurn: !isDefined(wakeUp) && isToolCallPending,
    });

    if (!isToolCallPending) {
      throw buildToolCallNotPendingException();
    }

    const validation = pausingToolCall.validate(args.response);

    if (!validation.isValid) {
      throw new AiException(
        validation.errorMessage,
        AiExceptionCode.INVALID_TOOL_CALL_OUTPUT,
      );
    }

    await this.streamRecoveryService.reapDeadStream({
      thread,
      workspaceId,
    });

    const streamId = generateId();

    const hasClaimedStream = await this.streamRecoveryService.tryClaimStream({
      threadId,
      workspaceId,
      streamId,
      where: { pendingQuestionMessageId: toolPart.messageId },
    });

    if (!hasClaimedStream) {
      throw new AiException(
        'The conversation is busy with another answer or response',
        AiExceptionCode.TOOL_CALL_NOT_PENDING,
        { userFriendlyMessage: msg`This conversation is busy. Try again.` },
      );
    }

    let isClaimedAsRunning = false;
    let isLastAnswer: boolean;
    let answerText: string;
    let toolResult: Record<string, unknown>;

    try {
      const awaitingToolParts =
        await this.toolCallAnswerRecorderService.findAwaitingToolParts({
          messageId: toolPart.messageId,
          workspaceId,
        });

      if (!awaitingToolParts.some((part) => part.id === toolPart.id)) {
        throw buildToolCallNotPendingException();
      }

      if (isDefined(wakeUp)) {
        const { status } = await this.pendingWakeUpOwnerHandlerRegistry
          .getHandlerOrThrow(wakeUp.ownerType)
          .getOwnerState(wakeUp);

        if (status === 'NOT_READY') {
          throw new AiException(
            'The run waiting on this call is not ready for an answer yet',
            AiExceptionCode.TOOL_CALL_NOT_PENDING,
            {
              userFriendlyMessage: msg`This request is still getting ready. Try again in a moment.`,
            },
          );
        }

        if (status === 'GONE') {
          // what waited on the call was dropped, such as a workflow run that ended
          await this.threadLifecycleService.closePendingQuestion({
            workspaceId,
            threadId,
            messageId: toolPart.messageId,
            activeStreamId: streamId,
            turnStatus: AgentTurnStatus.CANCELLED,
          });

          await this.pendingWakeUpResolverService.resolve({
            workspaceId,
            wakeUpId: wakeUp.id,
          });

          throw buildToolCallNotPendingException();
        }
      }

      isLastAnswer = awaitingToolParts.length === 1;

      const queuedCompletion = pausingToolCall.toQueuedCompletion?.({
        output: validation.output,
        workspaceMemberId: args.workspaceMemberId,
      });

      if (isDefined(queuedCompletion)) {
        await this.toolCallAnswerRecorderService.claimToolCallAnswerOrThrow({
          threadId,
          partId: toolPart.id,
          toolOutput: {
            ...queuedCompletion.toolResult,
            queuedAnswer: {
              output: validation.output,
              workspaceMemberId: args.workspaceMemberId,
              applicationId: resolveMessageSenderApplicationId({
                workspaceId,
                workspaceMemberId: args.workspaceMemberId,
              }),
            } satisfies QueuedToolCallAnswer,
          },
          workspaceId,
          workspaceMemberId: args.workspaceMemberId,
        });

        answerText = queuedCompletion.answerText;
        toolResult = queuedCompletion.toolResult;
      } else {
        const runningToolResult = pausingToolCall.toRunningToolResult?.(
          validation.output,
        );

        if (isDefined(runningToolResult)) {
          await this.toolCallAnswerRecorderService.claimToolCallAnswerOrThrow({
            threadId,
            partId: toolPart.id,
            toolOutput: runningToolResult,
            workspaceId,
            workspaceMemberId: args.workspaceMemberId,
          });

          isClaimedAsRunning = true;
        }

        const completion = await pausingToolCall.complete({
          output: validation.output,
          context: this.buildCompletionContext({
            workspaceId,
            userWorkspaceId,
            threadId,
          }),
        });
        const completedToolResult = addDecidedByToToolResult({
          toolResult: completion.toolResult,
          workspaceMemberId: args.workspaceMemberId,
        });

        const hasQueuedToolParts =
          isLastAnswer &&
          (
            await this.toolCallAnswerRecorderService.findQueuedToolParts({
              messageId: toolPart.messageId,
              workspaceId,
            })
          ).length > 0;

        await this.toolCallAnswerRecorderService.recordToolCallAnswer({
          threadId,
          messageId: toolPart.messageId,
          partId: toolPart.id,
          toolOutput: completedToolResult,
          isLastAnswer: isLastAnswer && !hasQueuedToolParts,
          workspaceId,
          resolveMentionForWorkspaceMemberId: isClaimedAsRunning
            ? null
            : args.workspaceMemberId,
        });

        answerText = completion.answerText;
        toolResult = completedToolResult;
      }

      if (isLastAnswer) {
        const queuedToolParts =
          await this.toolCallAnswerRecorderService.findQueuedToolParts({
            messageId: toolPart.messageId,
            workspaceId,
          });

        if (queuedToolParts.length > 0) {
          isClaimedAsRunning = true;

          const stopHeartbeat =
            this.streamHeartbeatService.startRunning(streamId);

          try {
            for (const queuedToolPart of queuedToolParts) {
              const queuedToolResult = await this.runQueuedToolCall({
                queuedToolPart,
                threadId,
                messageId: toolPart.messageId,
                workspaceId,
                answeringWorkspaceMemberId: args.workspaceMemberId,
                answeringUserWorkspaceId: userWorkspaceId,
              });

              if (
                queuedToolPart.id === toolPart.id &&
                isDefined(queuedToolResult)
              ) {
                toolResult = queuedToolResult;
              }
            }
          } finally {
            stopHeartbeat();
          }

          await this.streamHeartbeatService.markClaimed(streamId);

          await this.toolCallAnswerRecorderService.clearPendingQuestion({
            threadId,
            messageId: toolPart.messageId,
            workspaceId,
          });
        }
      }
    } catch (error) {
      // a call claimed as running cannot be answered again, so it closes as interrupted and the
      // run or turn fails, instead of leaving the call waiting on an outcome
      if (isClaimedAsRunning) {
        await this.threadLifecycleService
          .closePendingQuestion({
            workspaceId,
            threadId,
            messageId: toolPart.messageId,
            activeStreamId: streamId,
            turnStatus: AgentTurnStatus.COMPLETED,
          })
          .catch((closeError: unknown) =>
            this.logger.warn(
              `Could not close the interrupted call on thread ${threadId}: ${closeError instanceof Error ? closeError.message : String(closeError)}`,
            ),
          );

        await this.failAfterAnswer({
          threadId,
          workspaceId,
          streamId,
          wakeUp,
          error,
        });
      } else {
        await this.streamRecoveryService.release({
          threadId,
          workspaceId,
          streamId,
          shouldFlush: true,
        });
      }

      throw error;
    }

    // the answer is recorded and cannot be resubmitted, so failures fail the turn or run for retry
    try {
      const answerMessage = await this.agentChatService.addMessage({
        threadId,
        workspaceMemberId: args.workspaceMemberId,
        turnStatus:
          isDefined(wakeUp) || !isLastAnswer
            ? AgentTurnStatus.COMPLETED
            : AgentTurnStatus.RUNNING,
        uiMessage: {
          role: AgentMessageRole.USER,
          parts: [
            {
              type: 'text',
              text: answerText,
              providerMetadata: buildAgentChatAssistantReplyProviderMetadata({
                isAssistantMentioned: false,
                isDirectAssistantChat: false,
                isStructuredRequestContinuation: true,
              }),
            },
          ],
        },
        workspaceId,
      });

      await this.publishToolCallResolved({ threadId, toolCallId, workspaceId });

      // An answer is a message the member sent, so the chat moves up and
      // comes back to their inbox. The answer is already recorded and cannot
      // be given again, so a failure here must not fail the turn
      await this.threadService
        .notifyThreadActivityUpdated({
          threadId,
          workspaceMemberId: args.workspaceMemberId,
          workspaceId,
          text: answerText,
        })
        .catch((error: unknown) =>
          this.logger.warn(
            `Could not record answer activity on thread ${threadId}: ${formatErrorWithCause(error)}`,
          ),
        );

      // a suspended run continues in its own job and takes the queue itself; a chat waits for its last answer
      if (isDefined(wakeUp) || !isLastAnswer) {
        await this.streamRecoveryService.release({
          threadId,
          workspaceId,
          streamId,
          shouldFlush: false,
        });

        if (isLastAnswer && isDefined(wakeUp)) {
          const proposedAnswer = readProposedToolCallAnswer(toolResult);

          // a posted call is answered with the decision on what it proposed
          await this.pendingWakeUpResolverService.resolve({
            workspaceId,
            wakeUpId: wakeUp.id,
            answer: {
              result: isDefined(proposedAnswer)
                ? { threadId, ...proposedAnswer }
                : toolResult,
            },
          });
        }

        return { streamId: null, turnId: answerMessage.turnId };
      }

      await this.agentChatStreamingService.enqueueStreamJob({
        threadId,
        workspaceId,
        userWorkspaceId,
        workspaceMemberId: args.workspaceMemberId,
        turnId: answerMessage.turnId,
        streamId,
        modelId: args.modelId,
        messageId: answerMessage.id,
        // the answer resumes the turn rather than opens the thread, so it never titles it
        lastUserMessageText: '',
      });

      return { streamId, turnId: answerMessage.turnId };
    } catch (error) {
      await this.failAfterAnswer({
        threadId,
        workspaceId,
        streamId,
        wakeUp,
        error,
      });

      throw error;
    }
  }

  private async failAfterAnswer({
    threadId,
    workspaceId,
    streamId,
    wakeUp,
    error,
  }: {
    threadId: string;
    workspaceId: string;
    streamId: string;
    wakeUp: PendingWakeUpEntity | null;
    error: unknown;
  }): Promise<void> {
    if (!isDefined(wakeUp)) {
      await this.streamRecoveryService.release({
        threadId,
        workspaceId,
        streamId,
        turnError: mapErrorToStreamError(error),
        shouldFlush: true,
      });

      return;
    }

    await this.streamRecoveryService.release({
      threadId,
      workspaceId,
      streamId,
      shouldFlush: false,
    });
    await this.pendingWakeUpResolverService.resolve({
      workspaceId,
      wakeUpId: wakeUp.id,
      answer: {
        error: 'The run could not resume after its question was answered',
      },
    });
  }

  // an answer a caller such as a workflow step waits on starts no chat turn, so it skips the
  // model and billing checks but still needs a thread the member can write to
  private async assertCanAnswerInChat({
    threadId,
    messageId,
    modelId,
    userWorkspaceId,
    workspaceMemberId,
    workspace,
    isStartingChatTurn,
  }: AnswerToolCallArgs & {
    messageId: string;
    isStartingChatTurn: boolean;
  }): Promise<void> {
    await this.assertHasSettingPermission({
      setting: PermissionFlagType.AI,
      userWorkspaceId,
      workspaceId: workspace.id,
    });

    if (isStartingChatTurn) {
      await this.turnPreflightService.assertCanStartChatTurn({
        threadId,
        modelId,
        userWorkspaceId,
        workspaceMemberId,
        workspace,
      });
    } else {
      await this.threadService.getWritableThread({
        threadId,
        workspaceMemberId,
        workspaceId: workspace.id,
      });
    }

    await this.actorService.authorizeToolCallResolution({
      workspaceId: workspace.id,
      threadId,
      messageId,
    });
  }

  private async runQueuedToolCall({
    queuedToolPart,
    threadId,
    messageId,
    workspaceId,
    answeringWorkspaceMemberId,
    answeringUserWorkspaceId,
  }: {
    queuedToolPart: Pick<
      AgentMessagePartWorkspaceEntity,
      'id' | 'toolName' | 'toolInput' | 'toolOutput'
    >;
    threadId: string;
    messageId: string;
    workspaceId: string;
    answeringWorkspaceMemberId: string;
    answeringUserWorkspaceId: string;
  }): Promise<Record<string, unknown> | undefined> {
    const pausingToolCall = parsePausingToolCall(queuedToolPart);
    const queuedAnswer = readQueuedToolCallAnswer(queuedToolPart.toolOutput);
    const validation =
      isDefined(pausingToolCall) && isDefined(queuedAnswer)
        ? pausingToolCall.validate(queuedAnswer.output)
        : undefined;

    if (
      !isDefined(pausingToolCall) ||
      !isDefined(queuedAnswer) ||
      !validation?.isValid
    ) {
      this.logger.warn(
        `Could not read the queued answer of tool part ${queuedToolPart.id} on thread ${threadId}`,
      );

      const cancelledToolResult =
        pausingToolCall?.toCancelledQueuedToolResult?.();

      if (isDefined(cancelledToolResult)) {
        await this.toolCallAnswerRecorderService.recordToolCallAnswer({
          threadId,
          messageId,
          partId: queuedToolPart.id,
          toolOutput: cancelledToolResult,
          isLastAnswer: false,
          workspaceId,
          resolveMentionForWorkspaceMemberId: null,
        });
      }

      return cancelledToolResult;
    }

    const hasClaimedQueuedCall =
      await this.toolCallAnswerRecorderService.claimQueuedToolCall({
        partId: queuedToolPart.id,
        toolOutput: pausingToolCall.toRunningToolResult?.(
          validation.output,
        ) ?? {
          result: { status: 'running' },
        },
        workspaceId,
      });

    if (!hasClaimedQueuedCall) {
      return undefined;
    }

    const isApprovedWithCurrentAccess =
      queuedAnswer.workspaceMemberId === answeringWorkspaceMemberId &&
      queuedAnswer.applicationId ===
        resolveMessageSenderApplicationId({
          workspaceId,
          workspaceMemberId: answeringWorkspaceMemberId,
        });

    const completion = isApprovedWithCurrentAccess
      ? await pausingToolCall.complete({
          output: validation.output,
          context: this.buildCompletionContext({
            workspaceId,
            userWorkspaceId: answeringUserWorkspaceId,
            threadId,
          }),
        })
      : await this.completeAsApprover({
          pausingToolCall,
          output: validation.output,
          approverWorkspaceMemberId: queuedAnswer.workspaceMemberId,
          approverApplicationId: queuedAnswer.applicationId,
          threadId,
          workspaceId,
        });

    const completedToolResult = addDecidedByToToolResult({
      toolResult: completion.toolResult,
      workspaceMemberId: queuedAnswer.workspaceMemberId,
    });

    await this.toolCallAnswerRecorderService.recordToolCallAnswer({
      threadId,
      messageId,
      partId: queuedToolPart.id,
      toolOutput: completedToolResult,
      isLastAnswer: false,
      workspaceId,
      resolveMentionForWorkspaceMemberId: null,
    });

    return completedToolResult;
  }

  private async completeAsApprover({
    pausingToolCall,
    output,
    approverWorkspaceMemberId,
    approverApplicationId,
    threadId,
    workspaceId,
  }: {
    pausingToolCall: PausingToolCall;
    output: Record<string, unknown>;
    approverWorkspaceMemberId: string;
    approverApplicationId: string | null;
    threadId: string;
    workspaceId: string;
  }): Promise<PausingToolCompletion> {
    const approverAuthContext = await this.userWorkspaceAuthContextService
      .resolveWorkspaceMember({
        workspaceId,
        workspaceMemberId: approverWorkspaceMemberId,
        applicationId: approverApplicationId,
      })
      .catch((error: unknown) => {
        if (error instanceof AuthException) {
          return null;
        }

        throw error;
      });

    if (!isDefined(approverAuthContext)) {
      const error =
        'The member who approved this call, or the application they approved it from, no longer has access, so it was not run.';

      return pausingToolCall.complete({
        output,
        context: {
          executeTool: async () => ({ success: false, message: error, error }),
        },
      });
    }

    return withWorkspaceAuthContext(approverAuthContext, () =>
      pausingToolCall.complete({
        output,
        context: this.buildCompletionContext({
          workspaceId,
          userWorkspaceId: approverAuthContext.userWorkspaceId,
          threadId,
        }),
      }),
    );
  }

  private buildCompletionContext({
    workspaceId,
    userWorkspaceId,
    threadId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    threadId: string;
  }): PausingToolCompletionContext {
    let toolContext: Promise<ToolContext> | undefined;

    return {
      executeTool: async ({ toolName, args }) => {
        // an approved record call reads the record again before running, so both calls share one context
        toolContext ??= this.buildAnswerToolContext({
          workspaceId,
          userWorkspaceId,
          threadId,
        });

        return this.toolRegistryService.resolveAndExecute(
          toolName,
          args,
          {
            ...(await toolContext),
            approvedToolName: toolName,
          },
          { shouldAddChatReferences: true },
        );
      },
    };
  }

  private async buildAnswerToolContext({
    workspaceId,
    userWorkspaceId,
    threadId,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    threadId: string;
  }): Promise<ToolContext> {
    const authContext = workspaceAuthContextStorage.getStore();

    if (!isDefined(authContext) || !isUserAuthContext(authContext)) {
      throw new AiException(
        'Answering requires a signed-in person',
        AiExceptionCode.TOOL_CALL_RESOLUTION_FORBIDDEN,
      );
    }

    if (!(await this.actorService.hasRole(authContext))) {
      throw new AiException(
        'Answering requires a role in the workspace',
        AiExceptionCode.TOOL_CALL_RESOLUTION_FORBIDDEN,
      );
    }

    const { actorMetadata, userId, userContext } =
      await this.agentActorContextService.buildUserAndAgentActorContext(
        userWorkspaceId,
        workspaceId,
      );

    return {
      workspaceId,
      authContext,
      actorMetadata,
      userId,
      userWorkspaceId,
      threadId,
      locale: userContext.locale as ToolContext['locale'],
    };
  }

  private async assertHasSettingPermission({
    setting,
    userWorkspaceId,
    workspaceId,
  }: {
    setting: PermissionFlagType;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<void> {
    const hasPermission = await this.hasPermissionFlag({
      setting,
      userWorkspaceId,
      workspaceId,
    });

    if (!hasPermission) {
      throw new AiException(
        `Answering this request requires the ${setting} permission`,
        AiExceptionCode.TOOL_CALL_RESOLUTION_FORBIDDEN,
      );
    }
  }

  private async hasPermissionFlag({
    setting,
    userWorkspaceId,
    workspaceId,
  }: {
    setting: PermissionFlagType;
    userWorkspaceId: string;
    workspaceId: string;
  }): Promise<boolean> {
    const requestAuthContext = workspaceAuthContextStorage.getStore();

    if (
      isDefined(requestAuthContext) &&
      isUserAuthContext(requestAuthContext)
    ) {
      return this.settingPermissionsService.hasPermissionFlag({
        authContext: requestAuthContext,
        permissionFlag: setting,
      });
    }

    return this.settingPermissionsService.userWorkspaceHasPermissionFlag({
      workspaceId,
      userWorkspaceId,
      permissionFlag: setting,
    });
  }

  private async publishToolCallResolved({
    threadId,
    toolCallId,
    workspaceId,
  }: {
    threadId: string;
    toolCallId: string;
    workspaceId: string;
  }): Promise<void> {
    await this.eventPublisherService
      .publish({
        threadId,
        workspaceId,
        event: { type: 'tool-call-resolved', toolCallId },
      })
      .catch(() => {});
  }
}
