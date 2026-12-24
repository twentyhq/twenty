import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { resolvePath } from 'react-router-dom';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useNavigateToAiChatPage } from '@/ai-chat/hooks/useNavigateToAiChatPage';
import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const navigateMock = jest.fn();
const closeSidePanelMenuMock = jest.fn();

const appNavigator: AppNavigator = {
  push: navigateMock,
  replace: navigateMock,
};

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({ closeSidePanelMenu: closeSidePanelMenuMock }),
}));

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>
    <AppNavigatorContext.Provider value={appNavigator}>
      <JotaiProvider store={jotaiStore}>
        <SidePanelPageComponentInstanceContext.Provider
          value={{ instanceId: 'side-panel-page' }}
        >
          {children}
        </SidePanelPageComponentInstanceContext.Provider>
      </JotaiProvider>
    </AppNavigatorContext.Provider>
  </I18nProvider>
);

const createSecondPane = (pathname: string): PaneContextValue => ({
  panePosition: 'second',
  isFocused: () => true,
  getLocation: () => resolvePath(pathname),
  openInSecondPane: jest.fn(),
  openInSamePane: jest.fn(),
  openOutsideSplitView: jest.fn(),
  openInFullPage: jest.fn(),
  closeSecondPane: jest.fn(),
});

const navigateToNewAiChatPageFromSplitView = ({
  pane,
  splitViewPath,
}: {
  pane: PaneContextValue;
  splitViewPath: string;
}) => {
  jotaiStore.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: true },
    ],
  });
  window.history.pushState({}, '', splitViewPath);

  const { result } = renderHook(() => useNavigateToAiChatPage(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Wrapper>
        <PaneContext.Provider value={pane}>{children}</PaneContext.Provider>
      </Wrapper>
    ),
  });

  act(() => {
    result.current.navigateToAiChatPage();
  });
};

describe('useNavigateToAiChatPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
    jotaiStore.set(isLayoutCustomizationModeEnabledState.atom, false);
    window.history.pushState({}, '', '/objects/people');
  });

  it('should open a new chat and remember where to collapse back to', () => {
    const { result } = renderHook(() => useNavigateToAiChatPage(), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.navigateToAiChatPage();
    });

    expect(closeSidePanelMenuMock).toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalledWith(
      '/chat',
      { returnLocation: '/objects/people' },
      { state: { returnLocation: '/objects/people' } },
    );
  });

  it('should keep the current view and query in the return location', () => {
    window.history.pushState({}, '', '/objects/people?viewId=42');

    const { result } = renderHook(() => useNavigateToAiChatPage(), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.navigateToAiChatPage();
    });

    expect(navigateMock).toHaveBeenCalledWith(
      '/chat',
      { returnLocation: '/objects/people?viewId=42' },
      { state: { returnLocation: '/objects/people?viewId=42' } },
    );
  });

  it('should open an existing thread', () => {
    const { result } = renderHook(() => useNavigateToAiChatPage(), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.navigateToAiChatPage({
        threadId: '20202020-0000-4000-8000-000000000001',
      });
    });

    expect(navigateMock).toHaveBeenCalledWith(
      '/chat/20202020-0000-4000-8000-000000000001',
      expect.anything(),
      expect.anything(),
    );
  });

  it('opens a full-page Inbox chat on its thread record', () => {
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: true },
      ],
    });
    const threadId = '20202020-0000-4000-8000-000000000001';
    const { result } = renderHook(() => useNavigateToAiChatPage(), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.navigateToAiChatPage({ threadId });
    });

    expect(navigateMock).toHaveBeenCalledWith(
      `/object/inboxThread/${threadId}`,
      expect.anything(),
      expect.anything(),
    );
  });

  it('keeps a chat page in its own pane', () => {
    const inboxThreadPagePath =
      '/object/inboxThread/20202020-0000-4000-8000-000000000001';
    const splitViewPath = `/objects/companies/split${inboxThreadPagePath}`;
    const pane = createSecondPane(inboxThreadPagePath);

    navigateToNewAiChatPageFromSplitView({ pane, splitViewPath });

    expect(pane.openInSamePane).toHaveBeenCalledWith({
      to: '/inbox/new',
      options: { state: { returnLocation: splitViewPath } },
    });
    expect(pane.openOutsideSplitView).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('leaves the split view when called from another page', () => {
    const companyPagePath = '/object/company/acme';
    const splitViewPath = `/objects/companies/split${companyPagePath}`;
    const pane = createSecondPane(companyPagePath);

    navigateToNewAiChatPageFromSplitView({ pane, splitViewPath });

    expect(pane.openOutsideSplitView).toHaveBeenCalledWith({
      to: '/inbox/new',
      options: { state: { returnLocation: splitViewPath } },
    });
    expect(pane.openInSamePane).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('should ignore a draft thread that has no thread id yet', () => {
    const { result } = renderHook(() => useNavigateToAiChatPage(), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.navigateToAiChatPage({ threadId: 'new-thread-draft' });
    });

    expect(navigateMock).toHaveBeenCalledWith(
      '/chat',
      expect.anything(),
      expect.anything(),
    );
  });

  it('should not navigate while already on the AI chat page', () => {
    window.history.pushState({}, '', '/chat');

    const { result } = renderHook(() => useNavigateToAiChatPage(), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.navigateToAiChatPage();
    });

    expect(navigateMock).not.toHaveBeenCalled();
    expect(closeSidePanelMenuMock).not.toHaveBeenCalled();
  });
});
