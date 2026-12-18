import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { RecordIndexPage } from '~/pages/object-record/RecordIndexPage';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

let mockObjectNamePlural = 'people';
let mockIsInboxEnabled = false;
let mockCurrentObjectMetadataItemId = 'person-object-metadata-id';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ objectNamePlural: mockObjectNamePlural }),
}));

jest.mock(
  '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue',
  () => ({
    useAtomComponentStateValue: () => mockCurrentObjectMetadataItemId,
  }),
);

jest.mock('@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue', () => ({
  useAtomFamilyStateValue: () => ({ status: 'up-to-date' }),
}));

jest.mock('@/object-metadata/hooks/useObjectMetadataItems', () => ({
  useObjectMetadataItems: () => ({
    objectMetadataItems: [
      {
        id: 'person-object-metadata-id',
        nameSingular: 'person',
        namePlural: 'people',
      },
      {
        id: 'inbox-thread-object-metadata-id',
        nameSingular: 'inboxThread',
        namePlural: 'inboxThreads',
      },
    ],
  }),
}));

jest.mock(
  '@/metadata-store/states/areMetadataItemRelationsFullyLoadedFamilySelector',
  () => {
    const { atom } = jest.requireActual('jotai');
    const fullyLoadedAtom = atom(true);

    return {
      areMetadataItemRelationsFullyLoadedFamilySelector: {
        type: 'FamilySelector',
        key: 'areMetadataItemRelationsFullyLoadedFamilySelectorTestMock',
        selectorFamily: () => fullyLoadedAtom,
      },
    };
  },
);

jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: () => mockIsInboxEnabled,
}));

jest.mock('@/views/view-picker/hooks/useViewPickerVisibleViews', () => ({
  useViewPickerVisibleViews: () => ({
    currentView: { id: 'open' },
    visibleViews: [{ id: 'open' }],
  }),
}));

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: () => true,
}));

jest.mock(
  '@/object-record/record-index/components/RecordIndexContainerGater',
  () => ({
    RecordIndexContainerGater: () => <div data-testid="record-index-gater" />,
  }),
);

jest.mock('@/ui/layout/page/components/PageContainer', () => ({
  PageContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="page-container">{children}</div>
  ),
}));

jest.mock('@/ui/layout/page/components/WorkspaceRouteUnavailable', () => ({
  WorkspaceRouteUnavailable: () => <div data-testid="route-unavailable" />,
}));

jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: () => ({}),
}));

describe('RecordIndexPage workspace surface composition', () => {
  beforeEach(() => {
    mockObjectNamePlural = 'people';
    mockIsInboxEnabled = false;
    mockCurrentObjectMetadataItemId = 'person-object-metadata-id';
  });

  it('keeps the main page container', () => {
    render(
      <MemoryRouter>
        <RecordIndexPage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('page-container')).toBeInTheDocument();
    expect(screen.getByTestId('record-index-gater')).toBeInTheDocument();
  });

  it.each([
    { isInboxEnabled: false, viewId: 'open', expected: 'route-unavailable' },
    { isInboxEnabled: true, viewId: 'revoked', expected: 'route-unavailable' },
    { isInboxEnabled: true, viewId: 'open', expected: 'record-index-gater' },
  ])(
    'shows $expected for Inbox view $viewId with Inbox enabled $isInboxEnabled',
    ({ isInboxEnabled, viewId, expected }) => {
      mockObjectNamePlural = 'inboxThreads';
      mockCurrentObjectMetadataItemId = 'inbox-thread-object-metadata-id';
      mockIsInboxEnabled = isInboxEnabled;

      render(
        <MemoryRouter
          initialEntries={[`/objects/inboxThreads?viewId=${viewId}`]}
        >
          <RecordIndexPage />
        </MemoryRouter>,
      );

      expect(screen.getByTestId(expected)).toBeInTheDocument();
    },
  );

  it('renders a panel-local fallback for a removed object', () => {
    mockObjectNamePlural = 'removedObjects';

    render(
      <WorkspaceSurfaceContext.Provider
        value={{
          type: 'side-panel',
          instanceId: 'side-panel-page-1',
          ownsRouteLocation: true,
        }}
      >
        <MemoryRouter>
          <RecordIndexPage />
        </MemoryRouter>
      </WorkspaceSurfaceContext.Provider>,
    );

    expect(screen.getByTestId('route-unavailable')).toBeInTheDocument();
    expect(screen.queryByTestId('record-index-gater')).not.toBeInTheDocument();
  });
});
