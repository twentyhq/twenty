import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { WorkspaceRoutesLayout } from '@/app/routing/components/WorkspaceRoutesLayout';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { getWorkspaceRouteObjectsForSurface } from '@/app/routing/utils/getWorkspaceRouteObjectsForSurface';
import { render, screen } from '@testing-library/react';
import { type ReactNode } from 'react';
import { MemoryRouter, Outlet, useRoutes } from 'react-router-dom';
import { AppPath, SettingsPath } from 'twenty-shared/types';

jest.mock(
  '@/navigation/states/lastVisitedViewPerObjectMetadataItemState',
  () => ({
    lastVisitedViewPerObjectMetadataItemState: { key: 'last-visited-views' },
  }),
);

jest.mock('@/object-metadata/states/objectMetadataItemsSelector', () => ({
  objectMetadataItemsSelector: { key: 'object-metadata-items' },
}));

jest.mock('@/views/states/selectors/viewsSelector', () => ({
  viewsSelector: { key: 'views' },
}));

const mockObjectViewsLoadEffect = jest.fn();

jest.mock('@/views/components/ObjectViewsLoadEffect', () => ({
  ObjectViewsLoadEffect: (props: { objectMetadataId: string }) => {
    mockObjectViewsLoadEffect(props);

    return null;
  },
}));

jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: ({ key }: { key: string }) => {
    if (key === 'last-visited-views') {
      return null;
    }

    if (key === 'object-metadata-items') {
      return [
        {
          id: 'company-object',
          namePlural: 'companies',
          nameSingular: 'company',
        },
        {
          id: 'person-object',
          namePlural: 'people',
          nameSingular: 'person',
        },
        {
          id: 'new-object',
          namePlural: 'new',
          nameSingular: 'new',
        },
        {
          id: 'chat-object',
          namePlural: 'inboxThreads',
          nameSingular: 'inboxThread',
        },
      ];
    }

    return [
      {
        id: 'company-view',
        objectMetadataId: 'company-object',
        type: 'TABLE',
      },
      {
        id: 'company-index-view',
        objectMetadataId: 'company-object',
        type: 'TABLE',
        key: 'INDEX',
      },
      {
        id: 'person-view',
        objectMetadataId: 'person-object',
        type: 'TABLE',
      },
    ];
  },
}));

jest.mock(
  '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue',
  () => ({
    useAtomFamilySelectorValue: () => true,
  }),
);

jest.mock('@/context-store/components/RouteContextStoreValuesEffect', () => ({
  RouteContextStoreValuesEffect: ({
    viewId,
    objectMetadataItem,
    isRecordIndexPage,
    isRecordShowPage,
  }: {
    viewId?: string;
    objectMetadataItem?: { id: string };
    isRecordIndexPage: boolean;
    isRecordShowPage: boolean;
  }) => (
    <div
      data-testid="route-context-store"
      data-view-id={viewId}
      data-object-metadata-id={objectMetadataItem?.id}
      data-is-record-index-page={isRecordIndexPage}
      data-is-record-show-page={isRecordShowPage}
    />
  ),
}));

jest.mock(
  '@/context-store/components/RouteContextStoreNativePageKeyEffect',
  () => ({
    RouteContextStoreNativePageKeyEffect: ({
      nativePageKey,
    }: {
      nativePageKey: string | null;
    }) => (
      <div
        data-testid="route-context-store-native-page-key"
        data-native-page-key={nativePageKey ?? 'none'}
      />
    ),
  }),
);

const MAIN_AND_SIDE_PANEL = ['main', 'side-panel'] as const;

const routeObjects: WorkspaceRouteObject[] = [
  {
    path: AppPath.RecordIndexPage,
    element: null,
    handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
  },
  {
    path: AppPath.RecordShowPage,
    element: null,
    handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
  },
  {
    path: AppPath.WorkflowIndexPage,
    element: null,
    handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
  },
  {
    path: AppPath.WorkflowCoreShowPage,
    element: null,
    handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
  },
  {
    path: AppPath.AiChat,
    element: null,
    handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
  },
  {
    path: AppPath.AgentIndexPage,
    element: null,
    handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
  },
  {
    path: AppPath.AgentShowPage,
    element: null,
    handle: { workspaceSurfaces: MAIN_AND_SIDE_PANEL },
  },
  {
    path: `/${AppPath.Settings}`,
    element: <Outlet />,
    children: [
      { path: SettingsPath.NewObject, element: null },
      { path: SettingsPath.ObjectNewFieldSelect, element: null },
    ],
  },
];

const mainSurfaceRouteObjects = getWorkspaceRouteObjectsForSurface({
  routeObjects,
  surface: 'main',
});

const sidePanelRouteObjects = getWorkspaceRouteObjectsForSurface({
  routeObjects,
  surface: 'side-panel',
});

const MainSurfaceRoutes = () =>
  useRoutes([
    {
      element: <WorkspaceRoutesLayout />,
      children: mainSurfaceRouteObjects,
    },
  ]);

