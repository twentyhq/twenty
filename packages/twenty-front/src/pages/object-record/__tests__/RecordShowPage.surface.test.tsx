import {
  FieldMetadataType,
  OpenRecordIn,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { ViewSortDirection } from '~/generated-metadata/graphql';
import { type To, Navigate, parsePath } from 'react-router-dom';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { createSplitViewPaneNavigation } from '@/object-record/record-split-view/utils/createSplitViewPaneNavigation';
import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { SplitViewHistoryStateContext } from '@/object-record/record-split-view/contexts/SplitViewHistoryStateContext';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { RecordShowPage } from '~/pages/object-record/RecordShowPage';
import { render, screen } from '@testing-library/react';

let mockObjectMetadataItems: { nameSingular: string; namePlural?: string }[] = [
  { nameSingular: 'person' },
];
let mockLocation: {
  pathname: string;
  search: string;
  hash: string;
  state: unknown;
};
let mockOpenRecordIn: OpenRecordIn;
let mockParameters = {
  objectNameSingular: 'person',
  objectRecordId: 'record-1',
};
let mockRecordResource: {
  record: { id: string } | undefined;
  loading: boolean;
  error: Error | undefined;
} = {
  record: { id: 'record-1' },
  loading: false,
  error: undefined,
};

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => mockParameters,
  useLocation: () => mockLocation,
  Navigate: jest.fn(({ to }: { to: To }) => (
    <div data-testid="navigate">
      {typeof to === 'string' ? to : to.pathname}
    </div>
  )),
}));

jest.mock('@/object-record/record-index/hooks/useResolveOpenRecordIn', () => ({
  useResolveOpenRecordIn: () => mockOpenRecordIn,
}));

jest.mock('@/object-core/utils/findCoreObjectShowPage', () => ({
  findCoreObjectShowPage: (objectNameSingular: string) =>
    objectNameSingular === 'workflow'
      ? ({ objectRecordId }: { objectRecordId: string }) => (
          <div data-testid="core-object-show-page">{objectRecordId}</div>
        )
      : undefined,
}));

jest.mock('@/object-record/record-show/hooks/useRecordShowPage', () => ({
  useRecordShowPage: () => ({
    objectNameSingular: 'person',
    objectRecordId: 'record-1',
  }),
}));

jest.mock(
  '@/object-record/record-show/hooks/useRecordShowPageResource',
  () => ({
    useRecordShowPageResource: () => mockRecordResource,
  }),
);

jest.mock('@/object-metadata/hooks/useObjectMetadataItems', () => ({
  useObjectMetadataItems: () => ({
    objectMetadataItems: mockObjectMetadataItems,
  }),
}));

jest.mock('@/ui/layout/page/components/WorkspaceRouteUnavailable', () => ({
  WorkspaceRouteUnavailable: () => <div data-testid="route-unavailable" />,
}));

jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: () => false,
}));

jest.mock(
  '@/object-record/components/RecordComponentInstanceContextsWrapper',
  () => ({
    RecordComponentInstanceContextsWrapper: ({
      children,
      componentInstanceId,
    }: {
      children: React.ReactNode;
      componentInstanceId: string;
    }) => (
      <div
        data-component-instance-id={componentInstanceId}
        data-testid="record-contexts"
      >
        {children}
      </div>
    ),
  }),
);

jest.mock(
  '@/object-record/record-show/components/PageLayoutRecordPageRenderer',
  () => ({
    PageLayoutRecordPageRenderer: () => <div data-testid="record-renderer" />,
  }),
);

jest.mock(
  '@/object-record/record-show/components/RecordShowPageSSESubscribeEffect',
  () => ({
    RecordShowPageSSESubscribeEffect: () => <div data-testid="record-sse" />,
  }),
);

jest.mock('@/ui/layout/page/components/PageCardLayout', () => ({
  PageCardLayout: ({
    children,
    header,
  }: {
    children: React.ReactNode;
    header: React.ReactNode;
  }) => (
    <div data-testid="page-card-layout">
      {header}
      {children}
    </div>
  ),
}));

jest.mock(
  '@/object-record/record-show/components/RecordShowPageHeader',
  () => ({
    RecordShowPageHeader: ({ children }: { children?: React.ReactNode }) => (
      <div data-testid="record-header">{children}</div>
    ),
  }),
);

jest.mock('@/object-record/record-show/components/RecordShowPageTitle', () => ({
  RecordShowPageTitle: () => <div data-testid="record-page-title" />,
}));

