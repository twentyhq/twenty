import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { AppPath, OpenRecordIn } from 'twenty-shared/types';

import { aiChatComposerNewThreadRecipientsFamilyState } from '@/ai-chat/composer/states/aiChatComposerNewThreadRecipientsFamilyState';
import { aiChatNewThreadRecipientFieldShouldFocusFamilyState } from '@/ai-chat/composer/states/aiChatNewThreadRecipientFieldShouldFocusFamilyState';
import { aiChatComposerShouldFocusFamilyState } from '@/ai-chat/states/composer/aiChatComposerShouldFocusFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useInboxThreadClick } from '@/inbox/hooks/useInboxThreadClick';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const mockOpenRecordInSidePanel = jest.fn();

jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({
    openRecordInSidePanel: mockOpenRecordInSidePanel,
  }),
}));

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({ closeSidePanelMenu: jest.fn() }),
}));

jest.mock('@/ai-chat/threads/hooks/useAiChatThreadClick', () => ({
  useAiChatThreadClick: () => ({ handleThreadClick: jest.fn() }),
}));

const openDraft = ({
  openRecordIn = OpenRecordIn.SPLIT_VIEW,
  initialPath = '/objects/inboxThreads?viewId=open',
  workspaceMemberId,
}: {
  openRecordIn?: OpenRecordIn;
  initialPath?: string;
  workspaceMemberId?: string;
}) => {
  const store = createStore();
  const threadId = store.get(newAiChatThreadIdState.atom);

  store.set(currentWorkspaceMemberState.atom, {
    ...mockedWorkspaceMemberData,
    openRecordIn,
  });

  const { result } = renderHook(
    () => ({ ...useInboxThreadClick(), location: useLocation() }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Provider store={store}>
          <MemoryRouter initialEntries={[initialPath]}>
            <WorkspaceRouteObjectsContext.Provider
              value={[
                { path: AppPath.RecordIndexPage },
                { path: AppPath.RecordShowPage },
              ]}
            >
              {children}
            </WorkspaceRouteObjectsContext.Provider>
          </MemoryRouter>
        </Provider>
      ),
    },
  );

  act(() => result.current.handleNewDirectMessageClick(workspaceMemberId));

  return {
    location: result.current.location,
    recipients: store.get(
      aiChatComposerNewThreadRecipientsFamilyState.atomFamily(threadId),
    ),
    isRecipientFieldFocused: store.get(
      aiChatNewThreadRecipientFieldShouldFocusFamilyState.atomFamily({
        threadId,
      }),
    ),
    isComposerFocused: store.get(
      aiChatComposerShouldFocusFamilyState.atomFamily({ threadId }),
    ),
  };
};

describe('useInboxThreadClick', () => {
  it('keeps the filtered Inbox beside a draft addressed to the suggested teammate', () => {
    const draft = openDraft({ workspaceMemberId: 'teammate-id' });

    expect(draft.location).toMatchObject({
      pathname: '/objects/inboxThreads/split/object/inboxThread/new',
      search: '?viewId=open',
    });
    expect(draft.recipients).toEqual({
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: ['teammate-id'],
    });
    expect(draft.isComposerFocused).toBe(true);
    expect(draft.isRecipientFieldFocused).toBe(false);
  });

  it('opens an empty draft with the recipient field focused on its own page', () => {
    const draft = openDraft({ openRecordIn: OpenRecordIn.RECORD_PAGE });

    expect(draft.location.pathname).toBe('/object/inboxThread/new');
    expect(draft.recipients).toEqual({
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: [],
    });
    expect(draft.isRecipientFieldFocused).toBe(true);
    expect(draft.isComposerFocused).toBe(false);
  });

  it('keeps one composer when switching teammates from a full-page draft', () => {
    const draft = openDraft({
      initialPath: '/object/inboxThread/new',
      workspaceMemberId: 'teammate-id',
    });

    expect(draft.location.pathname).toBe('/object/inboxThread/new');
  });

  it('uses the Inbox record panel for the side panel preference', () => {
    openDraft({
      openRecordIn: OpenRecordIn.SIDE_PANEL,
      workspaceMemberId: 'teammate-id',
    });

    expect(mockOpenRecordInSidePanel).toHaveBeenCalledWith({
      objectNameSingular: 'inboxThread',
      recordId: 'new',
      resetNavigationStack: true,
    });
  });
});
