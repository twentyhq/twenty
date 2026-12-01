import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { getDefaultStore } from 'jotai';
import { AppPath } from 'twenty-shared/types';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { useProjectAiChatThreadToUrl } from '@/ai-chat/hooks/useProjectAiChatThreadToUrl';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';

const navigateAppMock = jest.fn();
const appNavigatorMock = { push: jest.fn(), replace: jest.fn() };

const AppNavigatorWrapper = ({ children }: { children: ReactNode }) => (
  <AppNavigatorContext.Provider value={appNavigatorMock}>
    {children}
  </AppNavigatorContext.Provider>
);

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => navigateAppMock,
}));

const THREAD_A = '11111111-1111-4111-8111-111111111111';

describe('useProjectAiChatThreadToUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState(null, '', '/');
  });

  it('keeps the inbox route when selecting a draft', () => {
    window.history.pushState(null, '', `/inbox/${THREAD_A}`);

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper: AppNavigatorWrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(
        getDefaultStore().get(newAiChatThreadIdState.atom),
      );
    });

    expect(appNavigatorMock.replace).toHaveBeenCalledWith(
      `/inbox/${AI_CHAT_NEW_THREAD_PATH_SEGMENT}`,
      null,
      { surface: 'main' },
    );
  });

  it('keeps the inbox route after the first message creates a thread', () => {
    window.history.pushState(
      { usr: { returnLocation: '/objects/people' } },
      '',
      `/inbox/${AI_CHAT_NEW_THREAD_PATH_SEGMENT}`,
    );

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper: AppNavigatorWrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(appNavigatorMock.replace).toHaveBeenCalledWith(
      `/inbox/${THREAD_A}`,
      { returnLocation: '/objects/people' },
      { surface: 'main' },
    );
  });

  it('should read the entry state as it is when called, not when rendered', () => {
    window.history.pushState(null, '', '/chat');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper: AppNavigatorWrapper,
    });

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

  it('leaves the url alone when selecting the chat already open', () => {
    window.history.pushState(null, '', `/inbox/${THREAD_A}`);

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper: AppNavigatorWrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(appNavigatorMock.replace).not.toHaveBeenCalled();
    expect(appNavigatorMock.push).not.toHaveBeenCalled();
  });

  it('should leave the url alone outside the chat page', () => {
    window.history.pushState(null, '', '/objects/companies');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper: AppNavigatorWrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(navigateAppMock).not.toHaveBeenCalled();
  });

  it('opens an explicitly selected chat from the closed inbox in a new history entry', () => {
    window.history.pushState(null, '', '/inbox');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper: AppNavigatorWrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(appNavigatorMock.push).toHaveBeenCalledWith(
      `/inbox/${THREAD_A}`,
      null,
      { surface: 'main' },
    );
  });

  it('opens a new chat from the closed inbox in a new history entry', () => {
    window.history.pushState(null, '', '/inbox');

    const { result } = renderHook(() => useProjectAiChatThreadToUrl(), {
      wrapper: AppNavigatorWrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(
        getDefaultStore().get(newAiChatThreadIdState.atom),
      );
    });

    expect(appNavigatorMock.push).toHaveBeenCalledWith(
      `/inbox/${AI_CHAT_NEW_THREAD_PATH_SEGMENT}`,
      null,
      { surface: 'main' },
    );
  });
});
