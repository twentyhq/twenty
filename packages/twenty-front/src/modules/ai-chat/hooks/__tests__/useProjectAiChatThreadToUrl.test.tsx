import { act, renderHook } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { type ReactNode } from 'react';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useProjectAiChatThreadToUrl } from '@/ai-chat/hooks/useProjectAiChatThreadToUrl';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';

const appNavigator = { push: jest.fn(), replace: jest.fn() };

const Wrapper = ({ children }: { children: ReactNode }) => (
  <AppNavigatorContext.Provider value={appNavigator}>
    {children}
  </AppNavigatorContext.Provider>
);

const THREAD_A = '11111111-1111-4111-8111-111111111111';

describe('useProjectAiChatThreadToUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState(null, '', '/');
  });

  it('keeps the composer open when selecting a draft', () => {
    window.history.pushState(null, '', '/inbox/new');

    const { result } = renderHook(useProjectAiChatThreadToUrl, {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(
        getDefaultStore().get(newAiChatThreadIdState.atom),
      );
    });

    expect(appNavigator.replace).toHaveBeenCalledWith('/inbox/new', null, {
      replace: true,
      state: null,
    });
  });

  it('replaces the composer with the thread record after the first message', () => {
    window.history.pushState(
      { usr: { returnLocation: '/objects/people' } },
      '',
      '/inbox/new',
    );

    const { result } = renderHook(useProjectAiChatThreadToUrl, {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(appNavigator.replace).toHaveBeenCalledWith(
      `/object/inboxThread/${THREAD_A}`,
      { returnLocation: '/objects/people' },
      { replace: true, state: { returnLocation: '/objects/people' } },
    );
  });

  it('should read the entry state as it is when called, not when rendered', () => {
    window.history.pushState(null, '', '/chat');

    const { result } = renderHook(useProjectAiChatThreadToUrl, {
      wrapper: Wrapper,
    });

    window.history.pushState(
      { usr: { returnLocation: '/objects/companies' } },
      '',
      '/chat',
    );

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(appNavigator.replace).toHaveBeenCalledWith(
      `/chat/${THREAD_A}`,
      { returnLocation: '/objects/companies' },
      { replace: true, state: { returnLocation: '/objects/companies' } },
    );
  });

  it('replaces the composer of a second pane inside that pane', () => {
    window.history.pushState(null, '', '/objects/inboxThreads/split/inbox/new');

    const openInSamePane = jest.fn();
    const pane = {
      panePosition: 'second',
      isFocused: () => true,
      getLocation: () => ({ pathname: '/inbox/new', search: '', hash: '' }),
      openInSecondPane: jest.fn(),
      openInSamePane,
      openOutsideSplitView: jest.fn(),
      openInFullPage: jest.fn(),
      closeSecondPane: jest.fn(),
    } satisfies PaneContextValue;

    const { result } = renderHook(useProjectAiChatThreadToUrl, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Wrapper>
          <PaneContext.Provider value={pane}>{children}</PaneContext.Provider>
        </Wrapper>
      ),
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(openInSamePane).toHaveBeenCalledWith({
      to: `/object/inboxThread/${THREAD_A}`,
      options: { replace: true, state: null },
    });
    expect(appNavigator.replace).not.toHaveBeenCalled();
  });

  it('should leave the url alone outside the chat page', () => {
    window.history.pushState(null, '', '/objects/companies');

    const { result } = renderHook(useProjectAiChatThreadToUrl, {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.projectAiChatThreadToUrl(THREAD_A);
    });

    expect(appNavigator.replace).not.toHaveBeenCalled();
    expect(appNavigator.push).not.toHaveBeenCalled();
  });
});
