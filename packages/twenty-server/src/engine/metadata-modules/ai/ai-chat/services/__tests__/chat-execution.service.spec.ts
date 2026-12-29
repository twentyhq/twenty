import { Test } from '@nestjs/testing';

import {
  InboxThreadConversationType,
  ASK_QUESTION_TOOL_NAME,
  COMPLETE_WORKSPACE_SETUP_TOOL_NAME,
  type ExtendedUIMessage,
} from 'twenty-shared/ai';

import { CodeInterpreterService } from 'src/engine/core-modules/code-interpreter/code-interpreter.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WorkspaceSchemaCardService } from 'src/engine/core-modules/tool-provider/services/workspace-schema-card.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AgentActorContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { AgentTurnService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-turn.service';
import { AI_CHAT_STREAM_FUNCTION_ID } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-stream-function-id.constant';
import { AI_CHAT_WORKSPACE_SETUP_STREAM_FUNCTION_ID } from 'src/engine/metadata-modules/ai/ai-chat/constants/ai-chat-workspace-setup-stream-function-id.constant';
import { CHAT_SYSTEM_PROMPTS } from 'src/engine/metadata-modules/ai/ai-chat/constants/chat-system-prompts.constant';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { InboxMessageReactionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-message-reaction.service';
import { RUN_AGENT_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/run-agent-tool-name.constant';
import { CONVERSATION_SUBSCRIPTION_PROMPT } from 'src/engine/metadata-modules/ai/ai-chat/constants/conversation-subscription-prompt.constant';
import {
  LIST_SUBSCRIPTIONS_TOOL_NAME,
  SUBSCRIBE_TOOL_NAME,
  UNSUBSCRIBE_TOOL_NAME,
} from 'src/engine/metadata-modules/ai/ai-chat/constants/conversation-subscription-tool-names.constant';
import { ConversationSubscriptionToolService } from 'src/engine/metadata-modules/ai/ai-chat/services/conversation-subscription-tool.service';
import { ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { FollowableAppEventService } from 'src/engine/metadata-modules/trigger/services/followable-app-event.service';
import { WAIT_FOR_DURATION_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/wait-for-duration-tool-name.constant';
import { WAIT_FOR_EVENT_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/wait-for-event-tool-name.constant';
import { createAgentWaitTools } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/create-agent-wait-tools.util';
import { ChatExecutionService } from 'src/engine/metadata-modules/ai/ai-chat/services/chat-execution.service';
import { MessagePruningService } from 'src/engine/metadata-modules/ai/ai-chat/services/message-pruning.service';
import {
  createAskQuestionTool,
  createWorkspaceSetupAskQuestionTool,
} from 'src/engine/metadata-modules/ai/ai-chat/tools/ask-question.tool';
import { buildWorkspaceSetupChatThreadId } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-workspace-setup-chat-thread-id.util';
import { getWorkspaceSetupSystemPrompt } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-workspace-setup-system-prompt.util';
import { SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const USER_WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea411';
const SETUP_THREAD_ID = buildWorkspaceSetupChatThreadId({
  workspaceId: WORKSPACE_ID,
  userWorkspaceId: USER_WORKSPACE_ID,
});
const WORKSPACE_INSTRUCTIONS_TEXT = 'Always answer in bullet points.';

const USER_MESSAGE: ExtendedUIMessage = {
  id: 'user-message',
  role: 'user',
  parts: [{ type: 'text', text: 'Hello' }],
};
const ASSISTANT_MESSAGE: ExtendedUIMessage = {
  id: 'assistant-message',
  role: 'assistant',
  parts: [{ type: 'text', text: 'Hi' }],
};
const SETUP_COMPLETION_MESSAGE: ExtendedUIMessage = {
  id: 'setup-completion-message',
  role: 'assistant',
  parts: [
    {
      type: `tool-${COMPLETE_WORKSPACE_SETUP_TOOL_NAME}`,
      toolCallId: 'complete-call',
      state: 'output-available',
      input: {},
      output: { success: true, message: 'Setup marked as finished.' },
    },
  ],
};

const WORKSPACE = {
  id: WORKSPACE_ID,
  aiChatModelTier: 'SMART',
  aiChatAssistantProfile: { displayName: 'Scout' },
  aiAdditionalInstructions: JSON.stringify({
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: WORKSPACE_INSTRUCTIONS_TEXT }],
      },
    ],
  }),
} as unknown as WorkspaceEntity;

type StartInput = Parameters<AgentTurnService['start']>[0];

const streamChatAndCaptureTurn = async ({
  threadId,
  conversationType = InboxThreadConversationType.STANDARD,
  messages,
  isAiChatInboxEnabled = false,
}: {
  threadId: string;
  conversationType?: InboxThreadConversationType;
  messages: ExtendedUIMessage[];
  isAiChatInboxEnabled?: boolean;
}) => {
  const start = jest.fn().mockResolvedValue({});
  const module = await Test.createTestingModule({
    providers: [
      ChatExecutionService,
      ConversationSubscriptionToolService,
      { provide: ConversationTriggerService, useValue: {} },
      { provide: FollowableAppEventService, useValue: {} },
      {
        provide: SkillService,
        useValue: {
          findAllFlatSkills: jest.fn().mockResolvedValue([]),
          findFlatSkillsByIds: jest.fn().mockResolvedValue([]),
        },
      },
      {
        provide: AgentActorContextService,
        useValue: {
          buildUserAndAgentActorContext: jest.fn().mockResolvedValue({
            actorMetadata: {},
            userId: 'user-id',
            userContext: {
              firstName: 'Ada',
              lastName: 'Lovelace',
              jobTitle: null,
              locale: 'en',
              timezone: 'UTC',
            },
          }),
        },
      },
      { provide: WorkspaceDomainsService, useValue: {} },
      {
        provide: CodeInterpreterService,
        useValue: { isEnabled: () => false },
      },
      {
        provide: MessagePruningService,
        useValue: {
          pruneIfOverContextWindowLimit: (prunedMessages: unknown[]) => ({
            messages: prunedMessages,
            wasPruned: false,
            isStillOverLimit: false,
          }),
        },
      },
      { provide: InboxActorService, useValue: {} },
      { provide: InboxMessageReactionService, useValue: {} },
      {
        provide: FeatureFlagService,
        useValue: {
          isFeatureEnabled: jest.fn().mockResolvedValue(isAiChatInboxEnabled),
        },
      },
      { provide: AgentTurnService, useValue: { start } },
      {
        provide: WorkspaceSchemaCardService,
        useValue: { findQueryableObjects: jest.fn().mockResolvedValue([]) },
      },
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: jest
            .fn()
            .mockResolvedValue({ flatWorkspaceMemberMaps: { byId: {} } }),
        },
      },
    ],
  }).compile();

  await module.get(ChatExecutionService).streamChat({
    workspace: WORKSPACE,
    userWorkspaceId: USER_WORKSPACE_ID,
    sender: {} as never,
    authorizedConversation: {
      authContext: { workspaceMemberId: 'workspace-member-id' },
      thread: { id: threadId, conversationType },
    } as never,
    streamId: 'stream-id',
    turnId: 'turn-id',
    messages,
    browsingContext: null,
    waitTools: createAgentWaitTools({
      delegation: {
        agents: [{ id: 'agent-id', label: 'Researcher', description: null }],
        startRun: jest.fn(),
      },
    }),
    onCodeExecutionUpdate: jest.fn(),
    onCompaction: jest.fn(),
    abortSignal: new AbortController().signal,
    conversationSizeTokens: 0,
    onUserCreditsExhausted: jest.fn(),
  });

  const input: StartInput = start.mock.calls[0][0];
  const { systemPrompt } = await input.buildContext({
    registeredModel: { modelId: 'model-id' },
    modelConfig: { contextWindowTokens: 100_000, modalities: ['text'] },
    toolset: {
      tools: {},
      toolCatalog: [],
      directToolNames: [],
      offeredPausingToolNames: [],
      replacedRecordToolNames: new Set(),
    },
  } as never);

  return {
    input,
    systemPrompt,
    stopsAfter: async (toolName: string) =>
      (await input.shouldStopAfterStep?.({
        steps: [{ toolCalls: [{ toolName }] }],
      } as never)) ?? false,
  };
};

describe('ChatExecutionService execution profile', () => {
  it('should have the assistant subscribe in the inbox rather than wait', async () => {
    const { input, systemPrompt } = await streamChatAndCaptureTurn({
      threadId: 'regular-thread',
      messages: [USER_MESSAGE],
      isAiChatInboxEnabled: true,
    });

    expect(input.toolset.pausingTools).toHaveProperty(ASK_QUESTION_TOOL_NAME);
    expect(input.toolset.pausingTools).toHaveProperty(RUN_AGENT_TOOL_NAME);
    expect(input.toolset.pausingTools).not.toHaveProperty(
      WAIT_FOR_DURATION_TOOL_NAME,
    );
    expect(input.toolset.pausingTools).not.toHaveProperty(
      WAIT_FOR_EVENT_TOOL_NAME,
    );
    expect(Object.keys(input.toolset.extraTools ?? {})).toEqual(
      expect.arrayContaining([
        SUBSCRIBE_TOOL_NAME,
        LIST_SUBSCRIPTIONS_TOOL_NAME,
        UNSUBSCRIBE_TOOL_NAME,
      ]),
    );
    expect(systemPrompt).toContain(CONVERSATION_SUBSCRIPTION_PROMPT);
  });

  it('should offer neither delegation nor subscriptions outside the inbox', async () => {
    const { input, systemPrompt } = await streamChatAndCaptureTurn({
      threadId: 'regular-thread',
      messages: [USER_MESSAGE],
    });

    expect(input.toolset.pausingTools).not.toHaveProperty(RUN_AGENT_TOOL_NAME);
    expect(input.toolset.extraTools).not.toHaveProperty(SUBSCRIBE_TOOL_NAME);
    expect(systemPrompt).not.toContain(CONVERSATION_SUBSCRIPTION_PROMPT);
  });

  it('should give a direct message the standard prompt and no tools', async () => {
    const { input, systemPrompt, stopsAfter } = await streamChatAndCaptureTurn({
      threadId: 'direct-message-thread',
      conversationType: InboxThreadConversationType.DIRECT_MESSAGE,
      messages: [USER_MESSAGE],
    });

    expect(input.toolset.registryAccess).toEqual({ type: 'none' });
    expect(input.toolset.pausingTools).toBeUndefined();
    expect(input.toolset.extraTools).toBeUndefined();
    expect(input.toolChoice).toBe('auto');
    expect(await stopsAfter(COMPLETE_WORKSPACE_SETUP_TOOL_NAME)).toBe(false);
    expect(input.telemetry.functionId).toBe(AI_CHAT_STREAM_FUNCTION_ID);
    expect(systemPrompt).toContain(CHAT_SYSTEM_PROMPTS.BASE);
    expect(systemPrompt).toContain(WORKSPACE_INSTRUCTIONS_TEXT);
  });

  it('should give a regular thread the standard prompt and assistant tools', async () => {
    const { input, systemPrompt, stopsAfter } = await streamChatAndCaptureTurn({
      threadId: 'regular-thread',
      messages: [USER_MESSAGE, ASSISTANT_MESSAGE, USER_MESSAGE],
    });

    expect(input.toolset.registryAccess).toMatchObject({ type: 'assistant' });
    expect(input.toolset.pausingTools?.[ASK_QUESTION_TOOL_NAME]).toEqual(
      expect.objectContaining({
        description: createAskQuestionTool().description,
      }),
    );
    expect(input.toolset.extraTools).not.toHaveProperty(
      COMPLETE_WORKSPACE_SETUP_TOOL_NAME,
    );
    expect(input.toolChoice).toBe('auto');
    expect(await stopsAfter(COMPLETE_WORKSPACE_SETUP_TOOL_NAME)).toBe(false);
    expect(input.telemetry.functionId).toBe(AI_CHAT_STREAM_FUNCTION_ID);
    expect(systemPrompt).toContain(CHAT_SYSTEM_PROMPTS.BASE);
    expect(systemPrompt).toContain(WORKSPACE_INSTRUCTIONS_TEXT);
  });

  it.each([
    ['kickoff', [USER_MESSAGE], 'required'],
    ['later', [USER_MESSAGE, ASSISTANT_MESSAGE, USER_MESSAGE], 'auto'],
  ])(
    'should run the %s workspace setup turn on the setup profile',
    async (_turn, messages, expectedToolChoice) => {
      const { input, systemPrompt, stopsAfter } =
        await streamChatAndCaptureTurn({ threadId: SETUP_THREAD_ID, messages });

      expect(input.toolset.pausingTools?.[ASK_QUESTION_TOOL_NAME]).toEqual(
        expect.objectContaining({
          description: createWorkspaceSetupAskQuestionTool().description,
        }),
      );
      expect(input.toolset.extraTools).toHaveProperty(
        COMPLETE_WORKSPACE_SETUP_TOOL_NAME,
      );
      expect(input.toolChoice).toBe(expectedToolChoice);
      expect(await stopsAfter(COMPLETE_WORKSPACE_SETUP_TOOL_NAME)).toBe(true);
      expect(await stopsAfter(ASK_QUESTION_TOOL_NAME)).toBe(false);
      expect(input.telemetry.functionId).toBe(
        AI_CHAT_WORKSPACE_SETUP_STREAM_FUNCTION_ID,
      );
      expect(systemPrompt).toContain(
        getWorkspaceSetupSystemPrompt(WORKSPACE_ID),
      );
      expect(systemPrompt).not.toContain(CHAT_SYSTEM_PROMPTS.BASE);
      expect(systemPrompt).not.toContain(WORKSPACE_INSTRUCTIONS_TEXT);
    },
  );

  it('should go back to the assistant profile once the setup is completed', async () => {
    const { input, systemPrompt, stopsAfter } = await streamChatAndCaptureTurn({
      threadId: SETUP_THREAD_ID,
      messages: [USER_MESSAGE, SETUP_COMPLETION_MESSAGE, USER_MESSAGE],
    });

    expect(input.toolset.pausingTools?.[ASK_QUESTION_TOOL_NAME]).toEqual(
      expect.objectContaining({
        description: createAskQuestionTool().description,
      }),
    );
    expect(input.toolset.extraTools).not.toHaveProperty(
      COMPLETE_WORKSPACE_SETUP_TOOL_NAME,
    );
    expect(input.toolChoice).toBe('auto');
    expect(await stopsAfter(COMPLETE_WORKSPACE_SETUP_TOOL_NAME)).toBe(false);
    expect(input.telemetry.functionId).toBe(AI_CHAT_STREAM_FUNCTION_ID);
    expect(systemPrompt).toContain(CHAT_SYSTEM_PROMPTS.BASE);
    expect(systemPrompt).toContain(WORKSPACE_INSTRUCTIONS_TEXT);
  });
});
