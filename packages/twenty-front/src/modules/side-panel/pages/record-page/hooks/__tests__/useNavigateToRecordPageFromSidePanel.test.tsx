import { renderHook } from '@testing-library/react';
import { act, type ReactNode } from 'react';
import { type Store } from 'jotai/vanilla/store';
import {
  AppPath,
  StandardObjectNameSingular,
  SidePanelPages,
} from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { IconDotsVertical } from 'twenty-ui/icon';

import { INITIAL_PANE_PAGE_INSTANCE_ID } from '@/pane-page/constants/InitialPanePageInstanceId';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { computeRecordShowComponentInstanceId } from '@/object-record/record-show/utils/computeRecordShowComponentInstanceId';
import { useNavigateToRecordPageFromSidePanel } from '@/side-panel/pages/record-page/hooks/useNavigateToRecordPageFromSidePanel';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { getSidePanelCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getSidePanelCommandMenuDropdownIdFromCommandMenuId';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const navigateMock = jest.fn();
const closeSidePanelMenuMock = jest.fn();
const closeDropdownMock = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => navigateMock,
}));

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({
    closeSidePanelMenu: closeSidePanelMenuMock,
  }),
}));

jest.mock('@/ui/layout/dropdown/hooks/useCloseDropdown', () => ({
  useCloseDropdown: () => ({ closeDropdown: closeDropdownMock }),
}));

const PAGE_INSTANCE_ID = 'side-panel-page-instance-id';
const RECORD_ID = 'b1c2d3e4-0000-4000-8000-000000000000';

const renderNavigateToRecordPage = ({
  currentRoutedPath,
}: {
  currentRoutedPath?: string;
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
    },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <BaseWrapper>
      <ContextStoreComponentInstanceContext.Provider
        value={{ instanceId: INITIAL_PANE_PAGE_INSTANCE_ID }}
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
    const recordPath = `${getAppPath(
      AppPath.RecordShowPage,
      {
        objectNameSingular: StandardObjectNameSingular.Company,
        objectRecordId: RECORD_ID,
      },
      { viewId: 'company-view' },
    )}#files`;
    const { result } = renderNavigateToRecordPage({
      currentRoutedPath: recordPath,
    });

    act(() => {
      result.current.navigateToRecordPage({
        objectNameSingular: StandardObjectNameSingular.Company,
        recordId: RECORD_ID,
      });
    });

    expect(navigateMock).toHaveBeenCalledWith(recordPath, {
      surface: 'main',
      panePageInstanceId: PAGE_INSTANCE_ID,
    });
    expect(closeSidePanelMenuMock).toHaveBeenCalled();
    expect(closeDropdownMock).toHaveBeenCalledWith(
      getSidePanelCommandMenuDropdownIdFromCommandMenuId(
        `${computeRecordShowComponentInstanceId(RECORD_ID)}-${PAGE_INSTANCE_ID}`,
      ),
    );
  });

  it('uses the canonical timeline hash for a legacy record panel', () => {
    const { result } = renderNavigateToRecordPage({});

    act(() => {
      result.current.navigateToRecordPage({
        objectNameSingular: StandardObjectNameSingular.Company,
        recordId: RECORD_ID,
      });
    });

    expect(navigateMock).toHaveBeenCalledWith(
      `${getAppPath(AppPath.RecordShowPage, {
        objectNameSingular: StandardObjectNameSingular.Company,
        objectRecordId: RECORD_ID,
      })}#timeline`,
      { surface: 'main' },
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

      expect(navigateMock).toHaveBeenCalledWith(
        `${getAppPath(AppPath.RecordShowPage, {
          objectNameSingular,
          objectRecordId: RECORD_ID,
        })}#richText`,
        { surface: 'main' },
      );
    },
  );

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