jest.mock('@/command-menu-item/components/RecordShowCommandMenu', () => ({
  RecordShowCommandMenu: () => <div data-testid="main-command-menu" />,
}));

jest.mock('@/side-panel/components/SidePanelToggleButton', () => ({
  SidePanelToggleButton: () => <div data-testid="side-panel-toggle" />,
}));

describe('RecordShowPage workspace surface composition', () => {
  beforeEach(() => {
    mockOpenRecordIn = OpenRecordIn.RECORD_PAGE;
    mockLocation = {
      pathname: '/object/person/record-1',
      search: '',
      hash: '',
      state: null,
    };
    mockObjectMetadataItems = [{ nameSingular: 'person' }];
    mockParameters = {
      objectNameSingular: 'person',
      objectRecordId: 'record-1',
    };
    mockRecordResource = {
      record: { id: 'record-1' },
      loading: false,
      error: undefined,
    };
  });

  it('keeps the surviving record open when closing a split and still redirects a direct visit', () => {
    mockOpenRecordIn = OpenRecordIn.SPLIT_VIEW;
    mockObjectMetadataItems = [
      { nameSingular: 'person', namePlural: 'people' },
    ];
    const paneLocations = getSplitViewPaneLocations({
      pathname: '/object/person/record-1/split/object/company/acme',
      search: '',
      hash: '',
    });
    assertIsDefinedOrThrow(paneLocations);

    const { closeSecondPane } = createSplitViewPaneNavigation({
      pane: 'second',
      splitView: { paneLocations, splitViewHistoryState: {} },
      appNavigator: {
        push: (to, state) => {
          const path = typeof to === 'string' ? parsePath(to) : to;
          mockLocation = {
            pathname: path.pathname ?? '',
            search: path.search ?? '',
            hash: path.hash ?? '',
            state,
          };
        },
        replace: jest.fn(),
      },
    });

    closeSecondPane();
    const { rerender } = render(<RecordShowPage />);
    expect(mockLocation.pathname).toBe('/object/person/record-1');
    expect(screen.getByTestId('record-renderer')).toBeInTheDocument();

    mockLocation = {
      ...mockLocation,
      search: '?viewId=team',
      hash: '#activity',
      state: null,
    };
    rerender(<RecordShowPage />);
    expect(screen.getByTestId('navigate')).toHaveTextContent(
      '/objects/people/split/object/person/record-1?viewId=team&split.viewId=team&splitHash=activity',
    );
  });

  it('transfers the expanded panel record’s parent list to its destination pane', () => {
    mockOpenRecordIn = OpenRecordIn.SPLIT_VIEW;
    mockObjectMetadataItems = [
      { nameSingular: 'person', namePlural: 'people' },
    ];
    const parentView: RecordShowParentView = {
      parentViewComponentId: 'filtered-people',
      parentViewObjectNameSingular: 'person',
      parentViewFilters: [
        {
          id: 'my-people',
          fieldMetadataId: 'owner',
          value: 'me',
          displayValue: 'Me',
          label: 'Owner',
          type: FieldMetadataType.TEXT,
          operand: ViewFilterOperand.IS,
        },
      ],
      parentViewFilterGroups: [],
      parentViewSorts: [
        {
          id: 'by-name',
          fieldMetadataId: 'name',
          direction: ViewSortDirection.ASC,
        },
      ],
    };
    render(
      <SplitViewHistoryStateContext.Provider
        value={{ parentViews: { first: parentView } }}
      >
        <RecordShowPage />
      </SplitViewHistoryStateContext.Provider>,
    );

    const redirect = jest.mocked(Navigate).mock.lastCall?.[0];
    expect(redirect?.to).toBe('/objects/people/split/object/person/record-1');
    expect(getSplitViewHistoryState(redirect?.state).parentViews).toEqual({
      second: parentView,
    });
  });

  it('honors the opening preference for a workflow with a core show page', () => {
    mockParameters = {
      objectNameSingular: 'workflow',
      objectRecordId: 'workspace-workflow-1',
    };
    mockLocation.pathname = '/object/workflow/workspace-workflow-1';
    mockObjectMetadataItems = [
      { nameSingular: 'workflow', namePlural: 'workflows' },
    ];

    const { rerender } = render(<RecordShowPage />);

    expect(screen.getByTestId('core-object-show-page')).toHaveTextContent(
      'workspace-workflow-1',
    );

    mockOpenRecordIn = OpenRecordIn.SPLIT_VIEW;
    rerender(<RecordShowPage />);

    expect(screen.getByTestId('navigate')).toHaveTextContent(
      '/objects/workflows/split/object/workflow/workspace-workflow-1',
    );
  });

  it('keeps the existing main-page chrome and canonical renderer', () => {
    render(<RecordShowPage />);

    expect(screen.getByTestId('record-contexts')).toHaveAttribute(
      'data-component-instance-id',
      'record-show-record-1',
    );
    expect(screen.getByTestId('page-card-layout')).toBeInTheDocument();
    expect(screen.getByTestId('record-page-title')).toBeInTheDocument();
    expect(screen.getByTestId('record-header')).toBeInTheDocument();
    expect(screen.getByTestId('main-command-menu')).toBeInTheDocument();
    expect(screen.getByTestId('side-panel-toggle')).toBeInTheDocument();
    expect(screen.getByTestId('record-renderer')).toBeInTheDocument();
  });

  it('uses the canonical renderer and header on a secondary surface', () => {
    render(
      <WorkspaceSurfaceContext.Provider
        value={{
          type: 'side-panel',
          instanceId: 'side-panel-page-1',
          ownsRouteLocation: true,
        }}
      >
        <RecordShowPage />
      </WorkspaceSurfaceContext.Provider>,
    );

    expect(screen.getByTestId('record-contexts')).toHaveAttribute(
      'data-component-instance-id',
      'record-show-record-1-side-panel-page-1',
    );
    expect(screen.getByTestId('record-header')).toBeInTheDocument();
    expect(screen.getByTestId('page-card-layout')).toBeInTheDocument();
    expect(screen.getByTestId('record-page-title')).toBeInTheDocument();
    expect(screen.queryByTestId('main-command-menu')).not.toBeInTheDocument();
    expect(screen.queryByTestId('side-panel-toggle')).not.toBeInTheDocument();
    expect(screen.getByTestId('record-renderer')).toBeInTheDocument();
    expect(screen.getByTestId('record-sse')).toBeInTheDocument();
  });

  it('renders a panel-local fallback for a removed object', () => {
    mockObjectMetadataItems = [];

    render(
      <WorkspaceSurfaceContext.Provider
        value={{
          type: 'side-panel',
          instanceId: 'side-panel-page-1',
          ownsRouteLocation: true,
        }}
      >
        <RecordShowPage />
      </WorkspaceSurfaceContext.Provider>,
    );

    expect(screen.getByTestId('route-unavailable')).toBeInTheDocument();
    expect(screen.queryByTestId('record-renderer')).not.toBeInTheDocument();
  });

  it.each([
    {
      label: 'missing',
      resource: { record: undefined, loading: false, error: undefined },
    },
    {
      label: 'failed',
      resource: {
        record: undefined,
        loading: false,
        error: new Error('Not found'),
      },
    },
  ])('contains a $label record resource in the panel', ({ resource }) => {
    mockRecordResource = resource;

    render(
      <WorkspaceSurfaceContext.Provider
        value={{
          type: 'side-panel',
          instanceId: 'side-panel-page-1',
          ownsRouteLocation: true,
        }}
      >
        <RecordShowPage />
      </WorkspaceSurfaceContext.Provider>,
    );

    expect(screen.getByTestId('route-unavailable')).toBeInTheDocument();
    expect(screen.queryByTestId('record-renderer')).not.toBeInTheDocument();
  });

  it.each([
    {
      label: 'missing',
      resource: { record: undefined, loading: false, error: undefined },
    },
    {
      label: 'failed',
      resource: {
        record: undefined,
        loading: false,
        error: new Error('Not found'),
      },
    },
  ])('contains a $label record resource on the main page', ({ resource }) => {
    mockRecordResource = resource;

    render(<RecordShowPage />);

    expect(screen.getByTestId('route-unavailable')).toBeInTheDocument();
    expect(screen.queryByTestId('record-renderer')).not.toBeInTheDocument();
  });

  it('keeps the main page while its record is loading', () => {
    mockRecordResource = { record: undefined, loading: true, error: undefined };

    render(<RecordShowPage />);

    expect(screen.getByTestId('record-renderer')).toBeInTheDocument();
    expect(screen.queryByTestId('route-unavailable')).not.toBeInTheDocument();
  });
});
