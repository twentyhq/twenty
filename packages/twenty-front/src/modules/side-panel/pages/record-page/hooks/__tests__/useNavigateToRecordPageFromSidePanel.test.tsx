import { renderHook } from '@testing-library/react';
import { act, type ReactNode } from 'react';
import { type Store } from 'jotai/vanilla/store';
import {
  AppPath,
  StandardObjectNameSingular,
  SidePanelPages,
} from 'twenty-shared/types';
import { IconDotsVertical } from 'twenty-ui/icon';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { computeRecordShowComponentInstanceId } from '@/object-record/record-show/utils/computeRecordShowComponentInstanceId';
import { useNavigateToRecordPageFromSidePanel } from '@/side-panel/pages/record-page/hooks/useNavigateToRecordPageFromSidePanel';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { getSidePanelCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getSidePanelCommandMenuDropdownIdFromCommandMenuId';
import { type useNavigateApp } from '~/hooks/useNavigateApp';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const MAIN_PANE_PAGE_ID = 'main-pane-page-id';

const navigateAppMock = jest.fn<
  void,
  Parameters<ReturnType<typeof useNavigateApp>>
>((_to, _params, _queryParams, options) =>
  options?.onDestinationPageInitialization?.(MAIN_PANE_PAGE_ID),
);
const closeSidePanelMenuMock = jest.fn();
const closeDropdownMock = jest.fn();

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => navigateAppMock,
}));

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({
    closeSidePanelMenu: closeSidePanelMenuMock,
  }),
}));

jest.mock('@/ui/layout/dropdown/hooks/useCloseDropdown', () => ({
  useCloseDropdown: () => ({ closeDropdown: closeDropdownMock }),
}));

jest.mock('@/page-layout/utils/getRecordPageTabListInstanceId', () => ({
  getRecordPageTabListInstanceId: ({
    sidePanelPageInstanceId,
  }: {
    sidePanelPageInstanceId?: string;
  }) =>
    sidePanelPageInstanceId === undefined
      ? 'record-page-tabs'
      : `record-page-tabs-${sidePanelPageInstanceId}`,
}));

const PAGE_INSTANCE_ID = 'side-panel-page-instance-id';
const RECORD_ID = 'b1c2d3e4-0000-4000-8000-000000000000';

const renderNavigateToRecordPage = ({
  currentRoutedPath,
  parentView,
}: {
  currentRoutedPath?: string;
  parentView?: { parentViewObjectNameSingular: string };
}) => {
  let store: Store;

  const BaseWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
    onInitializeJotaiStore: (initializedStore) => {
      store = initializedStore;

      if (currentRoutedPath !== undefined) {
        const parsedUrl = new URL(currentRoutedPath, 'https://twenty.test');
        initializedStore.set(sidePanelNavigationStackState.atom, [
          {
            page: SidePanelPages.RoutedPage,
            pageTitle: 'Company',
            pageIcon: IconDotsVertical,
            pageId: PAGE_INSTANCE_ID,
            routedLocation: {
              pathname: parsedUrl.pathname,
              search: parsedUrl.search,
              hash: parsedUrl.hash,
              state: null,
              key: 'record-route',
            },
          },
        ]);
      }

      if (parentView !== undefined) {
        // The peek read it from the panel page; expanding is what moves it to the main one
        initializedStore.set(
          contextStoreRecordShowParentViewComponentState.atomFamily({
            instanceId: PAGE_INSTANCE_ID,
          }),
          parentView as never,
        );
      }
    },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <BaseWrapper>
      <ContextStoreComponentInstanceContext.Provider
        value={{ instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID }}
      >
        <SidePanelPageComponentInstanceContext.Provider
          value={{ instanceId: PAGE_INSTANCE_ID }}
        >
          <WorkspaceSurfaceContext.Provider
            value={{
              type: 'side-panel',
              instanceId: PAGE_INSTANCE_ID,
              ownsRouteLocation: true,
            }}
          >
            {children}
          </WorkspaceSurfaceContext.Provider>
        </SidePanelPageComponentInstanceContext.Provider>
      </ContextStoreComponentInstanceContext.Provider>
    </BaseWrapper>
  );

  const { result } = renderHook(() => useNavigateToRecordPageFromSidePanel(), {
    wrapper,
  });

  return { result, getStore: () => store };
};

