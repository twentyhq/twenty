import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { navigationDrawerActiveTabState } from '@/ui/navigation/states/navigationDrawerActiveTabState';
import {
  type NavigationDrawerActiveTab,
  NAVIGATION_DRAWER_TABS,
} from '@/ui/navigation/states/navigationDrawerTabs';
import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

const renderActiveNavigationDrawerMode = ({
  pathname,
  activeTab = NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
}: {
  pathname: string;
  activeTab?: NavigationDrawerActiveTab;
}) => {
  const store = createStore();

  store.set(navigationDrawerActiveTabState.atom, activeTab);

  return renderHook(() => useActiveNavigationDrawerTab(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>
        <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
      </Provider>
    ),
  });
};

describe('useActiveNavigationDrawerTab', () => {
  it('is the settings mode on a settings page', () => {
    const { result } = renderActiveNavigationDrawerMode({
      pathname: '/settings/profile',
      activeTab: NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY,
    });

    expect(result.current).toBe(NAVIGATION_DRAWER_TABS.SETTINGS);
  });

  it('is the navigation menu mode on the AI chat and inbox pages', () => {
    expect(
      renderActiveNavigationDrawerMode({ pathname: '/inbox' }).result.current,
    ).toBe(NAVIGATION_DRAWER_TABS.NAVIGATION_MENU);
    expect(
      renderActiveNavigationDrawerMode({
        pathname: '/chat/20202020-0687-4c41-b707-ed1bfca972a7',
      }).result.current,
    ).toBe(NAVIGATION_DRAWER_TABS.NAVIGATION_MENU);
  });

  it('is the navigation menu mode even when the chat history was last open', () => {
    const { result } = renderActiveNavigationDrawerMode({
      pathname: '/objects/people',
      activeTab: NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY,
    });

    expect(result.current).toBe(NAVIGATION_DRAWER_TABS.NAVIGATION_MENU);
  });
});
