import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { type MockedResponse } from '@apollo/client/testing';
import { useApolloClient } from '@apollo/client/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, renderHook } from '@testing-library/react';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import {
  AGENT_CHAT_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
  AGENT_CHAT_ASSISTANT_NAME,
  AgentChatThreadConversationType,
  type ExtendedUIMessage,
} from 'twenty-shared/ai';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { serializeJsonContentAsAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializeJsonContentAsAdvancedTextEditorDocument';
import { serializePlainTextAsAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializePlainTextAsAdvancedTextEditorDocument';
import { AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS } from '@/ai-chat/composer/constants/AiChatNewThreadDefaultRecipients';
import { AI_CHAT_RESTORE_EDITOR_CONTENT_EVENT_NAME } from '@/ai-chat/composer/constants/AiChatRestoreEditorContentEventName';
import { useAiChat } from '@/ai-chat/composer/hooks/useAiChat';
import { useSendAiChatMessage } from '@/ai-chat/composer/hooks/useSendAiChatMessage';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { aiChatComposerQuotedMessageIdFamilyState } from '@/ai-chat/states/composer/aiChatComposerQuotedMessageIdFamilyState';
import { aiChatComposerDraftsState } from '@/ai-chat/states/composer/aiChatComposerDraftsState';
import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatThreadReplyIsSendingFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyIsSendingFamilyState';
import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { aiChatIsAssistantReplyPendingFamilySelector } from '@/ai-chat/messages/states/selectors/aiChatIsAssistantReplyPendingFamilySelector';
import { type AiChatNewThreadRecipients } from '@/ai-chat/composer/types/AiChatNewThreadRecipients';
import { aiChatComposerLocalFilesFamilyState } from '@/ai-chat/composer/states/aiChatComposerLocalFilesFamilyState';
import { aiChatComposerAttachmentsFamilyState } from '@/ai-chat/composer/states/aiChatComposerAttachmentsFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { aiModelsState } from '@/client-config/states/aiModelsState';
import { serializeMentionTagAsAdvancedTextEditorDocument } from '@/mention/utils/serializeMentionTagAsAdvancedTextEditorDocument';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  FeatureFlagKey,
  OpenDirectMessageDocument,
  PermissionFlagType,
  SendChatMessageDocument,
} from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import {
  mockCurrentWorkspace,
  mockedUserData,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const attachChatThreadToRecord = jest.fn();
const sentShouldAssistantReply = jest.fn();
const sentChannelId = jest.fn();
const sentMessageVariables = jest.fn();

jest.mock('@/ai-chat/threads/hooks/useAttachAiChatThreadToRecord', () => ({
  useAttachAiChatThreadToRecord: () => ({ attachChatThreadToRecord }),
}));

const loadAiChatThread = jest.fn(async (threadId: string) => ({
  id: threadId,
}));

jest.mock('@/ai-chat/threads/hooks/useLoadAiChatThread', () => ({
  useLoadAiChatThread: () => ({ loadAiChatThread }),
}));

const DRAFTS_STORAGE_KEY = 'ai/agentChatDraftsByThreadIdState';
const THREAD_ID = '20202020-0000-4000-8000-0000000000aa';
const DIRECT_MESSAGE_THREAD_ID = '20202020-0000-4000-8000-0000000000df';
const CHANNEL_ID = '20202020-0000-4000-8000-0000000000cc';
const RECIPIENT_ID = '20202020-0000-4000-8000-0000000000bb';
const FORMER_MEMBER_ID = '20202020-0000-4000-8000-0000000000ee';
const EXISTING_THREAD_ID = '20202020-0000-4000-8000-0000000000dd';
const COMPANY_TARGET = {
  objectNameSingular: 'company',
  recordId: '20202020-0000-4000-8000-000000000002',
};
const DRAFT_STARTED_FROM_COMPANY =
  serializeMentionTagAsAdvancedTextEditorDocument({
    ...COMPANY_TARGET,
    label: 'Acme',
    isConversationTarget: true,
  });
const DRAFT_MENTIONING_COMPANY =
  serializeMentionTagAsAdvancedTextEditorDocument({
    ...COMPANY_TARGET,
    label: 'Acme',
  });

const BRIEF_ATTACHMENT = {
  type: 'file' as const,
  fileId: 'file-id',
  filename: 'brief.pdf',
  mediaType: 'application/pdf',
  url: 'https://example.com/brief.pdf',
};

type SendChatMessageOutcome = 'sent' | 'replying' | 'failed';

const buildSendChatMessageMock = (
  outcome: SendChatMessageOutcome,
): MockedResponse => ({
  request: {
    query: SendChatMessageDocument,
    variables: (variables) => {
      sentShouldAssistantReply(variables.shouldAssistantReply);
      sentChannelId(variables.channelId);
      sentMessageVariables(variables);

      return true;
    },
  },
  ...(outcome === 'failed'
    ? { error: new Error('Network error') }
    : {
        result: {
          data: {
            sendChatMessage: {
              messageId: 'message-id',
              queued: false,
              streamId: outcome === 'replying' ? 'stream-id' : null,
            },
          },
        },
      }),
});

const PENDING_APPROVAL_PROPOSAL = {
  toolName: 'update_record',
  toolLabel: 'Update Record',
  summary: 'Rename SAS',
  arguments: { name: 'SAS Group' },
  template: 'generic' as const,
};

const buildPendingApprovalMessage = ({
  messageId,
  toolCallId,
}: {
  messageId: string;
  toolCallId: string;
}): ExtendedUIMessage => ({
  id: messageId,
  role: 'assistant',
  parts: [
    {
      type: 'tool-propose_tool_call',
      toolCallId,
      state: 'output-available',
      input: {
        toolName: PENDING_APPROVAL_PROPOSAL.toolName,
        arguments: PENDING_APPROVAL_PROPOSAL.arguments,
        summary: PENDING_APPROVAL_PROPOSAL.summary,
      },
      output: {
        success: true,
        result: { status: 'pending', proposal: PENDING_APPROVAL_PROPOSAL },
      },
    },
  ],
});

const OPEN_DIRECT_MESSAGE_MOCK: MockedResponse = {
  request: {
    query: OpenDirectMessageDocument,
    variables: { workspaceMemberId: RECIPIENT_ID },
  },
  result: { data: { openDirectMessage: DIRECT_MESSAGE_THREAD_ID } },
};

const readPersistedDrafts = () =>
  JSON.parse(localStorage.getItem(DRAFTS_STORAGE_KEY) ?? '{}');

const SelectedAiChatTestThreadContext = createContext<{
  currentAiChatThread: string | null;
  selectThread: (threadId: string) => void;
}>({ currentAiChatThread: null, selectThread: () => {} });

const SelectableAiChatTestInstance = ({
  initialThreadId,
  children,
}: {
  initialThreadId: string | null;
  children: ReactNode;
}) => {
  const [currentAiChatThread, setCurrentAiChatThread] =
    useState(initialThreadId);

  return (
    <SelectedAiChatTestThreadContext.Provider
      value={{ currentAiChatThread, selectThread: setCurrentAiChatThread }}
    >
      <AiChatTestInstance
        threadId={currentAiChatThread ?? undefined}
        onThreadChange={setCurrentAiChatThread}
      >
        {children}
      </AiChatTestInstance>
    </SelectedAiChatTestThreadContext.Provider>
  );
};

const renderAiChat = ({
  persistedDrafts,
  sendChatMessageOutcomes,
  hasAiModels = true,
  isAiChatInboxEnabled = false,
  isDirectMessageIdentityEnabled = false,
  isDirectMessage = false,
  newThreadChannelId = null,
  newThreadRecipients = AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS,
  currentThreadId = null,
  objectMetadataItems,
}: {
  persistedDrafts: Record<string, string>;
  sendChatMessageOutcomes: SendChatMessageOutcome[];
  hasAiModels?: boolean;
  isAiChatInboxEnabled?: boolean;
  isDirectMessageIdentityEnabled?: boolean;
  isDirectMessage?: boolean;
  newThreadChannelId?: string | null;
  newThreadRecipients?: AiChatNewThreadRecipients;
  currentThreadId?: string | null;
  objectMetadataItems?: EnrichedObjectMetadataItem[];
}) => {
  const MetadataAndApolloMocksWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [
      ...sendChatMessageOutcomes.map(buildSendChatMessageMock),
      OPEN_DIRECT_MESSAGE_MOCK,
    ],
    objectMetadataItems,
    onInitializeJotaiStore: (store) => {
      store.set(
        aiModelsState.atom,
        hasAiModels ? [{ modelId: 'model', label: 'Model' }] : [],
      );
      store.set(newAiChatThreadIdState.atom, THREAD_ID);
      store.set(currentUserWorkspaceState.atom, {
        ...mockedUserData.currentUserWorkspace,
        permissionFlags: [PermissionFlagType.AI],
      });
      store.set(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(THREAD_ID),
        {
          ...newThreadRecipients,
          channelId: newThreadChannelId,
        },
      );
      store.set(currentWorkspaceMembersState.atom, [
        { ...mockedWorkspaceMemberData, id: RECIPIENT_ID },
      ]);
      if (isDirectMessage) {
        store.set(recordStoreFamilyState.atomFamily(DIRECT_MESSAGE_THREAD_ID), {
          id: DIRECT_MESSAGE_THREAD_ID,
          __typename: 'AgentChatThread',
          conversationType: AgentChatThreadConversationType.DIRECT_MESSAGE,
        });
      }
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [
          ...mockCurrentWorkspace.featureFlags,
          {
            key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
            value: isAiChatInboxEnabled,
          },
          {
            key: FeatureFlagKey.IS_AGENT_CHAT_DIRECT_MESSAGE_IDENTITY_ENABLED,
            value: isDirectMessageIdentityEnabled,
          },
        ],
      });
    },
  });

  localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(persistedDrafts));

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <MetadataAndApolloMocksWrapper>
      <I18nProvider i18n={i18n}>
        <MemoryRouter>
          <SelectableAiChatTestInstance
            initialThreadId={
              isDirectMessage ? DIRECT_MESSAGE_THREAD_ID : currentThreadId
            }
          >
            {children}
          </SelectableAiChatTestInstance>
        </MemoryRouter>
      </I18nProvider>
    </MetadataAndApolloMocksWrapper>
  );

  return renderHook(
    () => {
      useAtomStateValue(aiChatComposerDraftsState);

      return {
        ...useAiChat(),
        ...useSendAiChatMessage(),
        apolloClient: useApolloClient(),
        ...useContext(SelectedAiChatTestThreadContext),
        newAiChatThreadId: useAtomStateValue(newAiChatThreadIdState),
      };
    },
    { wrapper: Wrapper },
  ).result;
};