describe('useNavigateToRecordPageFromSidePanel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('expands the canonical routed record path, including query and tab hash', () => {
    const { result } = renderNavigateToRecordPage({
      currentRoutedPath: `/object/${StandardObjectNameSingular.Company}/${RECORD_ID}?viewId=company-view#files`,
    });

    act(() => {
      result.current.navigateToRecordPage({
        objectNameSingular: StandardObjectNameSingular.Company,
        recordId: RECORD_ID,
      });
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.RecordShowPage,
      {
        objectNameSingular: StandardObjectNameSingular.Company,
        objectRecordId: RECORD_ID,
      },
      { viewId: 'company-view' },
      {
        surface: 'main',
        hash: '#files',
        state: { returnLocation: '/' },
        onDestinationPageInitialization: expect.any(Function),
      },
    );
    expect(closeSidePanelMenuMock).toHaveBeenCalled();
    expect(closeDropdownMock).toHaveBeenCalledWith(
      getSidePanelCommandMenuDropdownIdFromCommandMenuId(
        `${computeRecordShowComponentInstanceId(RECORD_ID)}-${PAGE_INSTANCE_ID}`,
      ),
    );
  });

  it.each([
    { panelTabId: 'files', expectedTabId: 'files' },
    { panelTabId: null, expectedTabId: null },
  ])(
    'opens the full page on the panel tab $panelTabId instead of its remembered tab',
    ({ panelTabId, expectedTabId }) => {
      const { result, getStore } = renderNavigateToRecordPage({
        currentRoutedPath: `/object/${StandardObjectNameSingular.Company}/${RECORD_ID}`,
      });
      const fullPageTabAtom = activeTabIdComponentState.atomFamily({
        instanceId: 'record-page-tabs',
      });

      getStore().set(fullPageTabAtom, 'tasks');
      getStore().set(
        activeTabIdComponentState.atomFamily({
          instanceId: `record-page-tabs-${PAGE_INSTANCE_ID}`,
        }),
        panelTabId,
      );

      act(() => {
        result.current.navigateToRecordPage({
          objectNameSingular: StandardObjectNameSingular.Company,
          recordId: RECORD_ID,
        });
      });

      expect(getStore().get(fullPageTabAtom)).toBe(expectedTabId);
    },
  );

  it('keeps the full page tab when the full page already shows the record', () => {
    const recordPath = `/object/${StandardObjectNameSingular.Company}/${RECORD_ID}`;
    const { result, getStore } = renderNavigateToRecordPage({
      currentRoutedPath: recordPath,
    });
    const fullPageTabAtom = activeTabIdComponentState.atomFamily({
      instanceId: 'record-page-tabs',
    });

    window.history.pushState({}, '', recordPath);
    getStore().set(fullPageTabAtom, 'tasks');

    act(() => {
      result.current.navigateToRecordPage({
        objectNameSingular: StandardObjectNameSingular.Company,
        recordId: RECORD_ID,
      });
    });

    window.history.pushState({}, '', '/');

    expect(getStore().get(fullPageTabAtom)).toBe('tasks');
  });

  it('uses the canonical timeline hash for a legacy record panel', () => {
    const { result } = renderNavigateToRecordPage({});

    act(() => {
      result.current.navigateToRecordPage({
        objectNameSingular: StandardObjectNameSingular.Company,
        recordId: RECORD_ID,
      });
    });

    expect(navigateAppMock).toHaveBeenCalledWith(
      AppPath.RecordShowPage,
      {
        objectNameSingular: StandardObjectNameSingular.Company,
        objectRecordId: RECORD_ID,
      },
      undefined,
      {
        surface: 'main',
        hash: '#timeline',
        state: { returnLocation: '/' },
        onDestinationPageInitialization: expect.any(Function),
      },
    );
  });

  it.each([StandardObjectNameSingular.Note, StandardObjectNameSingular.Task])(
    'should open the rich text tab for %s when the side panel is on its home tab',
    (objectNameSingular) => {
      const { result } = renderNavigateToRecordPage({});

      act(() => {
        result.current.navigateToRecordPage({
          objectNameSingular,
          recordId: RECORD_ID,
        });
      });

      expect(navigateAppMock).toHaveBeenCalledWith(
        AppPath.RecordShowPage,
        { objectNameSingular, objectRecordId: RECORD_ID },
        undefined,
        {
          surface: 'main',
          hash: '#richText',
          state: { returnLocation: '/' },
          onDestinationPageInitialization: expect.any(Function),
        },
      );
    },
  );

  it('should not carry the parent view of another object to the main page', () => {
    const { result, getStore } = renderNavigateToRecordPage({
      parentView: {
        parentViewObjectNameSingular: StandardObjectNameSingular.Person,
      },
    });

    act(() => {
      result.current.navigateToRecordPage({
        objectNameSingular: StandardObjectNameSingular.Company,
        recordId: RECORD_ID,
      });
    });

    expect(
      getStore().get(
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: MAIN_PANE_PAGE_ID,
        }),
      ),
    ).toBeUndefined();
  });

  it('should carry the parent view of the same object to the main page', () => {
    const parentView = {
      parentViewObjectNameSingular: StandardObjectNameSingular.Company,
    };

    const { result, getStore } = renderNavigateToRecordPage({
      parentView,
    });

    act(() => {
      result.current.navigateToRecordPage({
        objectNameSingular: StandardObjectNameSingular.Company,
        recordId: RECORD_ID,
      });
    });

    expect(
      getStore().get(
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: MAIN_PANE_PAGE_ID,
        }),
      ),
    ).toMatchObject(parentView);
  });

  it('keeps the side panel navigation stack until close cleanup runs', () => {
    const { result, getStore } = renderNavigateToRecordPage({});

    getStore().set(sidePanelNavigationStackState.atom, [
      { page: 'view-record', pageTitle: 'Company', pageId: 'x' },
    ] as never);

    act(() => {
      result.current.navigateToRecordPage({
        objectNameSingular: StandardObjectNameSingular.Company,
        recordId: RECORD_ID,
      });
    });

    expect(getStore().get(sidePanelNavigationStackState.atom)).toEqual([
      { page: 'view-record', pageTitle: 'Company', pageId: 'x' },
    ]);
    expect(closeSidePanelMenuMock).toHaveBeenCalled();
  });
});
