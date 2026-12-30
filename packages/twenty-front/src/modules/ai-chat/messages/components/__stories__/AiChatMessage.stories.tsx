import { AiChatInstanceDecorator } from '~/testing/decorators/AiChatInstanceDecorator';
import { getMockedDateWithOffset } from '~/testing/utils/getMockedDateWithOffset';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';
import {
  type Decorator,
  type Meta,
  type StoryObj,
} from '@storybook/react-vite';
import { Suspense, useEffect } from 'react';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import {
  DEFAULT_AI_CHAT_ASSISTANT_PROFILE,
  type AiChatAssistantProfile,
  type ExtendedUIMessage,
} from 'twenty-shared/ai';
import { ComponentDecorator } from 'twenty-ui/testing';
import { isDefined } from 'twenty-shared/utils';

import { AiChatMessage } from '@/ai-chat/messages/components/AiChatMessage';
import { CHAT_MESSAGE_LIST_GAP } from '@/chat/constants/ChatMessageListGap';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { aiChatThreadReplyIsSendingFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyIsSendingFamilyState';
import { aiChatThreadViewVisitFamilyState } from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { aiChatMessageReactionsFamilyState } from '@/ai-chat/states/server/aiChatMessageReactionsFamilyState';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import {
  mockCurrentWorkspace,
  mockedUserData,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';
import { MarkdownLoadingSkeleton } from '@/ai-chat/message-content/components/LazyMarkdownRenderer';
import { PROTECTED_CHAT_REFERENCE_MARKER } from '@/ai-chat/message-content/constants/ProtectedChatReferenceMarker';
import { type AiChatFileUIPart } from '@/ai-chat/types/AiChatFileUIPart';

import { setAiChatThreadPermissions } from '@/ai-chat/threads/testing/setAiChatThreadPermissions';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { ScrollWrapper } from '@/ui/utilities/scroll/components/ScrollWrapper';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { isAttachmentPreviewEnabledState } from '@/client-config/states/isAttachmentPreviewEnabledState';

import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { RootDecorator } from '~/testing/decorators/RootDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { ToastStoryContainer } from '~/testing/components/ToastStoryContainer';
import { mockedApolloClient } from '~/testing/mockedApolloClient';
import { IMAGE_URL_MOCK } from '~/testing/mock-data/image-url';

const CONVERSATION_STORY_THREAD_ID = 'conversation-presentation-story';

const StyledConversationContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 700px;
  padding: 24px;
`;

const StyledMessageListContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${CHAT_MESSAGE_LIST_GAP};
  max-width: 700px;
  padding: 24px;
`;

const StyledScrollableConversationContainer = styled.div`
  height: 480px;
`;

const mockUserMessage: ExtendedUIMessage = {
  id: 'msg-user-1',
  role: 'user',
  parts: [
    {
      type: 'text',
      text: 'Can you analyze my sales data and create a chart showing the monthly trends?',
    },
  ],
  metadata: {
    createdAt: getMockedDateWithOffset({ minutes: -2 }),
    senderWorkspaceMemberId: mockedWorkspaceMemberData.id,
  },
};

const mockAssistantWithCodeExecution: ExtendedUIMessage = {
  id: 'msg-assistant-1',
  role: 'assistant',
  parts: [
    {
      type: 'data-code-execution',
      data: {
        executionId: 'exec-1',
        state: 'completed',
        code: `import pandas as pd
import matplotlib.pyplot as plt

# Load and process sales data
data = {
    'month': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    'sales': [12500, 15200, 14800, 18900, 21000, 19500]
}
df = pd.DataFrame(data)

# Create the chart
plt.figure(figsize=(10, 6))
plt.bar(df['month'], df['sales'], color='steelblue')
plt.title('Monthly Sales Trends')
plt.xlabel('Month')
plt.ylabel('Sales ($)')
plt.savefig('sales_chart.png', dpi=150)
print(f"Total sales: $" + str(df['sales'].sum()))
print("Chart saved successfully!")`,
        language: 'python',
        stdout: 'Total sales: $101,900\nChart saved successfully!',
        stderr: '',
        exitCode: 0,
        executionTimeMs: 2340,
        files: [
          {
            fileId: '550e8400-e29b-41d4-a716-446655440005',
            filename: 'sales_chart.png',
            url: IMAGE_URL_MOCK,
            mimeType: 'image/png',
          },
        ],
      },
    },
    {
      type: 'text',
      text: "I've analyzed your sales data and created a chart showing the monthly trends. Here are the key insights:\n\n- **Total sales**: $101,900 over 6 months\n- **Peak month**: May with $21,000 in sales\n- **Growth trend**: Overall positive trajectory with 68% growth from January to May\n\nThe chart shows a clear upward trend with a slight dip in March. Would you like me to perform any additional analysis?",
    },
  ],
  metadata: {
    createdAt: getMockedDateWithOffset({ minutes: -1 }),
    usage: {
      inputTokens: 1250,
      outputTokens: 890,
      cachedInputTokens: 0,
      inputCredits: 12,
      outputCredits: 8,
      conversationSize: 1250,
    },
  },
};

const mockSimpleTextResponse: ExtendedUIMessage = {
  id: 'msg-assistant-text',
  role: 'assistant',
  parts: [
    {
      type: 'text',
      text: "Hello! I'm your AI assistant. I can help you with:\n\n- **Data analysis** - Analyze your CRM data and generate insights\n- **Code execution** - Run Python code for complex calculations\n- **Record management** - Create, update, or find records\n\nHow can I assist you today?",
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
    isBuiltInAssistant: true,
  },
};

const mockStreamingMessage: ExtendedUIMessage = {
  id: 'msg-streaming',
  role: 'assistant',
  parts: [
    {
      type: 'text',
      text: 'Let me look into that for you',
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const mockCodeExecutionRunning: ExtendedUIMessage = {
  id: 'msg-code-running',
  role: 'assistant',
  parts: [
    {
      type: 'data-code-execution',
      data: {
        executionId: 'exec-running',
        state: 'running',
        code: `import time
print("Processing data...")
time.sleep(5)
print("Done!")`,
        language: 'python',
        stdout: 'Processing data...',
        stderr: '',
        files: [],
      },
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const mockCodeExecutionError: ExtendedUIMessage = {
  id: 'msg-code-error',
  role: 'assistant',
  parts: [
    {
      type: 'data-code-execution',
      data: {
        executionId: 'exec-error',
        state: 'error',
        code: `import pandas as pd
df = pd.read_csv('missing_file.csv')
print(df.head())`,
        language: 'python',
        stdout: '',
        stderr:
          "FileNotFoundError: [Errno 2] No such file or directory: 'missing_file.csv'",
        exitCode: 1,
        files: [],
        error: 'File not found',
      },
    },
    {
      type: 'text',
      text: "I encountered an error while trying to read the file. It looks like the file `missing_file.csv` doesn't exist. Could you please check the file path or upload the file you'd like me to analyze?",
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const mockThinkingStepsStreaming: ExtendedUIMessage = {
  id: 'msg-thinking-streaming',
  role: 'assistant',
  parts: [
    {
      type: 'tool-web_search',
      toolCallId: 'tool-web-search-streaming',
      input: { query: 'top leads status' },
      output: { result: { ok: true } },
      state: 'output-available',
    },
    {
      type: 'reasoning',
      text: 'I need to evaluate the latest lead activity and pipeline stage changes before I can answer accurately.',
      state: 'streaming',
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const mockThinkingStepsDone: ExtendedUIMessage = {
  id: 'msg-thinking-done',
  role: 'assistant',
  parts: [
    {
      type: 'tool-web_search',
      toolCallId: 'tool-web-search-done',
      input: { query: 'top leads status' },
      output: { result: { ok: true } },
      state: 'output-available',
    },
    {
      type: 'reasoning',
      text: 'I filtered the most engaged leads and checked the latest interactions to determine which opportunities are moving forward.',
      state: 'done',
    },
    {
      type: 'text',
      text: 'You currently have 5 top leads in active stages. Two are in proposal review and three are in scheduled demo follow-up.',
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
    startedAt: '2026-01-01T10:00:00.000Z',
    finishedAt: '2026-01-01T10:01:23.000Z',
  },
};

const mockToolsOnlyTurn: ExtendedUIMessage = {
  id: 'msg-tools-only',
  role: 'assistant',
  parts: [
    {
      type: 'reasoning',
      text: 'The member asked for Acme, so I will create the company.',
      state: 'done',
    },
    {
      type: 'tool-create_company',
      toolCallId: 'tool-create-company-done',
      input: { name: 'Acme' },
      output: { success: true },
      state: 'output-available',
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
    startedAt: '2026-01-01T10:00:00.000Z',
    finishedAt: '2026-01-01T10:00:09.000Z',
    isBuiltInAssistant: true,
  },
};

const mockAnsweredForm: ExtendedUIMessage = {
  id: 'msg-answered-form',
  role: 'assistant',
  parts: [
    {
      type: 'tool-request_form',
      toolCallId: 'tool-request-form',
      input: {
        fields: [
          { name: 'callDate', label: 'Call date', type: 'DATE' },
          { name: 'summary', label: 'Summary', type: 'TEXT' },
        ],
      },
      output: {
        success: true,
        result: {
          status: 'answered',
          values: {
            callDate: '2026-09-29',
            summary: 'Pipeline import first, SSO the week after.',
          },
        },
      },
      state: 'output-available',
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const ONBOARDING_OWNER_QUESTION = {
  question: 'Who should own the Linear onboarding?',
  options: [
    { label: 'Jony', description: 'Designs the rollout with their team' },
    { label: 'Phil', description: 'Runs the technical setup' },
  ],
};

const mockAnsweredQuestion: ExtendedUIMessage = {
  id: 'msg-answered-question',
  role: 'assistant',
  parts: [
    {
      type: 'tool-ask_question',
      toolCallId: 'tool-ask-question',
      input: ONBOARDING_OWNER_QUESTION,
      output: {
        success: true,
        result: {
          question: ONBOARDING_OWNER_QUESTION,
          status: 'answered',
          answer: { selectedOptionIndices: [1] },
        },
      },
      state: 'output-available',
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const ONBOARDING_WEBHOOK_PROPOSAL = {
  toolName: 'http_request',
  toolLabel: 'HTTP Request',
  summary: 'Tell the onboarding tool that Linear signed',
  template: 'generic' as const,
  arguments: {
    url: 'https://hooks.example.com/onboarding',
    method: 'POST',
  },
};

const mockApprovedToolCall: ExtendedUIMessage = {
  id: 'msg-approved-tool-call',
  role: 'assistant',
  parts: [
    {
      type: 'tool-propose_tool_call',
      toolCallId: 'tool-propose-tool-call',
      input: {
        toolName: ONBOARDING_WEBHOOK_PROPOSAL.toolName,
        arguments: ONBOARDING_WEBHOOK_PROPOSAL.arguments,
        summary: ONBOARDING_WEBHOOK_PROPOSAL.summary,
      },
      output: {
        success: true,
        result: {
          status: 'approved',
          proposal: ONBOARDING_WEBHOOK_PROPOSAL,
          output: { status: 202 },
        },
      },
      state: 'output-available',
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const mockTeammate = {
  ...mockedWorkspaceMemberData,
  id: 'teammate-marco',
  name: { firstName: 'Marco', lastName: 'Rossi' },
  avatarUrl: null,
};

const mockTeammateMessage: ExtendedUIMessage = {
  id: 'msg-teammate',
  role: 'user',
  parts: [{ type: 'text', text: 'I will handle the security review.' }],
  metadata: {
    createdAt: getMockedDateWithOffset({ minutes: -1 }),
    senderWorkspaceMemberId: mockTeammate.id,
  },
};

const mockRequestsAnsweredByTeammate: ExtendedUIMessage = {
  id: 'msg-requests-answered-by-teammate',
  role: 'assistant',
  parts: [
    {
      type: 'tool-ask_question',
      toolCallId: 'tool-ask-question-teammate',
      input: ONBOARDING_OWNER_QUESTION,
      output: {
        success: true,
        result: {
          question: ONBOARDING_OWNER_QUESTION,
          status: 'answered',
          answer: { selectedOptionIndices: [1] },
          decidedByWorkspaceMemberId: mockTeammate.id,
        },
      },
      state: 'output-available',
    },
    {
      type: 'tool-request_form',
      toolCallId: 'tool-request-form-teammate',
      input: {
        fields: [{ name: 'summary', label: 'Summary', type: 'TEXT' }],
      },
      output: {
        success: true,
        result: {
          status: 'answered',
          values: { summary: 'Pipeline import first, SSO the week after.' },
          decidedByWorkspaceMemberId: mockTeammate.id,
        },
      },
      state: 'output-available',
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const mockFormerMemberMessage: ExtendedUIMessage = {
  ...mockTeammateMessage,
  id: 'msg-former-member',
  parts: [{ type: 'text', text: 'The proposal is ready for review.' }],
  metadata: {
    createdAt: MOCKED_DATE,
    senderWorkspaceMemberId: 'former-member',
  },
};

const mockUnknownSenderMessage: ExtendedUIMessage = {
  ...mockTeammateMessage,
  id: 'msg-unknown-sender',
  parts: [{ type: 'text', text: 'A message without sender metadata.' }],
  metadata: { createdAt: MOCKED_DATE },
};

const mockNamedAssistantMessage: ExtendedUIMessage = {
  ...mockTeammateMessage,
  id: 'msg-named-assistant',
  role: 'assistant',
  parts: [{ type: 'text', text: 'The recorded sender remains visible.' }],
};

const mockLongUserMessage: ExtendedUIMessage = {
  ...mockUserMessage,
  id: 'msg-user-long',
  parts: [
    {
      type: 'text',
      text: `Help me set up my workspace for our sales team.

1. Create a Deal Stage field on Opportunities with the values Lead, Qualified, Proposal, Negotiation, Won and Lost.
2. Import the companies from the spreadsheet I attached and link each one to its account owner.
3. Build a Pipeline view grouped by Deal Stage, sorted by close date, showing amount and owner.
4. Add a dashboard with won revenue per month and the number of open deals per owner.
5. Create a workflow that assigns a follow-up task to the owner when a deal has had no activity for seven days.
6. Draft a short welcome email I can send to the team explaining the new pipeline.
7. Add a Lost Reason select field on Opportunities and make it required when a deal moves to Lost.
8. Create a weekly view of deals closing this month for the Monday sales meeting.
9. Tag the companies that have no open opportunity so we can plan outreach.
10. Set up a reminder task for each owner to update their deal amounts every Friday.
11. Merge duplicate companies that share the same domain and keep the most recent owner.
12. Create a Renewal Date field on Companies and a view of renewals coming up in the next 90 days.
13. Build a workflow that notifies the account owner when a renewal is 30 days away and no opportunity exists yet.
14. Add a dashboard chart with the conversion rate from Qualified to Won per month for the last two quarters.
15. Import last year's closed deals from the second sheet so the dashboard has history from day one.

Before changing anything, list what you plan to do and ask me to confirm. Keep field names in English and reuse existing fields when they already match. Follow the [pipeline guide](https://twenty.com/user-guide) for naming.`,
    },
  ],
};

const mockUsageReportUserMessage: ExtendedUIMessage = {
  ...mockUserMessage,
  id: 'msg-user-usage-report',
  parts: [
    {
      type: 'text',
      text: [
        'Issue with cached input figures:',
        'Context window',
        '(79.8k/1.1M) 7.6%',
        'Last message',
        'Input tokens',
        '230.3k',
        'Cached input',
        '221.3k',
        'Output tokens',
        '3.1k',
        'Conversation',
        'Input tokens',
        '2.2M',
        'Cached input',
        '1158169187212206570221278',
        'Output tokens',
        '31k',
      ].join('\n\n'),
    },
  ],
};

const mockLongAssistantMessage: ExtendedUIMessage = {
  ...mockUsageReportUserMessage,
  id: 'msg-assistant-long',
  role: 'assistant',
};

const MEMBER_MENTION = `[[record:workspaceMember:${mockedWorkspaceMemberData.id}:Charles Test]]`;
const ESCAPED_MEMBER_MENTION = MEMBER_MENTION.replaceAll('[', '\\[').replaceAll(
  ']',
  '\\]',
);
const ENCODED_PROTECTED_CHAT_REFERENCE_MARKER = `&#x${PROTECTED_CHAT_REFERENCE_MARKER.charCodeAt(0).toString(16)};`;

const MOCK_CONFIGURED_ASSISTANT_PROFILE: AiChatAssistantProfile = {
  ...DEFAULT_AI_CHAT_ASSISTANT_PROFILE,
  displayName: 'Scout',
  avatarShape: 'flower',
  avatarColor: 'green',
  avatarFace: 'happy',
  isAvatarAnimated: false,
};

const ASSISTANT_MENTION =
  '[[record:agentChatAssistant:agentChatAssistant:Marcel]]';
const RENAMED_ASSISTANT_MENTION =
  '[[record:agentChatAssistant:agentChatAssistant:Scout Bot: [support] 100%]]';

const mockAssistantMentionMessage: ExtendedUIMessage = {
  id: 'msg-assistant-mentions',
  role: 'assistant',
  parts: [
    {
      type: 'text',
      text: `Ask ${ASSISTANT_MENTION} and ${RENAMED_ASSISTANT_MENTION} to review ${MEMBER_MENTION}.

Legacy text: @Ada wrote this.

\`\`\`text
${ASSISTANT_MENTION}
\`\`\`

Write \`${MEMBER_MENTION}\` to mention a member:

- In a code block:

  \`\`\`
  ${MEMBER_MENTION}
  \`\`\`

${ESCAPED_MEMBER_MENTION}

${ENCODED_PROTECTED_CHAT_REFERENCE_MARKER}${ESCAPED_MEMBER_MENTION}`,
    },
  ],
  metadata: {
    createdAt: MOCKED_DATE,
  },
};

const allMockMessages = [
  mockUserMessage,
  mockLongUserMessage,
  mockUsageReportUserMessage,
  mockLongAssistantMessage,
  mockAssistantWithCodeExecution,
  mockSimpleTextResponse,
  mockStreamingMessage,
  mockCodeExecutionRunning,
  mockCodeExecutionError,
  mockThinkingStepsStreaming,
  mockThinkingStepsDone,
  mockAnsweredForm,
  mockAnsweredQuestion,
  mockApprovedToolCall,
  mockRequestsAnsweredByTeammate,
  mockTeammateMessage,
  mockFormerMemberMessage,
  mockUnknownSenderMessage,
  mockNamedAssistantMessage,
];

const AiChatMessagesSetterEffect = ({
  messages,
  isInboxEnabled,
  assistantProfile,
}: {
  messages: ExtendedUIMessage[];
  isInboxEnabled: boolean;
  assistantProfile: AiChatAssistantProfile;
}) => {
  const store = useStore();

  useEffect(() => {
    const currentThreadId = CONVERSATION_STORY_THREAD_ID;
    const previousWorkspace = store.get(currentWorkspaceState.atom);
    const previousUserWorkspace = store.get(currentUserWorkspaceState.atom);
    const previousMember = store.get(currentWorkspaceMemberState.atom);
    const previousMembers = store.get(currentWorkspaceMembersState.atom);
    const visitAtom = aiChatThreadViewVisitFamilyState.atomFamily({
      threadId: currentThreadId,
    });
    const previousVisit = store.get(visitAtom);
    const messagesAtom = aiChatThreadDisplayedMessagesFamilyState.atomFamily({
      threadId: currentThreadId,
    });
    const reactionsAtom = aiChatMessageReactionsFamilyState.atomFamily({
      messageId: mockTeammateMessage.id,
    });

    store.set(currentWorkspaceMemberState.atom, mockedWorkspaceMemberData);
    store.set(currentUserWorkspaceState.atom, {
      ...mockedUserData.currentUserWorkspace,
      permissionFlags: [PermissionFlagType.AI, PermissionFlagType.AGENT_READ],
    });
    store.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
      mockTeammate,
    ]);
    store.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      aiChatAssistantProfile: assistantProfile,
      featureFlags: [
        ...mockCurrentWorkspace.featureFlags,
        { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: isInboxEnabled },
      ],
    });
    store.set(visitAtom, {
      threadId: currentThreadId,
      isUnread: true,
      isKeptUnread: false,
      lastReadAt: getMockedDateWithOffset({ seconds: -90 }),
    });
    store.set(messagesAtom, messages);
    store.set(reactionsAtom, [
      {
        emoji: '👍',
        workspaceMemberIds: [mockedWorkspaceMemberData.id],
        agentIds: [],
        hasAssistantReacted: false,
      },
    ]);

    return () => {
      store.set(currentWorkspaceState.atom, previousWorkspace);
      store.set(currentUserWorkspaceState.atom, previousUserWorkspace);
      store.set(currentWorkspaceMemberState.atom, previousMember);
      store.set(currentWorkspaceMembersState.atom, previousMembers);
      store.set(visitAtom, previousVisit);
      store.set(messagesAtom, []);
      store.set(reactionsAtom, []);
    };
  }, [messages, isInboxEnabled, assistantProfile, store]);

  return null;
};

const AiChatMessagesDecorator: Decorator = (Story, { parameters }) => (
  <>
    <AiChatMessagesSetterEffect
      messages={parameters.messages ?? allMockMessages}
      isInboxEnabled={parameters.isInboxEnabled ?? false}
      assistantProfile={
        parameters.assistantProfile ?? DEFAULT_AI_CHAT_ASSISTANT_PROFILE
      }
    />
    <Suspense fallback={<MarkdownLoadingSkeleton />}>
      <Story />
    </Suspense>
  </>
);

const meta: Meta<typeof AiChatMessage> = {
  title: 'Modules/AI/AiChatMessage',
  component: AiChatMessage,
  decorators: [
    AiChatInstanceDecorator,
    ComponentDecorator,
    RootDecorator,
    ToastDecorator,
    AiChatMessagesDecorator,
  ],
  parameters: {
    aiChatThreadId: CONVERSATION_STORY_THREAD_ID,
    container: { width: 700 },
  },
};

export default meta;
type Story = StoryObj<typeof AiChatMessage>;

export const ConversationWithCodeExecution: Story = {
  render: () => (
    <StyledConversationContainer>
      <AiChatMessage messageId={mockUserMessage.id} />
      <AiChatMessage messageId={mockAssistantWithCodeExecution.id} />
    </StyledConversationContainer>
  ),
};

export const UserMessage: Story = {
  render: () => <AiChatMessage messageId={mockUserMessage.id} />,
};

const playInWritableThread = async (play: () => Promise<void>) => {
  const threadId = CONVERSATION_STORY_THREAD_ID;
  const objectMetadataItemsAtom = metadataStoreState.atomFamily(
    'objectMetadataItems',
  );
  const previousObjectMetadataItems = jotaiStore.get(objectMetadataItemsAtom);

  setAiChatThreadPermissions({
    store: jotaiStore,
    threadId,
    permissions: {
      canRead: true,
      canUpdate: true,
      canDelete: false,
      canSoftDelete: false,
    },
  });

  try {
    await play();
  } finally {
    jotaiStore.set(objectMetadataItemsAtom, previousObjectMetadataItems);
  }
};

export const OwnMessageActions: Story = {
  args: { messageId: mockUserMessage.id, onEdit: fn(), onDelete: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await playInWritableThread(async () => {
      const editButton = await canvas.findByRole('button', {
        name: 'Edit message',
      });

      editButton.focus();
      await userEvent.click(editButton);
      await userEvent.click(
        canvas.getByRole('button', { name: 'Delete message' }),
      );

      await expect(args.onEdit).toHaveBeenCalledTimes(1);
      await expect(args.onEdit).toHaveBeenCalledWith(mockUserMessage.id);
      await expect(args.onDelete).toHaveBeenCalledTimes(1);
      await expect(args.onDelete).toHaveBeenCalledWith(mockUserMessage.id);
    });
  },
};

export const TeammateMessageHasNoOwnActions: Story = {
  parameters: { isInboxEnabled: true },
  render: (args) => (
    <StyledConversationContainer>
      <AiChatMessage {...args} messageId={mockUserMessage.id} />
      <AiChatMessage {...args} messageId={mockTeammateMessage.id} />
    </StyledConversationContainer>
  ),
  args: { onEdit: fn(), onDelete: fn() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await playInWritableThread(async () => {
      await expect(
        await canvas.findAllByRole('button', { name: 'Edit message' }),
      ).toHaveLength(1);
      await expect(
        canvas.getAllByRole('button', { name: 'Delete message' }),
      ).toHaveLength(1);
      await expect(
        canvas.getAllByRole('button', { name: 'Copy to Clipboard' }),
      ).toHaveLength(2);
    });
  },
};

export const LongUserMessage: Story = {
  render: () => (
    <StyledScrollableConversationContainer>
      <ScrollWrapper componentInstanceId="ai-chat-message-long-user-message">
        <StyledConversationContainer>
          <AiChatMessage messageId={mockLongUserMessage.id} />
          <AiChatMessage messageId={mockUsageReportUserMessage.id} />
          <AiChatMessage messageId={mockLongAssistantMessage.id} />
          <AiChatMessage messageId={mockUserMessage.id} />
        </StyledConversationContainer>
      </ScrollWrapper>
    </StyledScrollableConversationContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() =>
      expect(canvas.getAllByRole('button', { name: 'Show more' })).toHaveLength(
        2,
      ),
    );

    await userEvent.tab();

    await expect(
      canvas.getByRole('link', { name: 'pipeline guide' }),
    ).toHaveFocus();

    const longPromptToggleButton = await canvas.findByRole('button', {
      name: 'Show less',
    });

    await expect(longPromptToggleButton).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    await userEvent.click(longPromptToggleButton);

    await expect(longPromptToggleButton).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    const usageReportToggleButton = canvas.getAllByRole('button', {
      name: 'Show more',
    })[1];

    await userEvent.click(usageReportToggleButton);

    await expect(usageReportToggleButton).toHaveAccessibleName('Show less');

    usageReportToggleButton.scrollIntoView({ block: 'end' });

    const toggleTopBeforeCollapseInPx =
      usageReportToggleButton.getBoundingClientRect().top;

    await userEvent.click(usageReportToggleButton);

    await expect(usageReportToggleButton).toHaveAccessibleName('Show more');
    await expect(
      Math.abs(
        usageReportToggleButton.getBoundingClientRect().top -
          toggleTopBeforeCollapseInPx,
      ),
    ).toBeLessThan(2);
  },
};

export const AssistantTextResponse: Story = {
  render: () => <AiChatMessage messageId={mockSimpleTextResponse.id} />,
};

export const AssistantMentions: Story = {
  decorators: [MemoryRouterDecorator],
  parameters: {
    messages: [mockAssistantMentionMessage],
    assistantProfile: MOCK_CONFIGURED_ASSISTANT_PROFILE,
  },
  render: () => <AiChatMessage messageId={mockAssistantMentionMessage.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => expect(canvas.getAllByText('@Scout')).toHaveLength(2));
    await expect(canvas.getByText('Charles Test')).toBeVisible();
    await expect(canvas.getAllByText(MEMBER_MENTION)).toHaveLength(3);
    await expect(
      canvas.getByText('Legacy text: @Ada wrote this.'),
    ).toBeVisible();
    await expect(canvas.getByText(ASSISTANT_MENTION)).toBeVisible();
    await expect(
      canvas.queryByText(RENAMED_ASSISTANT_MENTION),
    ).not.toBeInTheDocument();
  },
};

export const AssistantStreaming: Story = {
  render: () => <AiChatMessage messageId={mockStreamingMessage.id} />,
};

export const CodeExecutionRunning: Story = {
  render: () => <AiChatMessage messageId={mockCodeExecutionRunning.id} />,
};

export const CodeExecutionWithError: Story = {
  render: () => <AiChatMessage messageId={mockCodeExecutionError.id} />,
};

export const ThinkingStepsThinkingState: Story = {
  render: () => <AiChatMessage messageId={mockThinkingStepsStreaming.id} />,
};

export const ThinkingStepsDoneCollapsed: Story = {
  render: () => <AiChatMessage messageId={mockThinkingStepsDone.id} />,
};

export const ThinkingStepsDoneExpanded: Story = {
  render: () => <AiChatMessage messageId={mockThinkingStepsDone.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const summaryButton = await canvas.findByRole('button', {
      name: /worked for 1m 23s/i,
    });

    await userEvent.click(summaryButton);
  },
};

export const AnsweredForm: Story = {
  render: () => <AiChatMessage messageId={mockAnsweredForm.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'Request form' }),
    ).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByText('Summary')).not.toBeInTheDocument();
  },
};

export const AnsweredFormExpanded: Story = {
  render: () => <AiChatMessage messageId={mockAnsweredForm.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Request form' }),
    );

    await expect(await canvas.findByText('Summary')).toBeVisible();
    await expect(
      await canvas.findByText('Pipeline import first, SSO the week after.'),
    ).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Submit' }),
    ).not.toBeInTheDocument();
  },
};

export const AnsweredQuestionExpanded: Story = {
  render: () => <AiChatMessage messageId={mockAnsweredQuestion.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = await canvas.findByRole('button', {
      name: 'Question answered: Who should own the Linear onboarding?',
    });

    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(row);

    await expect(await canvas.findByText('Jony')).toBeVisible();
    await expect(canvas.getByLabelText('Selected')).toBeVisible();
  },
};

export const RequestsAnsweredByTeammate: Story = {
  render: () => <AiChatMessage messageId={mockRequestsAnsweredByTeammate.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', {
        name: 'Question answered by Marco Rossi: Who should own the Linear onboarding?',
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Form filled in by Marco Rossi' }),
    ).toBeVisible();
  },
};

export const ApprovedToolCallExpanded: Story = {
  render: () => <AiChatMessage messageId={mockApprovedToolCall.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = await canvas.findByRole('button', {
      name: 'Tell the onboarding tool that Linear signed',
    });

    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(row);

    await expect(await canvas.findByText('HTTP Request')).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Approve' }),
    ).not.toBeInTheDocument();
  },
};

export const ToolsOnlyTurn: Story = {
  parameters: {
    isInboxEnabled: true,
    messages: [mockUserMessage, mockToolsOnlyTurn],
  },
  render: () => (
    <StyledConversationContainer>
      <AiChatMessage messageId={mockUserMessage.id} />
      <AiChatMessage messageId={mockToolsOnlyTurn.id} />
    </StyledConversationContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: /worked for 9s/i }),
    ).toBeVisible();
    await expect(canvas.queryByText('Marcel')).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole('separator', { name: 'New' }),
    ).not.toBeInTheDocument();
  },
};

const mockApplicationPromptMessage: ExtendedUIMessage = {
  id: 'msg-application-prompt',
  role: 'user',
  parts: [
    {
      type: 'text',
      text: 'You were started by the "company.updated" event on 1 company record(s).',
      providerMetadata: {
        twenty: {
          agentTrigger: {
            agentId: 'agent-id',
            instructions: 'Keep the company name in sync with its domain.',
            type: 'DATABASE_EVENT',
            eventName: 'company.updated',
            objectNameSingular: 'company',
            records: [
              {
                objectNameSingular: 'company',
                recordId: '20202020-3ec3-4fe3-8997-b76aa0bfa408',
                displayName: 'Acme',
              },
            ],
          },
        },
      },
    },
  ],
  metadata: { createdAt: MOCKED_DATE, senderApplicationId: 'application' },
};

export const ApplicationPrompt: Story = {
  decorators: [MemoryRouterDecorator],
  parameters: {
    isInboxEnabled: true,
    messages: [mockApplicationPromptMessage, mockNamedAssistantMessage],
  },
  render: () => (
    <StyledConversationContainer>
      <AiChatMessage messageId={mockApplicationPromptMessage.id} />
      <AiChatMessage messageId={mockNamedAssistantMessage.id} />
    </StyledConversationContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Acme')).toBeVisible();
    await expect(canvas.getByText(/was updated/)).toBeVisible();
    await expect(
      canvas.queryByText(/You were started by/),
    ).not.toBeInTheDocument();
  },
};

export const MultiplayerConversation: Story = {
  parameters: {
    isInboxEnabled: true,
    messages: [mockUserMessage, mockTeammateMessage, mockSimpleTextResponse],
  },
  render: () => (
    <StyledConversationContainer>
      <AiChatMessage messageId={mockUserMessage.id} />
      <AiChatMessage messageId={mockTeammateMessage.id} />
      <AiChatMessage messageId={mockSimpleTextResponse.id} />
    </StyledConversationContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Marco Rossi')).toBeVisible();
    await expect(await canvas.findByText('Marcel')).toBeVisible();
    const unreadSeparator = canvas.getByRole('separator', { name: 'New' });
    await expect(unreadSeparator).toBeVisible();
    await expect(unreadSeparator).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    );
    const selectedReaction = canvas.getByRole('button', { name: '👍 by You' });
    await expect(selectedReaction).toBeVisible();
    selectedReaction.focus();
    await userEvent.tab();
    const addReactionButton = canvas.getAllByRole('button', {
      name: 'Add reaction',
    })[1];
    await expect(addReactionButton).toHaveFocus();
    await waitFor(() => expect(addReactionButton).toBeVisible());
  },
};

const buildGroupedMessage = ({
  id,
  text,
  secondsAgo,
  senderWorkspaceMemberId = mockedWorkspaceMemberData.id,
}: {
  id: string;
  text: string;
  secondsAgo: number;
  senderWorkspaceMemberId?: string;
}): ExtendedUIMessage => ({
  id,
  role: 'user',
  parts: [{ type: 'text', text }],
  metadata: {
    createdAt: getMockedDateWithOffset({ seconds: -secondsAgo }),
    senderWorkspaceMemberId,
  },
});

const mockGroupedMessages = [
  buildGroupedMessage({
    id: 'msg-grouped-own-1',
    text: 'Quick question about the Acme renewal',
    secondsAgo: 600,
  }),
  buildGroupedMessage({
    id: 'msg-grouped-own-2',
    text: 'Who owns it now?',
    secondsAgo: 580,
  }),
  buildGroupedMessage({
    id: 'msg-grouped-own-3',
    text: 'I can take it if nobody does',
    secondsAgo: 560,
  }),
  buildGroupedMessage({
    id: 'msg-grouped-own-4',
    text: 'Never mind, found it',
    secondsAgo: 480,
  }),
  buildGroupedMessage({
    id: 'msg-grouped-teammate-1',
    text: 'It moved to my pipeline last week',
    secondsAgo: 360,
    senderWorkspaceMemberId: mockTeammate.id,
  }),
  buildGroupedMessage({
    id: 'msg-grouped-teammate-2',
    text: 'I will send you the contract',
    secondsAgo: 300,
    senderWorkspaceMemberId: mockTeammate.id,
  }),
  buildGroupedMessage({
    id: 'msg-grouped-own-list',
    text: 'Then I need:\n\n- the signed contract\n- the renewal date',
    secondsAgo: 240,
  }),
  buildGroupedMessage({
    id: 'msg-grouped-own-code',
    text: 'The filter I use:\n\n```\nstage = RENEWAL\n```',
    secondsAgo: 180,
  }),
];

export const GroupedMessages: Story = {
  parameters: { isInboxEnabled: true, messages: mockGroupedMessages },
  render: () => (
    <StyledMessageListContainer>
      {mockGroupedMessages.map((message) => (
        <AiChatMessage key={message.id} messageId={message.id} />
      ))}
    </StyledMessageListContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const getMessageRow = (text: string) => {
      const messageRow = canvas
        .getByText(text)
        .closest<HTMLElement>('[data-inbox-message-id]');

      if (!isDefined(messageRow)) {
        throw new Error(`No message row for "${text}"`);
      }

      return messageRow;
    };

    await canvas.findByText('stage = RENEWAL');

    const firstQuickRow = getMessageRow(
      'Quick question about the Acme renewal',
    );
    const secondQuickRow = getMessageRow('Who owns it now?');
    const lastQuickRow = getMessageRow('I can take it if nobody does');

    await expect(
      secondQuickRow.getBoundingClientRect().top -
        firstQuickRow.getBoundingClientRect().bottom,
    ).toBe(2);
    await expect(canvas.getAllByRole('time')).toHaveLength(6);
    await expect(within(lastQuickRow).getByRole('time')).toBeVisible();
    await expect(
      within(getMessageRow('It moved to my pipeline last week')).getByRole(
        'time',
      ),
    ).toBeVisible();
    await expect(lastQuickRow.getBoundingClientRect().height).toBe(
      secondQuickRow.getBoundingClientRect().height,
    );
    await expect(canvas.getAllByText('Marco Rossi')).toHaveLength(1);

    const listRow = getMessageRow('the renewal date');

    await expect(
      within(listRow).getByRole('time').getBoundingClientRect().top,
    ).toBeGreaterThanOrEqual(
      within(listRow).getByRole('list').getBoundingClientRect().bottom,
    );

    const copyButton = within(secondQuickRow).getByRole('button', {
      name: 'Copy to Clipboard',
    });

    copyButton.focus();
    await waitFor(() => expect(copyButton).toBeVisible());
    await expect(copyButton.getBoundingClientRect().right).toBeLessThanOrEqual(
      canvas.getByText('Who owns it now?').getBoundingClientRect().left,
    );
    await expect(copyButton.getBoundingClientRect().top).toBeLessThan(
      secondQuickRow.getBoundingClientRect().top,
    );
  },
};

export const LongOwnMessageWithTime: Story = {
  parameters: { isInboxEnabled: true, messages: [mockLongUserMessage] },
  args: { messageId: mockLongUserMessage.id },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByRole('button', { name: 'Show more' });
    const text = canvas.getByText(/Help me set up my workspace/);
    const time = await canvas.findByRole('time');

    await expect(toggle.getBoundingClientRect().top).toBeGreaterThan(
      text.getBoundingClientRect().top,
    );
    await expect(toggle.getBoundingClientRect().right).toBeLessThanOrEqual(
      time.getBoundingClientRect().left,
    );

    const timeCenterInPx =
      (time.getBoundingClientRect().top + time.getBoundingClientRect().bottom) /
      2;

    await expect(timeCenterInPx).toBeGreaterThan(
      toggle.getBoundingClientRect().top,
    );
    await expect(timeCenterInPx).toBeLessThan(
      toggle.getBoundingClientRect().bottom,
    );
  },
};

export const SenderFallbacks: Story = {
  parameters: { isInboxEnabled: true },
  render: () => (
    <StyledConversationContainer>
      <AiChatMessage messageId={mockFormerMemberMessage.id} />
      <AiChatMessage messageId={mockUnknownSenderMessage.id} />
      <AiChatMessage messageId={mockNamedAssistantMessage.id} />
    </StyledConversationContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Former member')).toBeVisible();
    await expect(canvas.getByText('Unknown sender')).toBeVisible();
    await expect(canvas.getByText('Marco Rossi')).toBeVisible();
    await expect(canvas.queryByText('Marcel')).not.toBeInTheDocument();
  },
};

const CUSTOM_AGENT_ID = '6d31ba1e-e9d6-4d8e-b914-486e3b8de9e0';
const UNAVAILABLE_AGENT_ID = 'eaf274cb-b304-4dd6-b3bc-d57139e11942';

const mockDistinctAgentMessage: ExtendedUIMessage = {
  id: 'msg-custom-agent',
  role: 'assistant',
  parts: [{ type: 'text', text: 'A custom agent response.' }],
  metadata: { createdAt: MOCKED_DATE, agentId: CUSTOM_AGENT_ID },
};

const mockUnavailableAgentMessage: ExtendedUIMessage = {
  id: 'msg-unavailable-agent',
  role: 'assistant',
  parts: [{ type: 'text', text: 'A response from an unavailable agent.' }],
  metadata: { createdAt: MOCKED_DATE, agentId: UNAVAILABLE_AGENT_ID },
};

const mockLegacyAssistantMessage: ExtendedUIMessage = {
  id: 'msg-legacy-assistant',
  role: 'assistant',
  parts: [{ type: 'text', text: 'Legacy prose mentions Ada unchanged.' }],
  metadata: { createdAt: MOCKED_DATE },
};

export const ConfiguredAssistantIdentity: Story = {
  parameters: {
    isInboxEnabled: true,
    assistantProfile: MOCK_CONFIGURED_ASSISTANT_PROFILE,
    messages: [
      mockSimpleTextResponse,
      mockTeammateMessage,
      mockDistinctAgentMessage,
      mockUnavailableAgentMessage,
      mockLegacyAssistantMessage,
    ],
    msw: {
      handlers: [
        graphql.query('FindChatMessageAgent', ({ variables }) => {
          if (variables.id !== CUSTOM_AGENT_ID) {
            return HttpResponse.json({
              errors: [
                {
                  message: 'Agent not found',
                  extensions: { code: 'NOT_FOUND' },
                },
              ],
            });
          }

          return HttpResponse.json({
            data: {
              findOneAgent: {
                __typename: 'Agent',
                id: CUSTOM_AGENT_ID,
                label: 'Sales assistant',
                avatarShape: 'gem',
                avatarColor: 'turquoise',
                avatarFace: null,
              },
            },
          });
        }),
      ],
    },
  },
  render: () => (
    <StyledConversationContainer>
      <AiChatMessage messageId={mockSimpleTextResponse.id} />
      <AiChatMessage messageId={mockTeammateMessage.id} />
      <AiChatMessage messageId={mockDistinctAgentMessage.id} />
      <AiChatMessage messageId={mockUnavailableAgentMessage.id} />
      <AiChatMessage messageId={mockLegacyAssistantMessage.id} />
    </StyledConversationContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Scout')).toBeVisible();
    await expect(canvas.getByText('Marco Rossi')).toBeVisible();
    await expect(await canvas.findByText('Sales assistant')).toBeVisible();
    await expect(canvas.getByText('Agent')).toBeVisible();
    await expect(canvas.getByText('Assistant')).toBeVisible();
    await expect(
      canvas.getByText('Legacy prose mentions Ada unchanged.'),
    ).toBeVisible();
  },
};

const mockRepeatedAgentMessage: ExtendedUIMessage = {
  ...mockDistinctAgentMessage,
  id: 'msg-repeated-agent',
};

export const AgentLookupFailure: Story = {
  beforeEach: async () => {
    await mockedApolloClient.clearStore();
  },
  parameters: {
    isInboxEnabled: true,
    messages: [mockDistinctAgentMessage, mockRepeatedAgentMessage],
    msw: {
      handlers: [
        graphql.query('FindChatMessageAgent', () =>
          HttpResponse.json({
            errors: [
              {
                message: 'Agent lookup failed',
                extensions: { code: 'INTERNAL_SERVER_ERROR' },
              },
            ],
          }),
        ),
      ],
    },
  },
  render: () => (
    <ToastStoryContainer>
      <StyledConversationContainer>
        <AiChatMessage messageId={mockDistinctAgentMessage.id} />
        <AiChatMessage messageId={mockRepeatedAgentMessage.id} />
      </StyledConversationContainer>
    </ToastStoryContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await expect(
      await body.findByText('Failed to load agent details.'),
    ).toBeVisible();
    expect(body.getAllByText('Failed to load agent details.')).toHaveLength(1);
    expect(canvas.getAllByText('Agent')).toHaveLength(2);
  },
};

const mockImageFilePart: AiChatFileUIPart = {
  type: 'file',
  fileId: 'file-dashboard',
  filename: 'dashboard.png',
  mediaType: 'image/png',
  url: IMAGE_URL_MOCK,
};

const mockSecondImageFilePart: AiChatFileUIPart = {
  type: 'file',
  fileId: 'file-team',
  filename: 'team.png',
  mediaType: 'image/png',
  url: IMAGE_URL_MOCK,
};

const mockBrokenImageFilePart: AiChatFileUIPart = {
  type: 'file',
  fileId: 'file-broken',
  filename: 'broken.png',
  mediaType: 'image/png',
  url: 'data:image/png;base64,broken',
};

const mockPdfFilePart: AiChatFileUIPart = {
  type: 'file',
  fileId: 'file-brief',
  filename: 'brief.pdf',
  mediaType: 'application/pdf',
  url: 'https://example.com/brief.pdf',
};

const mockUserMessageWithImage: ExtendedUIMessage = {
  id: 'msg-user-image',
  role: 'user',
  parts: [
    { type: 'text', text: 'Here is the dashboard and the brief.' },
    mockImageFilePart,
    mockPdfFilePart,
  ],
  metadata: {
    createdAt: MOCKED_DATE,
    senderWorkspaceMemberId: mockedWorkspaceMemberData.id,
  },
};

const mockUserMessageWithImages: ExtendedUIMessage = {
  id: 'msg-user-images',
  role: 'user',
  parts: [
    { type: 'text', text: 'Screenshots from the review.' },
    mockImageFilePart,
    mockSecondImageFilePart,
    mockBrokenImageFilePart,
    mockPdfFilePart,
  ],
  metadata: {
    createdAt: MOCKED_DATE,
    senderWorkspaceMemberId: mockedWorkspaceMemberData.id,
  },
};

export const UserMessageWithImage: Story = {
  parameters: {
    isInboxEnabled: true,
    messages: [mockUserMessageWithImage],
  },
  render: () => <AiChatMessage messageId={mockUserMessageWithImage.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'dashboard.png' }),
    ).toBeVisible();
    await expect(canvas.getByText('brief.pdf')).toBeVisible();
  },
};

export const UserMessageWithImages: Story = {
  parameters: {
    isInboxEnabled: true,
    messages: [mockUserMessageWithImages],
  },
  render: () => <AiChatMessage messageId={mockUserMessageWithImages.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'dashboard.png' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'team.png' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'broken.png' }),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        canvas.queryByRole('img', { name: 'broken.png' }),
      ).not.toBeInTheDocument(),
    );
    await expect(canvas.getByText('brief.pdf')).toBeVisible();
  },
};

const mockUserMessageWithManyImages: ExtendedUIMessage = {
  id: 'msg-user-many-images',
  role: 'user',
  parts: [
    { type: 'text', text: 'All the photos from the offsite.' },
    ...[1, 2, 3, 4, 5, 6].map((photoNumber): AiChatFileUIPart => ({
      type: 'file',
      fileId: `file-photo-${photoNumber}`,
      filename: `photo-${photoNumber}.png`,
      mediaType: 'image/png',
      url: IMAGE_URL_MOCK,
    })),
  ],
  metadata: {
    createdAt: MOCKED_DATE,
    senderWorkspaceMemberId: mockedWorkspaceMemberData.id,
  },
};

export const UserMessageWithManyImages: Story = {
  beforeEach: () => {
    jotaiStore.set(isAttachmentPreviewEnabledState.atom, true);
  },
  parameters: {
    isInboxEnabled: true,
    messages: [mockUserMessageWithManyImages],
  },
  render: () => <AiChatMessage messageId={mockUserMessageWithManyImages.id} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    for (const photoNumber of [1, 2, 3, 4, 5, 6]) {
      await expect(
        await canvas.findByRole('button', {
          name: `photo-${photoNumber}.png`,
        }),
      ).toBeVisible();
    }
  },
};

const getSizedImageUrlMock = ({
  width,
  height,
}: {
  width: number;
  height: number;
}) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#dbeafe"/><rect x="1" y="1" width="${width - 2}" height="${height - 2}" fill="none" stroke="#3b82f6" stroke-width="2"/></svg>`,
  )}`;

const getUserMessageWithImagesMock = ({
  id,
  text,
  images,
  senderWorkspaceMemberId = mockedWorkspaceMemberData.id,
}: {
  id: string;
  text: string;
  images: { filename: string; width: number; height: number }[];
  senderWorkspaceMemberId?: string;
}): ExtendedUIMessage => ({
  id,
  role: 'user',
  parts: [
    { type: 'text', text },
    ...images.map(({ filename, width, height }): AiChatFileUIPart => ({
      type: 'file',
      fileId: `file-${filename}`,
      filename,
      mediaType: 'image/png',
      url: getSizedImageUrlMock({ width, height }),
    })),
  ],
  metadata: {
    createdAt: MOCKED_DATE,
    senderWorkspaceMemberId,
  },
});

const mockOwnMessagesWithImages = [
  getUserMessageWithImagesMock({
    id: 'msg-own-portrait',
    text: 'Portrait screenshot from the mobile app',
    images: [{ filename: 'portrait.png', width: 390, height: 844 }],
  }),
  getUserMessageWithImagesMock({
    id: 'msg-own-landscape',
    text: 'Landscape',
    images: [{ filename: 'landscape.png', width: 1600, height: 200 }],
  }),
  getUserMessageWithImagesMock({
    id: 'msg-own-small',
    text: 'Small logo for the company record',
    images: [{ filename: 'small.png', width: 48, height: 48 }],
  }),
  getUserMessageWithImagesMock({
    id: 'msg-own-two-images',
    text: 'Two',
    images: [
      { filename: 'first.png', width: 1440, height: 900 },
      { filename: 'second.png', width: 390, height: 844 },
    ],
  }),
];

const mockTeammateMessageWithImage = getUserMessageWithImagesMock({
  id: 'msg-teammate-landscape',
  text: 'Reply',
  images: [{ filename: 'teammate-landscape.png', width: 1600, height: 200 }],
  senderWorkspaceMemberId: mockTeammate.id,
});

const mockMessagesWithImages = [
  ...mockOwnMessagesWithImages,
  mockTeammateMessageWithImage,
];

export const MessagesWithImages: Story = {
  parameters: {
    isInboxEnabled: true,
    messages: mockMessagesWithImages,
  },
  render: () => (
    <StyledConversationContainer>
      {mockMessagesWithImages.map((message) => (
        <AiChatMessage key={message.id} messageId={message.id} />
      ))}
    </StyledConversationContainer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    for (const [text, lastImageName, lastImageRole] of [
      ['Portrait screenshot from the mobile app', 'portrait.png', 'img'],
      ['Landscape', 'landscape.png', 'img'],
      ['Small logo for the company record', 'small.png', 'img'],
      ['Two', 'second.png', 'button'],
    ]) {
      const image = await canvas.findByRole(lastImageRole, {
        name: lastImageName,
      });

      await expect(image).toBeVisible();

      const textElement = canvas.getByText(text);
      const messageRow = textElement.closest<HTMLElement>(
        '[data-inbox-message-id]',
      );
      const times = isDefined(messageRow)
        ? within(messageRow).queryAllByRole('time')
        : [];
      const ownContentRightEdgeInPx = Math.max(
        textElement.getBoundingClientRect().right,
        ...times.map((time) => time.getBoundingClientRect().right),
      );
      const ownContentToImageRightEdgeGapInPx =
        image.getBoundingClientRect().right - ownContentRightEdgeInPx;

      await expect(ownContentToImageRightEdgeGapInPx).toBeGreaterThanOrEqual(0);
      await expect(ownContentToImageRightEdgeGapInPx).toBeLessThan(16);
    }

    const teammateImage = await canvas.findByRole('img', {
      name: 'teammate-landscape.png',
    });
    const teammateImageToTextLeftEdgeGapInPx =
      canvas.getByText('Reply').getBoundingClientRect().left -
      teammateImage.getBoundingClientRect().left;

    await expect(teammateImageToTextLeftEdgeGapInPx).toBeGreaterThanOrEqual(0);
    await expect(teammateImageToTextLeftEdgeGapInPx).toBeLessThan(16);
  },
};
