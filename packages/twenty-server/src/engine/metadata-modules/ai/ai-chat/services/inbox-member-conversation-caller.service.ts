import { Injectable, type OnModuleInit } from '@nestjs/common';

import { z } from 'zod';

import { buildActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/build-actor-metadata-from-auth-context.util';
import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { type OwnerWaitingState } from 'src/engine/core-modules/pending-wake-up/types/owner-waiting-state.type';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { AgentRunCallerHandlerRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-handler-registry.service';
import { type AgentRunCallerHandler } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-handler.type';
import { type AgentRunCallerInput } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller-input.type';
import { type AgentRunWaker } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-waker.type';
import { type AgentRunCaller } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller.type';
import { type AgentRunExecutionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-execution-context.type';
import { type InboxAuthorizedConversation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-authorized-conversation.type';
import { buildAssistantRunSpec } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-assistant-run-spec.util';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { AiException } from 'src/engine/metadata-modules/ai/ai.exception';

const INBOX_MEMBER_CONVERSATION_CALLER_TYPE = 'INBOX_MEMBER_CONVERSATION';

const inboxMemberConversationCallerRefSchema = z.object({
  threadId: z.string(),
  sender: z.object({
    userWorkspaceId: z.string(),
    applicationId: z.string().nullable(),
  }),
});

type InboxMemberConversation = z.infer<
  typeof inboxMemberConversationCallerRefSchema
>;

// A paused turn goes on with the rights its member holds by then; its reply is its outcome
@Injectable()
export class InboxMemberConversationCallerService
  implements AgentRunCallerHandler, OnModuleInit
{
  constructor(
    private readonly callerHandlerRegistry: AgentRunCallerHandlerRegistryService,
    private readonly actorService: InboxActorService,
    private readonly agentRunSuspensionService: AgentRunSuspensionService,
  ) {}

  onModuleInit(): void {
    this.callerHandlerRegistry.register(
      INBOX_MEMBER_CONVERSATION_CALLER_TYPE,
      this,
    );
  }

  buildCaller(conversation: InboxMemberConversation): AgentRunCaller {
    return { type: INBOX_MEMBER_CONVERSATION_CALLER_TYPE, ref: conversation };
  }

  // a question no run waits on is held once answered, so every answer goes on through a paused turn
  async holdAnsweredQuestion({
    workspaceId,
    thread,
    sender,
  }: {
    workspaceId: string;
    thread: Pick<InboxThreadWorkspaceEntity, 'id' | 'title'>;
    sender: InboxMemberConversation['sender'];
  }): Promise<void> {
    await this.agentRunSuspensionService.suspend({
      workspaceId,
      threadId: thread.id,
      condition: { type: 'ANSWER', threadId: thread.id },
      suspension: {
        caller: this.buildCaller({ threadId: thread.id, sender }),
        runSpec: buildAssistantRunSpec({
          title: thread.title ?? '',
          modelId: null,
        }),
        summary: null,
        continuationCount: 0,
      },
    });
  }

  async onWokenByMember({
    workspaceId,
    threadId,
    waker,
  }: AgentRunCallerInput & {
    threadId: string;
    waker: AgentRunWaker;
  }): Promise<AgentRunCaller> {
    if (!('messageId' in waker)) {
      return this.buildCaller({ threadId, sender: waker });
    }

    const { sender } = await this.actorService.resolveMessage({
      workspaceId,
      threadId,
      messageId: waker.messageId,
    });

    return this.buildCaller({ threadId, sender });
  }

  async buildExecutionContext({
    workspaceId,
    caller,
  }: AgentRunCallerInput): Promise<AgentRunExecutionContext> {
    const { threadId, sender } = inboxMemberConversationCallerRefSchema.parse(
      caller.ref,
    );
    const { authContext } =
      await this.actorService.resolveAuthorizedConversation({
        workspaceId,
        threadId,
        sender,
      });

    return this.buildMemberExecutionContext({ authContext, sender });
  }

  buildMemberExecutionContext({
    authContext,
    sender,
  }: {
    authContext: InboxAuthorizedConversation['authContext'];
    sender: InboxMemberConversation['sender'];
  }): AgentRunExecutionContext {
    return {
      authContext,
      turnCreatedBy: buildActorMetadataFromAuthContext(authContext),
      userWorkspaceId: sender.userWorkspaceId,
      conversationViewer: {
        workspaceMemberId: authContext.workspaceMemberId,
        applicationId: sender.applicationId ?? undefined,
      },
    };
  }

  async getWaitingState(
    input: AgentRunCallerInput,
  ): Promise<OwnerWaitingState> {
    try {
      await this.buildExecutionContext(input);

      return 'WAITING';
    } catch (error) {
      // a member who left, lost the conversation or may no longer chat; anything else is worth another try
      if (error instanceof AuthException || error instanceof AiException) {
        return 'GONE';
      }

      throw error;
    }
  }
}
