import { act, render } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';

import { AI_CHAT_SURFACE } from '@/ai-chat/constants/AiChatSurface';
import { AiChatInstanceContext } from '@/ai-chat/contexts/AiChatInstanceContext';
import { AiChatSurfaceContext } from '@/ai-chat/contexts/AiChatSurfaceContext';
import { AiChatInstanceEffect } from '@/ai-chat/instance/components/AiChatInstanceEffect';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { type AiChatSurface } from '@/ai-chat/types/AiChatSurface';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

const updateAiChatThreadInboxState = jest.fn();

jest.mock('@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState', () => ({
  useUpdateAiChatThreadInboxState: () => ({ updateAiChatThreadInboxState }),
}));

jest.mock('@/ai-chat/instance/hooks/useListenToAiChatThreadEvents', () => ({
  useListenToAiChatThreadEvents: jest.fn(),
}));

jest.mock(
  '@/ai-chat/workspace-setup/hooks/useProcessWorkspaceSetupCompletion',
  () => ({
    useProcessWorkspaceSetupCompletion: () => ({
      processWorkspaceSetupCompletion: jest.fn(),
    }),
  }),
);

const THREAD_ID = '20202020-0000-4000-8000-0000000000aa';
const MEMBER_ID = '20202020-0000-4000-8000-0000000000bb';
const LAST_ACTIVITY_AT = '2026-10-01T10:00:00.000Z';

const openThenLeaveChat = async (surface: AiChatSurface) => {
  const { unmount } = render(
    <JotaiProvider store={jotaiStore}>
      <AiChatSurfaceContext.Provider value={surface}>
        <AiChatInstanceContext.Provider
          value={{
            instanceId: 'instance',
            threadId: THREAD_ID,
            onThreadChange: jest.fn(),
          }}
        >
          <AiChatInstanceEffect />
        </AiChatInstanceContext.Provider>
      </AiChatSurfaceContext.Provider>
    </JotaiProvider>,
  );

  unmount();
  await act(async () => {});
};

describe('AiChatInstanceEffect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      id: MEMBER_ID,
    } as never);
    jotaiStore.set(recordStoreFamilyState.atomFamily(THREAD_ID), {
      __typename: 'AgentChatThread',
      id: THREAD_ID,
      deletedAt: null,
      lastActivityAt: LAST_ACTIVITY_AT,
      lastMessageSenderWorkspaceMemberId: null,
      workspaceMemberId: MEMBER_ID,
      assigneeId: null,
      pendingQuestionMessageId: null,
    });
    jotaiStore.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: {
        [THREAD_ID]: {
          __typename: 'AgentChatThreadParticipant',
          id: 'participant',
          threadId: THREAD_ID,
          lastReadAt: LAST_ACTIVITY_AT,
          archivedAt: null,
          snoozedUntil: null,
          isSubscribed: true,
          lastMentionedAt: null,
          mentionsResolvedAt: null,
          updatedAt: LAST_ACTIVITY_AT,
        },
      },
    });
  });

  it('files a settled chat when the member leaves it in the side panel', async () => {
    await openThenLeaveChat(AI_CHAT_SURFACE.SIDE_PANEL);

    expect(updateAiChatThreadInboxState).toHaveBeenCalledWith({
      threadIds: [THREAD_ID],
      action: AgentChatInboxAction.ARCHIVE,
    });
  });

  it('keeps a settled chat in the inbox when the member leaves its page', async () => {
    await openThenLeaveChat(AI_CHAT_SURFACE.PAGE);

    expect(updateAiChatThreadInboxState).not.toHaveBeenCalled();
  });
});