const SidePanelHostLayout = () => (
  <>
    <Outlet />
    {useRoutes(
      [
        {
          element: <WorkspaceRoutesLayout />,
          children: sidePanelRouteObjects,
        },
      ],
      '/object/person/record-1',
    )}
  </>
);

const SidePanelHostRoutes = () =>
  useRoutes([
    { element: <SidePanelHostLayout />, children: mainSurfaceRouteObjects },
  ]);

const renderAt = (initialEntry: string, children: ReactNode) =>
  render(
    <WorkspaceRouteObjectsContext.Provider value={routeObjects}>
      <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>
    </WorkspaceRouteObjectsContext.Provider>,
  );

describe('RouteContextStoreEffects', () => {
  it('loads the views of the route object', () => {
    renderAt('/objects/companies', <MainSurfaceRoutes />);

    expect(mockObjectViewsLoadEffect).toHaveBeenLastCalledWith({
      objectMetadataId: 'company-object',
    });
  });

  it('accepts a query-param view owned by the route object', () => {
    renderAt('/objects/companies?viewId=company-view', <MainSurfaceRoutes />);

    expect(screen.getByTestId('route-context-store')).toHaveAttribute(
      'data-view-id',
      'company-view',
    );
  });

  it('falls back when the query-param view belongs to another object', () => {
    renderAt('/objects/companies?viewId=person-view', <MainSurfaceRoutes />);

    expect(screen.getByTestId('route-context-store')).toHaveAttribute(
      'data-view-id',
      'company-view',
    );
  });

  it('provides workflow index context on the core workflows page', () => {
    renderAt('/workflows', <MainSurfaceRoutes />);

    const routeContextStore = screen.getByTestId('route-context-store');

    expect(routeContextStore).not.toHaveAttribute('data-object-metadata-id');
    expect(routeContextStore).toHaveAttribute(
      'data-is-record-index-page',
      'true',
    );
    expect(routeContextStore).not.toHaveAttribute('data-view-id');
    expect(
      screen.getByTestId('route-context-store-native-page-key'),
    ).toHaveAttribute('data-native-page-key', 'workflows');
  });

  it('provides workflow context on the core workflow show page', () => {
    renderAt('/workflow/core-workflow-id', <MainSurfaceRoutes />);

    expect(screen.getByTestId('route-context-store')).not.toHaveAttribute(
      'data-object-metadata-id',
    );
    expect(screen.getByTestId('route-context-store')).toHaveAttribute(
      'data-is-record-index-page',
      'false',
    );
  });

  it('sets the workflows native page on the core workflow show page', () => {
    renderAt('/workflow/core-workflow-id', <MainSurfaceRoutes />);

    expect(
      screen.getByTestId('route-context-store-native-page-key'),
    ).toHaveAttribute('data-native-page-key', 'workflows');
  });

  it.each(['/agents', '/agent/core-agent-id'])(
    'sets the agents native page on %s',
    (pathname) => {
      renderAt(pathname, <MainSurfaceRoutes />);

      expect(
        screen.getByTestId('route-context-store-native-page-key'),
      ).toHaveAttribute('data-native-page-key', 'agents');
    },
  );

  it('clears the native page on record pages', () => {
    renderAt('/object/person/record-1', <MainSurfaceRoutes />);

    expect(
      screen.getByTestId('route-context-store-native-page-key'),
    ).toHaveAttribute('data-native-page-key', 'none');
  });

  it('treats the chat page as the record page of a chat', () => {
    renderAt('/chat/chat-id', <MainSurfaceRoutes />);

    const routeContextStore = screen.getByTestId('route-context-store');

    expect(routeContextStore).toHaveAttribute(
      'data-object-metadata-id',
      'chat-object',
    );
    expect(routeContextStore).toHaveAttribute(
      'data-is-record-show-page',
      'true',
    );
    expect(routeContextStore).not.toHaveAttribute('data-view-id');
  });

  it.each(['/agents', '/agent/agent-id'])(
    'clears the object on %s so the previous page object does not linger',
    (agentPath) => {
      renderAt(agentPath, <MainSurfaceRoutes />);

      const routeContextStore = screen.getByTestId('route-context-store');

      expect(routeContextStore).not.toHaveAttribute('data-object-metadata-id');
      expect(routeContextStore).toHaveAttribute(
        'data-is-record-index-page',
        'false',
      );
    },
  );

  it('resolves the object on settings object pages', () => {
    renderAt(
      '/settings/objects/companies/new-field/select',
      <MainSurfaceRoutes />,
    );

    expect(screen.getByTestId('route-context-store')).toHaveAttribute(
      'data-object-metadata-id',
      'company-object',
    );
  });

  it('does not read a static settings segment as an object name', () => {
    renderAt('/settings/objects/new', <MainSurfaceRoutes />);

    expect(screen.getByTestId('route-context-store')).not.toHaveAttribute(
      'data-object-metadata-id',
    );
  });

  it('resolves the side panel object from the panel location rather than the main surface route params', () => {
    renderAt('/objects/companies', <SidePanelHostRoutes />);

    expect(screen.getByTestId('route-context-store')).toHaveAttribute(
      'data-object-metadata-id',
      'person-object',
    );
  });
});
