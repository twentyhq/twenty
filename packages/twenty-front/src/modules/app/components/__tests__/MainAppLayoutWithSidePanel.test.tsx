import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import { WorkspaceRouteObjectsProvider } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { MainAppLayoutWithSidePanel } from '@/app/components/MainAppLayoutWithSidePanel';

const mockProviderStats = { current: 0, max: 0 };
const mockSeenParams: Record<string, string | undefined>[] = [];

jest.mock('@/context-store/components/RouteContextStoreEffects', () => {
  const { useParams } = jest.requireActual('react-router-dom');

  return {
    RouteContextStoreEffects: () => {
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
    path: '/settings/*',
    element: <div>settings page</div>,
    handle: { workspaceSurfaces: ['main'] },
  },
];

const renderMainSurfaceInDataRouter = (initialEntry: string) => {
  const router = createMemoryRouter(
    [
      {
        element: <WorkspaceRouteObjectsProvider routeObjects={routeObjects} />,
        children: [{ path: '*', element: <MainAppLayoutWithSidePanel /> }],
      },
    ],
    { initialEntries: [initialEntry] },
  );

  render(<RouterProvider useTransitions={false} router={router} />);

  return router;
};

class ClientSideRequestStub {
  method = 'GET';
  signal: AbortSignal;

  constructor(
    public url: string,
    { signal }: { signal: AbortSignal },
  ) {
    this.signal = signal;
  }
}

describe('MainAppLayoutWithSidePanel', () => {
  beforeAll(() => {
    // jsdom has no Request, which the data router builds on every navigation
    Object.defineProperty(globalThis, 'Request', {
      value: ClientSideRequestStub,
      configurable: true,
    });
  });

  it('hosts one set of route context store effects that reads the matched leaf params', async () => {
    const router = renderMainSurfaceInDataRouter('/objects/companies');

    expect(await screen.findByText('record index page')).toBeInTheDocument();
    // react-router shares one params object across a matched branch, so the effects above the routes read leaf params
    expect(mockSeenParams.at(-1)?.objectNamePlural).toBe('companies');

    await act(() => router.navigate('/settings/profile'));

    expect(screen.getByText('settings page')).toBeInTheDocument();
    expect(mockSeenParams.at(-1)?.objectNamePlural).toBeUndefined();
    expect(mockProviderStats.max).toBe(1);
  });
});
