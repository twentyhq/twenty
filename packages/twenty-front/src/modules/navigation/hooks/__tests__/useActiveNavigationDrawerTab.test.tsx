import { useActiveNavigationDrawerTab } from '@/navigation/hooks/useActiveNavigationDrawerTab';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

const renderActiveNavigationDrawerMode = (pathname: string) =>
  renderHook(() => useActiveNavigationDrawerTab(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
    ),
  });

describe('useActiveNavigationDrawerTab', () => {
  it('is the settings mode on a settings page', () => {
    const { result } = renderActiveNavigationDrawerMode('/settings/profile');

    expect(result.current).toBe(NAVIGATION_DRAWER_TABS.SETTINGS);
  });

  it.each([
    '/inbox',
    '/chat/20202020-0687-4c41-b707-ed1bfca972a7',
    '/objects/people',
  ])('is the navigation menu mode on %s', (pathname) => {
    const { result } = renderActiveNavigationDrawerMode(pathname);

    expect(result.current).toBe(NAVIGATION_DRAWER_TABS.NAVIGATION_MENU);
  });
});
