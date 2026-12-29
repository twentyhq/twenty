import { useToggleNavigationDrawer } from '@/ui/navigation/navigation-drawer/hooks/useToggleNavigationDrawer';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

const renderToggleNavigationDrawer = (isExpanded: boolean) => {
  const store = createStore();

  store.set(isNavigationDrawerExpandedState.atom, isExpanded);

  const { result } = renderHook(() => useToggleNavigationDrawer(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <Provider store={store}>{children}</Provider>
    ),
  });

  return { result };
};

describe('useToggleNavigationDrawer', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('collapses the drawer', () => {
    const { result } = renderToggleNavigationDrawer(true);

    act(() => result.current.toggleNavigationDrawer());

    expect(result.current.isNavigationDrawerExpanded).toBe(false);
  });

  it('expands the drawer', () => {
    const { result } = renderToggleNavigationDrawer(false);

    act(() => result.current.toggleNavigationDrawer());

    expect(result.current.isNavigationDrawerExpanded).toBe(true);
  });

  it('can expand the drawer again after collapsing it', () => {
    const { result } = renderToggleNavigationDrawer(true);

    act(() => result.current.toggleNavigationDrawer());
    act(() => result.current.toggleNavigationDrawer());

    expect(result.current.isNavigationDrawerExpanded).toBe(true);
  });
});
