import { act, renderHook } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { type ReactNode } from 'react';
import { AppPath } from 'twenty-shared/types';

import { useProjectAiChatThreadToUrl } from '@/ai-chat/hooks/useProjectAiChatThreadToUrl';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';

const appNavigator = { push: jest.fn(), replace: jest.fn() };
const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
  { path: AppPath.AiChatInbox },
];
const THREAD_ID = '11111111-1111-4111-8111-111111111111';

const wrapper = ({ children }: { children: ReactNode }) => (
  <AppNavigatorContext.Provider value={appNavigator}>
    <WorkspaceRouteObjectsContext.Provider value={routeObjects}>
      {children}
    </WorkspaceRouteObjectsContext.Provider>
  </AppNavigatorContext.Provider>
);

describe('useProjectAiChatThreadToUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState(null, '', '/');
  });

  it('opens a draft beside the saved view, then replaces it after the first message', () => {
    window.history.pushState(null, '', '/objects/inboxThreads?viewId=assigned');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(
        getDefaultStore().get(newAiChatThreadIdState.atom),
      );
    });

    const draftPath = '/objects/inboxThreads/split/inbox/new?viewId=assigned';
    expect(appNavigator.push).toHaveBeenCalledWith(draftPath, null);
    window.history.pushState(null, '', draftPath);

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_ID);
    });

    expect(appNavigator.replace).toHaveBeenCalledWith(
      `/objects/inboxThreads/split/object/inboxThread/${THREAD_ID}?viewId=assigned`,
      null,
    );
  });

  it('preserves the return location when leaving standalone composition', () => {
    window.history.pushState(
      { usr: { returnLocation: '/objects/people' } },
      '',
      '/inbox/new',
    );

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_ID);
    });

    expect(appNavigator.replace).toHaveBeenCalledWith(
      `/object/inboxThread/${THREAD_ID}`,
      { returnLocation: '/objects/people' },
    );
  });

  it('reads the current history entry when called from a legacy chat', () => {
    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper,
    });

    window.history.pushState(
      { usr: { returnLocation: '/objects/companies' } },
      '',
      '/chat',
    );

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_ID);
    });

    expect(appNavigator.replace).toHaveBeenCalledWith(`/chat/${THREAD_ID}`, {
      returnLocation: '/objects/companies',
    });
  });

  it('leaves the URL alone outside the chat page', () => {
    window.history.pushState(null, '', '/objects/companies');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_ID);
    });

    expect(appNavigator.push).not.toHaveBeenCalled();
    expect(appNavigator.replace).not.toHaveBeenCalled();
  });
});
