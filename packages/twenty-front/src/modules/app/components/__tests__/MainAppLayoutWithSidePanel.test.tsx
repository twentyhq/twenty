import { act, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { useEffect } from 'react';
import {
  MemoryRouter,
  type NavigateFunction,
  useNavigate,
  useRoutes,
} from 'react-router-dom';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { getWorkspaceRouteObjectsForSurface } from '@/app/routing/utils/getWorkspaceRouteObjectsForSurface';
import { MainAppLayoutWithSidePanel } from '@/app/components/MainAppLayoutWithSidePanel';

import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { getSplitViewPaneContextStoreInstanceId } from '@/object-record/record-split-view/utils/getSplitViewPaneContextStoreInstanceId';

const mockProviderStats = { current: 0, max: 0 };
const mockSeenParams: Record<string, string | undefined>[] = [];

jest.mock('@/context-store/components/RouteContextStoreProvider', () => {
  const { useParams } = jest.requireActual('react-router-dom');

  return {
    RouteContextStoreProvider: () => {
      mockSeenParams.push(useParams());

      useEffect(() => {
        mockProviderStats.current += 1;
        mockProviderStats.max = Math.max(
          mockProviderStats.max,
          mockProviderStats.current,
        );

        return () => {
          mockProviderStats.current -= 1;
        };
      }, []);

      return null;
    },
  };
});

jest.mock('@/side-panel/components/SidePanelForDesktop', () => ({
  SidePanelForDesktop: () => null,
}));

jest.mock('@/command-menu/components/CommandMenuForMobile', () => ({
  CommandMenuForMobile: () => null,
}));

jest.mock('@/log-console/components/LogConsole', () => ({
  LogConsole: () => null,
}));

jest.mock('@/side-panel/routing/components/SidePanelPathUrlSyncEffect', () => ({
  SidePanelPathUrlSyncEffect: () => null,
}));

jest.mock('@/command-menu/hooks/useCommandMenuHotKeys', () => ({
  useCommandMenuHotKeys: () => {},
}));

const routeObjects: WorkspaceRouteObject[] = [
  {
    path: '/objects/:objectNamePlural',
    element: <div>record index page</div>,
    handle: { workspaceSurfaces: ['main'] },
  },
  {
    path: '/object/:objectNameSingular/:objectRecordId',
    element: <div>record page</div>,
  },
  {
    path: '/settings/*',
    element: <div>settings page</div>,
    handle: { workspaceSurfaces: ['main'] },
  },
];

const navigateRef: { current: NavigateFunction | null } = { current: null };

const NavigateProbeEffect = () => {
  navigateRef.current = useNavigate();

  return null;
};

const MainSurfaceRoutes = () =>
  useRoutes([
    {
      element: <MainAppLayoutWithSidePanel />,
      children: getWorkspaceRouteObjectsForSurface({
        routeObjects,
        surface: 'main',
      }),
    },
  ]);

describe('MainAppLayoutWithSidePanel', () => {
  it('hosts one route context store provider that reads the matched leaf params', async () => {
    mockProviderStats.max = 0;
    render(
      <MemoryRouter initialEntries={['/objects/companies']}>
        <NavigateProbeEffect />
        <MainSurfaceRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByText('record index page')).toBeInTheDocument();
    // react-router shares one params object across a matched branch, so the provider above the routes reads leaf params
    expect(mockSeenParams.at(-1)?.objectNamePlural).toBe('companies');

    act(() => {
      navigateRef.current?.('/settings/profile');
    });

    await waitFor(() => {
      expect(screen.getByText('settings page')).toBeInTheDocument();
    });

    expect(mockSeenParams.at(-1)?.objectNamePlural).toBeUndefined();
    expect(mockProviderStats.max).toBe(1);
  });

  it('restores both pane contexts and transfers the retained view only to its matching standalone record', () => {
    const store = createStore();
    const parentView = (pane: SplitViewPane) =>
      store.get(
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: getSplitViewPaneContextStoreInstanceId(pane),
        }),
      );
    const first = {
      parentViewComponentId: 'company-list',
      parentViewObjectNameSingular: 'company',
      parentViewFilters: [],
      parentViewFilterGroups: [],
      parentViewSorts: [],
    };
    const second = { ...first, parentViewComponentId: 'related-companies' };
    const standaloneRecordPathname = '/object/company/b';
    const retained = {
      state: {
        splitView: { standaloneRecordPathname, parentViews: { first: second } },
      },
    };
    render(
      <Provider store={store}>
        <MemoryRouter
          initialEntries={[
            {
              pathname: '/object/company/a/split/object/company/b',
              state: { splitView: { parentViews: { first, second } } },
            },
          ]}
        >
          <WorkspaceRouteObjectsContext.Provider value={routeObjects}>
            <NavigateProbeEffect />
            <MainAppLayoutWithSidePanel />
          </WorkspaceRouteObjectsContext.Provider>
        </MemoryRouter>
      </Provider>,
    );
    expect([parentView('first'), parentView('second')]).toEqual([
      first,
      second,
    ]);

    act(() => {
      void navigateRef.current?.('/settings/profile', retained);
    });
    expect([parentView('first'), parentView('second')]).toEqual([
      first,
      second,
    ]);
    act(() => {
      void navigateRef.current?.(standaloneRecordPathname, retained);
    });
    expect([parentView('first'), parentView('second')]).toEqual([
      second,
      undefined,
    ]);
  });
});
