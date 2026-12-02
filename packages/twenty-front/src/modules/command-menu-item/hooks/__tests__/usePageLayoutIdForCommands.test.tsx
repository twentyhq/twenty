import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { PageLayoutIdContext } from '@/page-layout/contexts/PageLayoutIdContext';
import { usePageLayoutIdForCommands } from '@/command-menu-item/hooks/usePageLayoutIdForCommands';
import { currentWorkspacePathnameState } from '@/app/routing/states/currentWorkspacePathnameState';

describe('usePageLayoutIdForCommands', () => {
  it.each([
    ['outside the panes', null, undefined, 'sales-layout'],
    ['in the first pane', 'first', undefined, 'sales-layout'],
    ['in the second pane', 'second', undefined, 'support-layout'],
    ['inside a nested layout', 'second', 'nested-layout', 'nested-layout'],
    ['inside a surface with no layout', 'second', null, null],
  ] as const)('resolves commands %s', (_, pane, explicitLayoutId, expected) => {
    const store = createStore();
    store.set(
      currentWorkspacePathnameState.atom,
      '/object/dashboard/sales/split/object/dashboard/support',
    );
    store.set(recordStoreFamilyState.atomFamily('sales'), {
      id: 'sales',
      __typename: 'Dashboard',
      pageLayoutId: 'sales-layout',
    });
    store.set(recordStoreFamilyState.atomFamily('support'), {
      id: 'support',
      __typename: 'Dashboard',
      pageLayoutId: 'support-layout',
    });

    const paneContext = isDefined(pane)
      ? {
          pane,
          isOtherPaneList: false,
          isOtherPaneHidden: false,
          toggleOtherPane: jest.fn(),
          navigate: jest.fn(),
          closeSecondPane: jest.fn(),
        }
      : null;

    const { result } = renderHook(usePageLayoutIdForCommands, {
      wrapper: ({ children }) => (
        <Provider store={store}>
          <SplitViewPaneContext.Provider value={paneContext}>
            <PageLayoutIdContext.Provider value={explicitLayoutId}>
              {children}
            </PageLayoutIdContext.Provider>
          </SplitViewPaneContext.Provider>
        </Provider>
      ),
    });

    expect(result.current).toBe(expected);
  });
});
