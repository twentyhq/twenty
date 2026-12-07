import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import {
  createMemoryRouter,
  MemoryRouter,
  RouterProvider,
  useNavigate,
} from 'react-router-dom';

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
  it.each([
    { label: 'cleared', staleActiveTabId: null },
    { label: 'set to a tab the page does not have', staleActiveTabId: 'Home' },
  ])(
    'selects the tab in the URL again when the active tab is $label',
    ({ staleActiveTabId }) => {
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
        store.set(activeTabIdAtom, staleActiveTabId);
      });

      expect(store.get(activeTabIdAtom)).toBe('Tasks');
    },
  );

  it('does not snap back to the previous tab when a tab is selected', async () => {
    const store = createStore();
    const activeTabIdAtom = activeTabIdComponentState.atomFamily({
      instanceId: TAB_LIST_ID,
    });
    const activeTabIdHistory: (string | null)[] = [];

    store.sub(activeTabIdAtom, () =>
      activeTabIdHistory.push(store.get(activeTabIdAtom)),
    );

    const Page = () => {
      const navigate = useNavigate();

      return (
        <WorkspaceSurfaceContext.Provider
          value={{ type: 'main', instanceId: 'main', ownsRouteLocation: true }}
        >
          <button
            onClick={() => {
              navigate({ hash: '#Notes' });
              store.set(activeTabIdAtom, 'Notes');
            }}
          >
            Notes
          </button>
          <PageLayoutTabListEffect
            tabs={TABS}
            isInEditMode={false}
            componentInstanceId={TAB_LIST_ID}
          />
        </WorkspaceSurfaceContext.Provider>
      );
    };

    const router = createMemoryRouter([{ path: '*', element: <Page /> }], {
      initialEntries: ['/object/company/record-id#Tasks'],
    });

    render(
      <Provider store={store}>
        <RouterProvider router={router} />
      </Provider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Notes' }));

    expect(activeTabIdHistory).toEqual(['Tasks', 'Notes']);
  });
});