const holdNextMutation = (apolloClient: ReturnType<typeof useApolloClient>) => {
  let releaseMutation = () => {};
  const mutationGate = new Promise<void>((resolve) => {
    releaseMutation = resolve;
  });
  const originalMutate = apolloClient.mutate.bind(apolloClient);

  jest.spyOn(apolloClient, 'mutate').mockImplementationOnce(async (options) => {
    await mutationGate;

    return originalMutate(options);
  });

  return releaseMutation;
};

const send = async (result: {
  current: Pick<ReturnType<typeof useAiChat>, 'handleSendMessage'>;
}) => {
  await act(async () => {
    await result.current.handleSendMessage();
  });
};

describe('useSendAiChatMessage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('files a chat started from a record under it once its message is sent', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: DRAFT_STARTED_FROM_COMPANY,
      },
      sendChatMessageOutcomes: ['sent'],
    });

    await send(result);

    expect(attachChatThreadToRecord).toHaveBeenCalledTimes(1);
    expect(attachChatThreadToRecord).toHaveBeenCalledWith({
      threadId: THREAD_ID,
      ...COMPANY_TARGET,
    });
    expect(readPersistedDrafts()).toEqual({ [THREAD_ID]: '' });
  });

  it('keeps the new chat and its first message id until that message is sent', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['failed', 'sent'],
    });

    await send(result);

    expect(result.current.currentAiChatThread).toBe(THREAD_ID);
    expect(result.current.newAiChatThreadId).toBe(THREAD_ID);

    await send(result);

    expect(result.current.currentAiChatThread).toBe(THREAD_ID);
    expect(result.current.newAiChatThreadId).not.toBe(THREAD_ID);
    expect(sentMessageVariables).toHaveBeenCalledTimes(2);
    expect(sentMessageVariables.mock.calls[1][0].messageId).toBe(
      sentMessageVariables.mock.calls[0][0].messageId,
    );
  });

  it('finishes sending while recipient verification is still pending', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      },
      objectMetadataItems: [
        getMockObjectMetadataItemOrThrow('company'),
        {
          ...getMockObjectMetadataItemOrThrow('note'),
          nameSingular: StandardObjectNameSingular.AgentChatThread,
          namePlural: 'inboxThreads',
        },
      ],
    });

    const query = jest
      .spyOn(result.current.apolloClient, 'query')
      .mockReturnValueOnce(new Promise<never>(() => {}));

    await send(result);

    expect(query).toHaveBeenCalledTimes(1);
    expect(readPersistedDrafts()).toEqual({ [THREAD_ID]: '' });
    expect(result.current.newAiChatThreadId).not.toBe(THREAD_ID);
    expect(
      jotaiStore.get(
        aiChatThreadReplyIsSendingFamilyState.atomFamily({
          threadId: THREAD_ID,
        }),
      ),
    ).toBe(false);
  });

  it('files the chat when the retry of a failed first send goes through', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: DRAFT_STARTED_FROM_COMPANY,
      },
      sendChatMessageOutcomes: ['failed', 'sent'],
    });

    await send(result);

    expect(attachChatThreadToRecord).not.toHaveBeenCalled();
    expect(readPersistedDrafts()[THREAD_ID]).toEqual(
      DRAFT_STARTED_FROM_COMPANY,
    );

    await send(result);

    expect(attachChatThreadToRecord).toHaveBeenCalledWith({
      threadId: THREAD_ID,
      ...COMPANY_TARGET,
    });
  });

  it('gives a first message edited after a failed send a new id', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['failed', 'sent'],
    });

    await send(result);

    act(() => {
      jotaiStore.set(aiChatComposerDraftsState.atom, (drafts) => ({
        ...drafts,
        [THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('Hello again'),
      }));
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(2);
    expect(sentMessageVariables.mock.calls[1][0].messageId).not.toBe(
      sentMessageVariables.mock.calls[0][0].messageId,
    );
  });

  it('keeps the first message id when the draft is saved differently but sends the same text', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['failed', 'sent'],
    });

    await send(result);

    act(() => {
      jotaiStore.set(aiChatComposerDraftsState.atom, (drafts) => ({
        ...drafts,
        [THREAD_ID]: serializeJsonContentAsAdvancedTextEditorDocument({
          type: 'doc',
          content: [
            { type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] },
            { type: 'paragraph' },
          ],
        }),
      }));
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(2);
    expect(sentMessageVariables.mock.calls[1][0].messageId).toBe(
      sentMessageVariables.mock.calls[0][0].messageId,
    );
  });

  it('does not file a chat under a record it only mentions', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: DRAFT_MENTIONING_COMPANY,
      },
      sendChatMessageOutcomes: ['sent'],
    });

    await send(result);

    expect(attachChatThreadToRecord).not.toHaveBeenCalled();
  });

  it('keeps the composer while attachments upload and clears it on send', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
    });
    const restoreEditorContent = jest.fn();

    window.addEventListener(
      AI_CHAT_RESTORE_EDITOR_CONTENT_EVENT_NAME,
      restoreEditorContent,
    );
    jotaiStore.set(
      aiChatComposerLocalFilesFamilyState.atomFamily({
        threadId: THREAD_ID,
      }),
      [
        {
          id: 'brief',
          file: new File(['brief'], 'brief.pdf'),
          status: 'uploading',
        },
      ],
    );

    await send(result);

    expect(restoreEditorContent).not.toHaveBeenCalled();

    jotaiStore.set(
      aiChatComposerLocalFilesFamilyState.atomFamily({
        threadId: THREAD_ID,
      }),
      [],
    );

    await send(result);

    expect(restoreEditorContent).toHaveBeenCalledWith(
      expect.objectContaining({ detail: { threadId: THREAD_ID, content: '' } }),
    );

    window.removeEventListener(
      AI_CHAT_RESTORE_EDITOR_CONTENT_EVENT_NAME,
      restoreEditorContent,
    );
  });

  it('sends without asking for a reply in the inbox when no AI is configured', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      hasAiModels: false,
      isAiChatInboxEnabled: true,
    });

    await send(result);

    expect(sentShouldAssistantReply).toHaveBeenCalledTimes(1);
    expect(sentShouldAssistantReply).toHaveBeenCalledWith(false);
    expect(readPersistedDrafts()).toEqual({ [THREAD_ID]: '' });
  });

  it('sends with the application token when an application sends the message', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
    });
    const mutate = jest.spyOn(result.current.apolloClient, 'mutate');

    await act(async () => {
      await result.current.sendAiChatMessage({
        threadId: THREAD_ID,
        onThreadChange: jest.fn(),
        senderApplicationAccessToken: 'application-access-token',
      });
    });

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        context: {
          headers: { Authorization: 'Bearer application-access-token' },
        },
      }),
    );
  });

  it('requests an assistant reply for a Marcel mention in a direct message', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [DIRECT_MESSAGE_THREAD_ID]:
          serializeMentionTagAsAdvancedTextEditorDocument({
            recordId: AGENT_CHAT_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
            objectNameSingular:
              AGENT_CHAT_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
            label: AGENT_CHAT_ASSISTANT_NAME,
            shouldAddAsParticipant: false,
          }),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      isDirectMessage: true,
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(1);
    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        threadId: DIRECT_MESSAGE_THREAD_ID,
        isAssistantMentioned: true,
        shouldAssistantReply: true,
      }),
    );
    expect(attachChatThreadToRecord).not.toHaveBeenCalled();
  });

  it('does not send without AI outside the inbox', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      hasAiModels: false,
    });

    await send(result);

    expect(sentShouldAssistantReply).not.toHaveBeenCalled();
  });

  it('creates an inbox chat with Marcel selected by default', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(1);
    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        channelId: null,
        isAssistantParticipant: true,
        isAssistantMentioned: false,
        recipientWorkspaceMemberIds: [],
      }),
    );
  });

  it('sends only selected workspace members without mentioning them, then clears them', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID, FORMER_MEMBER_ID],
      },
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(1);
    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        channelId: null,
        isAssistantParticipant: false,
        isAssistantMentioned: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
        shouldAssistantReply: true,
      }),
    );
    expect(sentMessageVariables.mock.lastCall?.[0]).not.toHaveProperty(
      'mentionedWorkspaceMemberIds',
    );
    expect(
      jotaiStore.get(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(THREAD_ID),
      ),
    ).toEqual(AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS);
  });

  it('keeps the draft without sending when Marcel is removed and no recipients remain', async () => {
    const draft = serializePlainTextAsAdvancedTextEditorDocument('Hello');
    const recipients = {
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: [],
    };
    const result = renderAiChat({
      persistedDrafts: { [THREAD_ID]: draft },
      sendChatMessageOutcomes: [],
      isAiChatInboxEnabled: true,
      newThreadRecipients: recipients,
    });
    const mutate = jest.spyOn(result.current.apolloClient, 'mutate');

    await send(result);

    expect(mutate).not.toHaveBeenCalled();
    expect(readPersistedDrafts()).toEqual({ [THREAD_ID]: draft });
    expect(result.current.newAiChatThreadId).toBe(THREAD_ID);
    expect(
      jotaiStore.get(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(THREAD_ID),
      ),
    ).toEqual(recipients);
  });

  it('sends a new chat to one person in their direct message and keeps its draft', async () => {
    const directMessageDraft =
      serializePlainTextAsAdvancedTextEditorDocument('Unsent');
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
        [DIRECT_MESSAGE_THREAD_ID]: directMessageDraft,
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      isDirectMessageIdentityEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      },
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(1);
    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        threadId: DIRECT_MESSAGE_THREAD_ID,
        text: 'Hello',
        browsingContext: null,
      }),
    );
    expect(sentMessageVariables.mock.lastCall?.[0]).not.toHaveProperty(
      'recipientWorkspaceMemberIds',
    );
    expect(result.current.currentAiChatThread).toBe(DIRECT_MESSAGE_THREAD_ID);
    expect(readPersistedDrafts()).toEqual({
      [THREAD_ID]: '',
      [DIRECT_MESSAGE_THREAD_ID]: directMessageDraft,
    });
    expect(
      jotaiStore.get(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(THREAD_ID),
      ),
    ).toEqual(AI_CHAT_NEW_THREAD_DEFAULT_RECIPIENTS);
  });

  it('keeps a new chat edited while its direct message opens', async () => {
    const laterEdit = serializePlainTextAsAdvancedTextEditorDocument('Later');
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      isDirectMessageIdentityEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      },
    });
    const releaseOpenDirectMessage = holdNextMutation(
      result.current.apolloClient,
    );

    let pendingSend: Promise<void> | undefined;

    await act(async () => {
      pendingSend = result.current.handleSendMessage();
    });

    act(() => {
      jotaiStore.set(aiChatComposerDraftsState.atom, (drafts) => ({
        ...drafts,
        [THREAD_ID]: laterEdit,
      }));
    });
    releaseOpenDirectMessage();

    await act(async () => {
      await pendingSend;
    });

    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        threadId: DIRECT_MESSAGE_THREAD_ID,
        text: 'Hello',
      }),
    );
    expect(readPersistedDrafts()[THREAD_ID]).toBe(laterEdit);
    expect(
      jotaiStore.get(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(THREAD_ID),
      ),
    ).toEqual({
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: [RECIPIENT_ID],
    });
  });

  it('stays on the chat opened while the direct message opens', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['failed'],
      isAiChatInboxEnabled: true,
      isDirectMessageIdentityEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      },
    });
    const restoreEditorContent = jest.fn();
    const releaseOpenDirectMessage = holdNextMutation(
      result.current.apolloClient,
    );

    window.addEventListener(
      AI_CHAT_RESTORE_EDITOR_CONTENT_EVENT_NAME,
      restoreEditorContent,
    );

    let pendingSend: Promise<void> | undefined;

    await act(async () => {
      pendingSend = result.current.handleSendMessage();
    });

    act(() => {
      result.current.selectThread(EXISTING_THREAD_ID);
    });
    releaseOpenDirectMessage();

    await act(async () => {
      await pendingSend;
    });

    window.removeEventListener(
      AI_CHAT_RESTORE_EDITOR_CONTENT_EVENT_NAME,
      restoreEditorContent,
    );

    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({ threadId: DIRECT_MESSAGE_THREAD_ID }),
    );
    expect(result.current.currentAiChatThread).toBe(EXISTING_THREAD_ID);
    expect(restoreEditorContent).not.toHaveBeenCalledWith(
      expect.objectContaining({
        detail: expect.objectContaining({ threadId: EXISTING_THREAD_ID }),
      }),
    );
    expect(readPersistedDrafts()[DIRECT_MESSAGE_THREAD_ID]).toContain('Hello');
  });

  it('sends attachments in a direct message', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [DIRECT_MESSAGE_THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('See attached'),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      isDirectMessage: true,
    });
    const attachmentsAtom = aiChatComposerAttachmentsFamilyState.atomFamily({
      threadId: DIRECT_MESSAGE_THREAD_ID,
    });

    jotaiStore.set(attachmentsAtom, [BRIEF_ATTACHMENT]);

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        threadId: DIRECT_MESSAGE_THREAD_ID,
        fileAttachments: [{ id: 'file-id', filename: 'brief.pdf' }],
      }),
    );
    expect(jotaiStore.get(attachmentsAtom)).toEqual([]);
  });

  it('sends the attachments of a new chat to one person in the direct message it opens, leaving files staged there', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      isDirectMessageIdentityEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      },
    });
    const newChatAttachmentsAtom =
      aiChatComposerAttachmentsFamilyState.atomFamily({ threadId: THREAD_ID });
    const directMessageAttachmentsAtom =
      aiChatComposerAttachmentsFamilyState.atomFamily({
        threadId: DIRECT_MESSAGE_THREAD_ID,
      });
    const stagedAttachment = {
      ...BRIEF_ATTACHMENT,
      fileId: 'staged-file-id',
      filename: 'staged.pdf',
    };

    jotaiStore.set(newChatAttachmentsAtom, [BRIEF_ATTACHMENT]);
    jotaiStore.set(directMessageAttachmentsAtom, [stagedAttachment]);

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        threadId: DIRECT_MESSAGE_THREAD_ID,
        fileAttachments: [{ id: 'file-id', filename: 'brief.pdf' }],
      }),
    );
    expect(jotaiStore.get(newChatAttachmentsAtom)).toEqual([]);
    expect(jotaiStore.get(directMessageAttachmentsAtom)).toEqual([
      stagedAttachment,
    ]);
  });

  it('keeps a new chat to one person as a draft while its attachments upload', async () => {
    const draft = serializePlainTextAsAdvancedTextEditorDocument('Hello');
    const result = renderAiChat({
      persistedDrafts: { [THREAD_ID]: draft },
      sendChatMessageOutcomes: [],
      isAiChatInboxEnabled: true,
      isDirectMessageIdentityEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      },
    });
    const mutate = jest.spyOn(result.current.apolloClient, 'mutate');
    const localFilesAtom = aiChatComposerLocalFilesFamilyState.atomFamily({
      threadId: THREAD_ID,
    });

    jotaiStore.set(localFilesAtom, [
      {
        id: 'brief',
        file: new File(['brief'], 'brief.pdf'),
        status: 'uploading',
      },
    ]);

    await send(result);

    jotaiStore.set(localFilesAtom, []);

    expect(mutate).not.toHaveBeenCalled();
    expect(readPersistedDrafts()).toEqual({ [THREAD_ID]: draft });
    expect(result.current.currentAiChatThread).toBeNull();
  });

  it('sends a typed Marcel mention independently of recipient selection', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializeMentionTagAsAdvancedTextEditorDocument({
          objectNameSingular: AGENT_CHAT_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
          recordId: AGENT_CHAT_ASSISTANT_MENTION_OBJECT_NAME_SINGULAR,
          label: 'Marcel',
        }),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [],
      },
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(1);
    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        channelId: null,
        isAssistantParticipant: false,
        isAssistantMentioned: true,
      }),
    );
  });

  it('sends a participant mention when the recipient bar is empty', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializeMentionTagAsAdvancedTextEditorDocument({
          objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
          recordId: RECIPIENT_ID,
          label: 'Jane',
          shouldAddAsParticipant: true,
        }),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [],
      },
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(1);
    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        channelId: null,
        isAssistantParticipant: false,
        isAssistantMentioned: false,
        mentionedWorkspaceMemberIds: [RECIPIENT_ID],
      }),
    );
  });

  it('preserves recipients after failure and uses later edits on retry', async () => {
    const recipients = {
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: [RECIPIENT_ID],
    };
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['failed', 'sent'],
      isAiChatInboxEnabled: true,
      newThreadRecipients: recipients,
    });

    await send(result);

    expect(result.current.newAiChatThreadId).toBe(THREAD_ID);
    expect(
      jotaiStore.get(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(THREAD_ID),
      ),
    ).toEqual(recipients);
    expect(readPersistedDrafts()[THREAD_ID]).toContain('Hello');

    jotaiStore.set(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(THREAD_ID),
      {
        channelId: null,
        isAssistantParticipant: true,
        recipientWorkspaceMemberIds: [],
      },
    );

    await send(result);

    expect(sentMessageVariables).toHaveBeenLastCalledWith(
      expect.objectContaining({
        channelId: null,
        isAssistantParticipant: true,
        recipientWorkspaceMemberIds: [],
      }),
    );
  });

  it('keeps the quote after a failed send so the retry still sends it', async () => {
    const quotedMessageIdAtom =
      aiChatComposerQuotedMessageIdFamilyState.atomFamily({
        threadId: THREAD_ID,
      });
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Yes'),
      },
      sendChatMessageOutcomes: ['failed', 'sent'],
      isAiChatInboxEnabled: true,
    });
    jotaiStore.set(
      aiChatThreadDisplayedMessagesFamilyState.atomFamily({
        threadId: THREAD_ID,
      }),
      [
        {
          id: 'quoted-message',
          role: 'user',
          parts: [{ type: 'text', text: 'Can you take Stripe?' }],
        },
      ],
    );
    jotaiStore.set(quotedMessageIdAtom, 'quoted-message');

    await send(result);

    expect(jotaiStore.get(quotedMessageIdAtom)).toBe('quoted-message');

    await send(result);

    expect(sentMessageVariables.mock.calls[1][0].text).toBe(
      sentMessageVariables.mock.calls[0][0].text,
    );
    expect(sentMessageVariables.mock.calls[1][0].text).toContain(
      'Can you take Stripe?',
    );
    expect(sentMessageVariables.mock.calls[1][0].quotedMessageId).toBe(
      'quoted-message',
    );
    expect(jotaiStore.get(quotedMessageIdAtom)).toBeNull();
  });

  it('tells the server which assistant message a reply quotes', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('Do the same for Q4'),
      },
      sendChatMessageOutcomes: ['replying'],
      isAiChatInboxEnabled: true,
    });
    jotaiStore.set(
      aiChatThreadDisplayedMessagesFamilyState.atomFamily({
        threadId: THREAD_ID,
      }),
      [
        {
          id: 'assistant-message',
          role: 'assistant',
          parts: [{ type: 'text', text: 'Q3 revenue grew 12%.' }],
        },
      ],
    );
    jotaiStore.set(
      aiChatComposerQuotedMessageIdFamilyState.atomFamily({
        threadId: THREAD_ID,
      }),
      'assistant-message',
    );

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(1);
    expect(sentMessageVariables).toHaveBeenLastCalledWith(
      expect.objectContaining({
        quotedMessageId: 'assistant-message',
        text: expect.stringContaining('Q3 revenue grew 12%.'),
      }),
    );
  });

  it('keeps a quote picked while a failed send was in flight', async () => {
    const quotedMessageIdAtom =
      aiChatComposerQuotedMessageIdFamilyState.atomFamily({
        threadId: EXISTING_THREAD_ID,
      });
    const result = renderAiChat({
      persistedDrafts: {
        [EXISTING_THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('Yes'),
      },
      sendChatMessageOutcomes: ['failed'],
      currentThreadId: EXISTING_THREAD_ID,
      isAiChatInboxEnabled: true,
    });
    jotaiStore.set(
      aiChatThreadDisplayedMessagesFamilyState.atomFamily({
        threadId: EXISTING_THREAD_ID,
      }),
      [
        {
          id: 'first-quoted-message',
          role: 'user',
          parts: [{ type: 'text', text: 'Can you take Stripe?' }],
        },
        {
          id: 'second-quoted-message',
          role: 'user',
          parts: [{ type: 'text', text: 'And Acme?' }],
        },
      ],
    );
    jotaiStore.set(quotedMessageIdAtom, 'first-quoted-message');
    const releaseSend = holdNextMutation(result.current.apolloClient);

    let pendingSend: Promise<void> | undefined;

    await act(async () => {
      pendingSend = result.current.handleSendMessage();
    });
    act(() => {
      jotaiStore.set(quotedMessageIdAtom, 'second-quoted-message');
    });

    releaseSend();

    await act(async () => {
      await pendingSend;
    });

    expect(jotaiStore.get(quotedMessageIdAtom)).toBe('second-quoted-message');
  });

  it('keeps recipient editing locked until the send settles and unlocks a retry', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['failed', 'sent'],
      isAiChatInboxEnabled: true,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      },
    });
    const releaseMutation = holdNextMutation(result.current.apolloClient);

    let pendingSend: Promise<void> | undefined;

    await act(async () => {
      pendingSend = result.current.handleSendMessage();
    });

    const isSendingMessageAtom =
      aiChatThreadReplyIsSendingFamilyState.atomFamily({
        threadId: THREAD_ID,
      });

    expect(jotaiStore.get(isSendingMessageAtom)).toBe(true);
    jotaiStore.set(
      aiChatThreadReplyStatusFamilyState.atomFamily({
        threadId: THREAD_ID,
      }),
      'idle',
    );
    expect(jotaiStore.get(isSendingMessageAtom)).toBe(true);
    releaseMutation();

    await act(async () => {
      await pendingSend;
    });

    expect(jotaiStore.get(isSendingMessageAtom)).toBe(false);
    expect(readPersistedDrafts()[THREAD_ID]).toContain('Hello');

    await send(result);

    expect(jotaiStore.get(isSendingMessageAtom)).toBe(false);
    expect(sentMessageVariables).toHaveBeenLastCalledWith(
      expect.objectContaining({
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      }),
    );
  });

  it('does not overwrite an existing chat with new-chat recipients', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [EXISTING_THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      currentThreadId: EXISTING_THREAD_ID,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [RECIPIENT_ID],
      },
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledTimes(1);
    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({
        threadId: EXISTING_THREAD_ID,
      }),
    );
    expect(sentMessageVariables.mock.lastCall?.[0]).not.toHaveProperty(
      'isAssistantParticipant',
    );
    expect(sentMessageVariables.mock.lastCall?.[0]).not.toHaveProperty(
      'recipientWorkspaceMemberIds',
    );
  });

  it('sends a follow-up in an existing chat while the previous send is pending', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [EXISTING_THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent', 'sent'],
      currentThreadId: EXISTING_THREAD_ID,
    });
    const releaseFirstSend = holdNextMutation(result.current.apolloClient);

    let firstSend: Promise<void> | undefined;

    await act(async () => {
      firstSend = result.current.handleSendMessage();
    });
    act(() => {
      jotaiStore.set(aiChatComposerDraftsState.atom, (drafts) => ({
        ...drafts,
        [EXISTING_THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('Follow-up'),
      }));
    });

    await send(result);

    expect(sentMessageVariables).toHaveBeenCalledWith(
      expect.objectContaining({ text: 'Follow-up' }),
    );

    releaseFirstSend();

    await act(async () => {
      await firstSend;
    });

    expect(sentMessageVariables).toHaveBeenCalledTimes(2);
  });

  it.each([
    {
      name: 'cancels a pending approval once the message starts a reply',
      outcome: 'replying' as const,
      status: 'skipped',
    },
    {
      name: 'keeps a pending approval when the message is not for the assistant',
      outcome: 'sent' as const,
      status: 'pending',
    },
  ])('$name', async ({ outcome, status }) => {
    const result = renderAiChat({
      persistedDrafts: {
        [EXISTING_THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('Never mind'),
      },
      sendChatMessageOutcomes: [outcome],
      currentThreadId: EXISTING_THREAD_ID,
    });
    const messagesAtom = aiChatThreadDisplayedMessagesFamilyState.atomFamily({
      threadId: EXISTING_THREAD_ID,
    });

    act(() => {
      jotaiStore.set(messagesAtom, [
        buildPendingApprovalMessage({
          messageId: 'assistant-message',
          toolCallId: 'approval-call',
        }),
      ]);
    });

    await send(result);

    expect(jotaiStore.get(messagesAtom)[0].parts[0]).toMatchObject({
      output: { result: { status, proposal: PENDING_APPROVAL_PROPOSAL } },
    });
  });

  it('keeps an approval the reply proposes while the message is still sending', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [EXISTING_THREAD_ID]:
          serializePlainTextAsAdvancedTextEditorDocument('Never mind'),
      },
      sendChatMessageOutcomes: ['replying'],
      currentThreadId: EXISTING_THREAD_ID,
    });
    const messagesAtom = aiChatThreadDisplayedMessagesFamilyState.atomFamily({
      threadId: EXISTING_THREAD_ID,
    });

    act(() => {
      jotaiStore.set(messagesAtom, [
        buildPendingApprovalMessage({
          messageId: 'assistant-message',
          toolCallId: 'approval-call',
        }),
      ]);
    });
    sentMessageVariables.mockImplementationOnce(() =>
      jotaiStore.set(messagesAtom, (messages) => [
        ...messages,
        buildPendingApprovalMessage({
          messageId: 'reply-message',
          toolCallId: 'reply-approval-call',
        }),
      ]),
    );

    await send(result);

    const messages = jotaiStore.get(messagesAtom);

    expect(messages[0].parts[0]).toMatchObject({
      output: { result: { status: 'skipped' } },
    });
    expect(messages.at(-1)?.parts[0]).toMatchObject({
      toolCallId: 'reply-approval-call',
      output: { result: { status: 'pending' } },
    });
  });

  it('files a new chat into the channel it was started in, then forgets that channel', async () => {
    const result = renderAiChat({
      persistedDrafts: {
        [THREAD_ID]: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      },
      sendChatMessageOutcomes: ['sent'],
      isAiChatInboxEnabled: true,
      newThreadChannelId: CHANNEL_ID,
      newThreadRecipients: {
        channelId: null,
        isAssistantParticipant: false,
        recipientWorkspaceMemberIds: [],
      },
    });

    await send(result);

    expect(sentChannelId).toHaveBeenCalledTimes(1);
    expect(sentChannelId).toHaveBeenCalledWith(CHANNEL_ID);
    expect(
      jotaiStore.get(
        aiChatComposerNewThreadRecipientsFamilyState.atomFamily(THREAD_ID),
      ).channelId,
    ).toBeNull();
    expect(readPersistedDrafts()).toEqual({ [THREAD_ID]: '' });
  });

  it.each([
    { outcome: 'sent' as const, isAssistantReplyPending: false },
    { outcome: 'replying' as const, isAssistantReplyPending: true },
  ])(
    'shows the assistant reply as pending only once the server starts one ($outcome)',
    async ({ outcome, isAssistantReplyPending }) => {
      const result = renderAiChat({
        persistedDrafts: {
          [EXISTING_THREAD_ID]:
            serializePlainTextAsAdvancedTextEditorDocument('Hello'),
        },
        sendChatMessageOutcomes: [outcome],
        currentThreadId: EXISTING_THREAD_ID,
      });
      const releaseMutation = holdNextMutation(result.current.apolloClient);
      const isAssistantReplyPendingAtom =
        aiChatIsAssistantReplyPendingFamilySelector.selectorFamily(
          EXISTING_THREAD_ID,
        );

      let pendingSend: Promise<void> | undefined;

      await act(async () => {
        pendingSend = result.current.handleSendMessage();
      });

      expect(jotaiStore.get(isAssistantReplyPendingAtom)).toBe(false);

      releaseMutation();

      await act(async () => {
        await pendingSend;
      });

      expect(jotaiStore.get(isAssistantReplyPendingAtom)).toBe(
        isAssistantReplyPending,
      );
    },
  );
});
