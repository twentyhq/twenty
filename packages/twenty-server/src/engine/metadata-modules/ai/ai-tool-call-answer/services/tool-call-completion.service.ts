import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type ActingWorkflow } from 'src/engine/core-modules/auth/types/acting-workflow.type';
import {
  withWorkspaceAuthContext,
  workspaceAuthContextStorage,
} from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { type PausingToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-call.type';
import { type PausingToolCompletionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion-context.type';
import { type PausingToolCompletion } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion.type';
import { parsePausingToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/parse-pausing-tool-call.util';
import { AgentActorContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxStreamHeartbeatService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-heartbeat.service';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';
import { type InboxMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-part.workspace-entity';
import { ToolCallAnswerRecorderService } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/services/tool-call-answer-recorder.service';
import { type ToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/types/tool-call-answer.type';
import { addDecidedByToToolResult } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/add-decided-by-to-tool-result.util';
import { readQueuedToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/read-queued-tool-call-answer.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

type QueuedToolPart = Pick<
  InboxMessagePartWorkspaceEntity,
  'id' | 'toolCallId' | 'toolName' | 'toolInput' | 'toolOutput'
>;

@Injectable()
export class ToolCallCompletionService {
  private readonly logger = new Logger(ToolCallCompletionService.name);

  constructor(
    private readonly toolCallAnswerRecorderService: ToolCallAnswerRecorderService,
    private readonly streamHeartbeatService: InboxStreamHeartbeatService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
    private readonly actorService: InboxActorService,
    private readonly sharingService: InboxSharingService,
    private readonly agentActorContextService: AgentActorContextService,
    private readonly toolRegistryService: ToolRegistryService,
  ) {}

  async completeAsMember({
    pausingToolCall,
    answer,
    threadId,
    workspaceId,
    actingWorkflow,
  }: {
    pausingToolCall: PausingToolCall;
    answer: ToolCallAnswer;
    threadId: string;
    workspaceId: string;
    actingWorkflow?: ActingWorkflow;
  }): Promise<PausingToolCompletion> {
    const memberAuthContext = await this.findMemberAuthContext({
      workspaceId,
      answer,
      threadId,
    });

    if (!isDefined(memberAuthContext)) {
      const error =
        'The member who approved this call, or the application they approved it from, no longer has access, so it was not run.';

      return pausingToolCall.complete({
        output: answer.output,
        context: {
          executeTool: async () => ({ success: false, message: error, error }),
        },
      });
    }

    return withWorkspaceAuthContext(memberAuthContext, () =>
      pausingToolCall.complete({
        output: answer.output,
        context: this.buildCompletionContext({
          workspaceId,
          userWorkspaceId: memberAuthContext.userWorkspaceId,
          threadId,
          actingWorkflow,
        }),
      }),
    );
  }

  async runQueuedToolCalls({
    queuedToolParts,
    threadId,
    messageId,
    workspaceId,
    streamId,
    actingWorkflow,
  }: {
    queuedToolParts: QueuedToolPart[];
    threadId: string;
    messageId: string;
    workspaceId: string;
    streamId: string;
    actingWorkflow?: ActingWorkflow;
  }): Promise<Map<string, Record<string, unknown>>> {
    const toolResultsByPartId = new Map<string, Record<string, unknown>>();
    const stopHeartbeat = this.streamHeartbeatService.startRunning(streamId);

    try {
      for (const queuedToolPart of queuedToolParts) {
        const toolResult = await this.runQueuedToolCall({
          queuedToolPart,
          threadId,
          messageId,
          workspaceId,
          actingWorkflow,
        });

        if (isDefined(toolResult)) {
          toolResultsByPartId.set(queuedToolPart.id, toolResult);
        }
      }
    } finally {
      stopHeartbeat();
    }

    await this.streamHeartbeatService
      .markClaimed(streamId)
      .catch((error: unknown) =>
        this.logger.warn(
          `Could not refresh the claim of stream ${streamId} after its queued calls ran: ${formatErrorWithCause(error)}`,
        ),
      );

    return toolResultsByPartId;
  }

  private async runQueuedToolCall({
    queuedToolPart,
    threadId,
    messageId,
    workspaceId,
    actingWorkflow,
  }: {
    queuedToolPart: QueuedToolPart;
    threadId: string;
    messageId: string;
    workspaceId: string;
    actingWorkflow?: ActingWorkflow;
  }): Promise<Record<string, unknown> | undefined> {
    const pausingToolCall = parsePausingToolCall(queuedToolPart);
    const queuedAnswer = readQueuedToolCallAnswer(queuedToolPart.toolOutput);
    const runningToolResult = isDefined(queuedAnswer)
      ? pausingToolCall?.toRunningToolResult?.(queuedAnswer.output)
      : undefined;

    if (
      !isDefined(pausingToolCall) ||
      !isDefined(queuedAnswer) ||
      !isDefined(runningToolResult)
    ) {
      throw new AiException(
        `The queued answer of tool part ${queuedToolPart.id} could not be read`,
        AiExceptionCode.INVALID_TOOL_CALL_OUTPUT,
      );
    }

    const isClaimed =
      await this.toolCallAnswerRecorderService.claimQueuedToolCall({
        partId: queuedToolPart.id,
        toolOutput: runningToolResult,
        workspaceId,
      });

    if (!isClaimed) {
      return undefined;
    }

    const completion = await this.completeAsMember({
      pausingToolCall,
      answer: queuedAnswer,
      threadId,
      workspaceId,
      actingWorkflow,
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

    if (isDefined(queuedToolPart.toolCallId)) {
      await this.eventPublisherService
        .publish({
          threadId,
          workspaceId,
          event: {
            type: 'tool-call-resolved',
            toolCallId: queuedToolPart.toolCallId,
          },
        })
        .catch((error: unknown) =>
          this.logger.warn(
            `Could not announce the queued call ${queuedToolPart.toolCallId} on thread ${threadId}: ${formatErrorWithCause(error)}`,
          ),
        );
    }

    return completedToolResult;
  }

  private async findMemberAuthContext({
    workspaceId,
    answer: { workspaceMemberId, applicationId, userSessionVariant },
    threadId,
  }: {
    workspaceId: string;
    answer: ToolCallAnswer;
    threadId: string;
  }): Promise<UserWorkspaceAuthContext | null> {
    const requestAuthContext = workspaceAuthContextStorage.getStore();

    if (
      isDefined(requestAuthContext) &&
      isUserAuthContext(requestAuthContext) &&
      requestAuthContext.workspace.id === workspaceId &&
      requestAuthContext.workspaceMemberId === workspaceMemberId &&
      (requestAuthContext.application?.id ?? null) === applicationId &&
      requestAuthContext.userSessionVariant === userSessionVariant
    ) {
      return requestAuthContext;
    }

    const resolveMemberAuthContext = async (
      contextApplicationId: string | null,
    ) => ({
      ...(await this.userWorkspaceAuthContextService.resolveWorkspaceMember({
        workspaceId,
        workspaceMemberId,
        applicationId: contextApplicationId,
      })),
      userSessionVariant,
    });

    try {
      const memberAuthContext = await resolveMemberAuthContext(null);

      await this.sharingService.getCallerWritableThreadOrThrow({
        authContext: memberAuthContext,
        threadId,
      });

      return isDefined(applicationId)
        ? await resolveMemberAuthContext(applicationId)
        : memberAuthContext;
    } catch (error) {
      if (
        error instanceof AuthException ||
        (error instanceof AiException &&
          error.code === AiExceptionCode.THREAD_NOT_FOUND)
      ) {
        return null;
      }

      throw error;
    }
  }

  private buildCompletionContext({
    workspaceId,
    userWorkspaceId,
    threadId,
    actingWorkflow,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    threadId: string;
    actingWorkflow?: ActingWorkflow;
  }): PausingToolCompletionContext {
    let toolContext: Promise<ToolContext> | undefined;

    return {
      executeTool: async ({ toolName, args }) => {
        // an approved record call reads the record again before running, so both calls share one context
        toolContext ??= this.buildAnswerToolContext({
          workspaceId,
          userWorkspaceId,
          threadId,
          actingWorkflow,
        });

        return this.toolRegistryService.resolveAndExecute(toolName, args, {
          ...(await toolContext),
          approvedToolName: toolName,
        });
      },
    };
  }

  private async buildAnswerToolContext({
    workspaceId,
    userWorkspaceId,
    threadId,
    actingWorkflow,
  }: {
    workspaceId: string;
    userWorkspaceId: string;
    threadId: string;
    actingWorkflow?: ActingWorkflow;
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
      authContext: isDefined(actingWorkflow)
        ? { ...authContext, actingWorkflow }
        : authContext,
      actorMetadata,
      userId,
      userWorkspaceId,
      threadId,
      locale: userContext.locale as ToolContext['locale'],
    };
  }
}
