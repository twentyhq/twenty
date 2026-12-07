import { act, render } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { MemoryRouter } from 'react-router-dom';

import { PageLayoutTabListEffect } from '@/page-layout/components/PageLayoutTabListEffect';
import { makeTab } from '@/page-layout/testing/pageLayoutDraftFixtures';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';

jest.mock('twenty-ui/utilities', () => ({
  ...jest.requireActual('twenty-ui/utilities'),
  useIsMobile: () => false,
}));

const TAB_LIST_ID = 'tab-list';
const TABS = ['Timeline', 'Tasks', 'Notes'].map((title, index) =>
  makeTab(title, [], index),
);

describe('PageLayoutTabListEffect', () => {
  it('selects the tab in the URL again when the active tab is cleared', () => {
    const store = createStore();
    const activeTabIdAtom = activeTabIdComponentState.atomFamily({
      instanceId: TAB_LIST_ID,
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/object/company/record-id#Tasks']}>
          <WorkspaceSurfaceContext.Provider
            value={{
              type: 'main',
              instanceId: 'main',
              ownsRouteLocation: true,
            }}
          >
            <PageLayoutTabListEffect
              tabs={TABS}
              isInEditMode={false}
              componentInstanceId={TAB_LIST_ID}
            />
          </WorkspaceSurfaceContext.Provider>
        </MemoryRouter>
      </Provider>,
    );

    expect(store.get(activeTabIdAtom)).toBe('Tasks');

    act(() => {
      store.set(activeTabIdAtom, null);
    });

    expect(store.get(activeTabIdAtom)).toBe('Tasks');
  });
});
