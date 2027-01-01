import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useSplitViewPane } from '@/pane-page/hooks/useSplitViewPane';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { createPaneContextValue } from '@/pane-page/utils/createPaneContextValue';

describe('useSplitViewPane', () => {
  it('ignores the default focused position outside split view', () => {
    const menu = renderHook(() => useSplitViewPane('first'), {
      wrapper: JotaiProvider,
    });

    expect(menu.result.current).toEqual({
      isInSplitView: false,
      panePosition: null,
    });
  });

  it('uses the local pane for a header and the source pane for a command menu outside it', () => {
    const store = createStore();

    store.set(panePageHistoryState.atom, {
      entries: [
        {
          locationKey: 'split-view',
          pathname: '/objects/companies/split/object/company/acme',
          search: '',
          hash: '',
          panePageIds: { first: 'list', second: 'record' },
        },
      ],
      currentEntryIndex: 0,
    });

    const secondPane = createPaneContextValue({
      store,
      routeObjects: [],
      panePosition: 'second',
      parentAppNavigator: { push: jest.fn(), replace: jest.fn() },
      returnToSplitViewOrigin: jest.fn(),
    });
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={store}>{children}</JotaiProvider>
    );

    const header = renderHook(() => useSplitViewPane(), {
      wrapper: ({ children }) => (
        <Wrapper>
          <PaneContext.Provider value={secondPane}>
            {children}
          </PaneContext.Provider>
        </Wrapper>
      ),
    });
    const menu = renderHook(() => useSplitViewPane('first'), {
      wrapper: Wrapper,
    });
    const sidePanel = renderHook(() => useSplitViewPane(), {
      wrapper: Wrapper,
    });

    expect(header.result.current).toEqual({
      isInSplitView: true,
      panePosition: 'second',
    });
    expect(menu.result.current).toEqual({
      isInSplitView: true,
      panePosition: 'first',
    });
    expect(sidePanel.result.current).toEqual({
      isInSplitView: false,
      panePosition: null,
    });
  });
});
