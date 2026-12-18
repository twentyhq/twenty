import { act, renderHook } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { type ReactNode } from 'react';
import { AppPath } from 'twenty-shared/types';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { useProjectAiChatThreadToUrl } from '@/ai-chat/hooks/useProjectAiChatThreadToUrl';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';

const navigateAppMock = jest.fn();
const appNavigator = { push: jest.fn(), replace: jest.fn() };

const Wrapper = ({ children }: { children: ReactNode }) => (
  <WorkspaceRouteObjectsContext.Provider
    value={[
      { path: AppPath.RecordIndexPage },
      { path: AppPath.RecordShowPage },
    ]}
  >
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  </WorkspaceRouteObjectsContext.Provider>
);

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => navigateAppMock,
}));

const THREAD_A = '11111111-1111-4111-8111-111111111111';
const THREAD_B = '22222222-2222-4222-8222-222222222222';

describe('useProjectAiChatThreadToUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState(null, '', '/');
  });

  it('keeps the inbox route when selecting a draft', () => {
    window.history.pushState(null, '', `/object/inboxThread/${THREAD_A}`);

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    act(() => {
      result.current.projectAiChatThreadToUrl(
        getDefaultStore().get(newAiChatThreadIdState.atom),
      );
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.AiChatInbox,
      { threadId: AI_CHAT_NEW_THREAD_PATH_SEGMENT },
      undefined,
      { replace: true, state: null },
    );
  });

  it('keeps the inbox route after the first message creates a thread', () => {
    window.history.pushState(
      { usr: { returnLocation: '/objects/people' } },
      '',
      `/inbox/${AI_CHAT_NEW_THREAD_PATH_SEGMENT}`,
    );

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.AiChatInbox,
      { threadId: THREAD_A },
      undefined,
      { replace: true, state: { returnLocation: '/objects/people' } },
    );
  });

  it('should read the entry state as it is when called, not when rendered', () => {
    window.history.pushState(null, '', '/chat');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    window.history.pushState(
      { usr: { returnLocation: '/objects/companies' } },
      '',
      '/chat',
    );

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.AiChat,
      { threadId: THREAD_A },
      undefined,
      { replace: true, state: { returnLocation: '/objects/companies' } },
    );
  });

  it('should leave the url alone outside the chat page', () => {
    window.history.pushState(null, '', '/objects/companies');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(navigateAppMock).not.toHaveBeenCalled();
  });

  it('opens an explicitly selected chat from the closed inbox in a new history entry', () => {
    window.history.pushState(null, '', '/inbox');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.AiChatInbox,
      { threadId: THREAD_A },
      undefined,
      { replace: false, state: null },
    );
  });

  it('opens a new chat from a saved inbox view in a new history entry', () => {
    window.history.pushState(null, '', '/objects/inboxThreads?viewId=open');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl());

    act(() => {
      result.current.projectAiChatThreadToUrl(
        getDefaultStore().get(newAiChatThreadIdState.atom),
      );
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.AiChatInbox,
      { threadId: AI_CHAT_NEW_THREAD_PATH_SEGMENT },
      undefined,
      {
        replace: false,
        state: { inboxListLocation: '/objects/inboxThreads?viewId=open' },
      },
    );
  });

  it('opens a chat beside the inbox list in a new history entry', () => {
    window.history.pushState(
      null,
      '',
      `/objects/inboxThreads/split/object/inboxThread/${THREAD_A}?viewId=open`,
    );

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_B);
    });

    expect(appNavigator.push).toHaveBeenCalledWith(
      `/objects/inboxThreads/split/object/inboxThread/${THREAD_B}?viewId=open`,
    );
    expect(navigateAppMock).not.toHaveBeenCalled();
  });
});
