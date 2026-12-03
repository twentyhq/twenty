import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import {
  type AiChatThreadVisit,
  aiChatThreadViewVisitFamilyState,
} from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { aiChatFirstUnreadMessageIdFamilySelector } from '@/ai-chat/messages/states/selectors/aiChatFirstUnreadMessageIdFamilySelector';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const THREAD_ID = 'thread';
const ME = 'my-workspace-member-id';
const TEAMMATE = 'teammate-workspace-member-id';

const buildMessage = (
  id: string,
  role: 'user' | 'assistant',
  createdAt: string,
  senderWorkspaceMemberId?: string,
): ExtendedUIMessage => ({
  id,
  role,
  parts: [],
  metadata: { createdAt, senderWorkspaceMemberId },
});

const MESSAGES = [
  buildMessage('read', 'user', '2026-10-01T10:00:00.000Z', TEAMMATE),
  buildMessage('mine', 'user', '2026-10-01T10:05:00.000Z', ME),
  buildMessage('teammate', 'user', '2026-10-01T10:07:00.000Z', TEAMMATE),
  buildMessage('reply', 'assistant', '2026-10-01T10:08:00.000Z'),
];

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>{children}</JotaiProvider>
);

const getFirstUnreadMessageId = (
  visit: Omit<AiChatThreadVisit, 'isKeptUnread'>,
  messages = MESSAGES,
) => {
  jotaiStore.set(
    aiChatThreadViewVisitFamilyState.atomFamily({ threadId: visit.threadId }),
    {
      ...visit,
      isKeptUnread: false,
    },
  );
  jotaiStore.set(
    aiChatThreadDisplayedMessagesFamilyState.atomFamily({
      threadId: THREAD_ID,
    }),
    messages,
  );

  return renderHook(
    () =>
      useAtomFamilySelectorValue(
        aiChatFirstUnreadMessageIdFamilySelector,
        THREAD_ID,
      ),
    { wrapper: Wrapper },
  ).result.current;
};

describe('aiChatFirstUnreadMessageIdFamilySelector', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      id: ME,
    } as never);
  });

  it('marks the first message from someone else since the member last read', () => {
    expect(
      getFirstUnreadMessageId({
        threadId: THREAD_ID,
        isUnread: true,
        lastReadAt: '2026-10-01T10:00:00.000Z',
      }),
    ).toBe('teammate');
  });

  it('marks an agent reply as new', () => {
    expect(
      getFirstUnreadMessageId({
        threadId: THREAD_ID,
        isUnread: true,
        lastReadAt: '2026-10-01T10:07:00.000Z',
      }),
    ).toBe('reply');
  });

  it('marks the last message from someone else when the member marked a read thread unread', () => {
    expect(
      getFirstUnreadMessageId({
        threadId: THREAD_ID,
        isUnread: true,
        lastReadAt: '2026-10-01T10:08:30.000Z',
      }),
    ).toBe('reply');
  });

  it('hides the unread divider when the member never read the thread', () => {
    expect(
      getFirstUnreadMessageId({
        threadId: THREAD_ID,
        isUnread: true,
        lastReadAt: null,
      }),
    ).toBeNull();
  });

  it('shows nothing when the thread was read when opened', () => {
    expect(
      getFirstUnreadMessageId({
        threadId: THREAD_ID,
        isUnread: false,
        lastReadAt: '2026-10-01T10:00:00.000Z',
      }),
    ).toBeNull();
  });

  it('shows nothing for another thread than the one on screen', () => {
    expect(
      getFirstUnreadMessageId({
        threadId: 'other-thread',
        isUnread: true,
        lastReadAt: null,
      }),
    ).toBeNull();
  });

  it("never marks the member's own messages as new", () => {
    expect(
      getFirstUnreadMessageId(
        {
          threadId: THREAD_ID,
          isUnread: true,
          lastReadAt: '2026-10-01T10:00:00.000Z',
        },
        [
          buildMessage('mine', 'user', '2026-10-01T10:05:00.000Z', ME),
          buildMessage('legacy', 'user', '2026-10-01T10:06:00.000Z'),
        ],
      ),
    ).toBeNull();
  });

  it('treats messages without a sender as the owner of a thread shared with the member', () => {
    jotaiStore.set(recordStoreFamilyState.atomFamily(THREAD_ID), {
      id: THREAD_ID,
      __typename: 'AgentChatThread',
      workspaceMemberId: 'owner-workspace-member-id',
    });

    expect(
      getFirstUnreadMessageId(
        {
          threadId: THREAD_ID,
          isUnread: true,
          lastReadAt: null,
        },
        [
          buildMessage('mine', 'user', '2026-10-01T10:05:00.000Z', ME),
          buildMessage('legacy', 'user', '2026-10-01T10:06:00.000Z'),
          buildMessage('reply', 'assistant', '2026-10-01T10:08:00.000Z'),
        ],
      ),
    ).toBe('legacy');
  });

  it('hides the unread divider above the first visible message after a silent reply', () => {
    expect(
      getFirstUnreadMessageId(
        {
          threadId: THREAD_ID,
          isUnread: true,
          lastReadAt: '2026-10-01T10:00:00.000Z',
        },
        [
          {
            ...buildMessage('silent', 'assistant', '2026-10-01T10:05:00.000Z'),
            parts: [
              {
                type: 'tool-no_reply',
                toolCallId: 'call-1',
                state: 'output-available',
                input: {},
                output: { success: true },
              },
            ],
          },
          buildMessage(
            'teammate',
            'user',
            '2026-10-01T10:07:00.000Z',
            TEAMMATE,
          ),
        ],
      ),
    ).toBeNull();
  });

  it('hides the unread divider above a turn that only ran tools', () => {
    expect(
      getFirstUnreadMessageId(
        {
          threadId: THREAD_ID,
          isUnread: true,
          lastReadAt: '2026-10-01T10:00:00.000Z',
        },
        [
          {
            ...buildMessage('tools', 'assistant', '2026-10-01T10:05:00.000Z'),
            parts: [
              {
                type: 'tool-create_company',
                toolCallId: 'call-1',
                state: 'output-available',
                input: {},
                output: { success: true },
              },
            ],
          },
          buildMessage(
            'teammate',
            'user',
            '2026-10-01T10:07:00.000Z',
            TEAMMATE,
          ),
        ],
      ),
    ).toBe('teammate');
  });
});
