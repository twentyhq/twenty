import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import {
  AppPath,
  FeatureFlagKey,
  NavigationMenuItemType,
} from 'twenty-shared/types';

import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { lastClickedNavigationMenuItemIdState } from '@/navigation-menu-item/common/states/lastClickedNavigationMenuItemIdState';
import { useIdentifyActiveNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useIdentifyActiveNavigationMenuItems';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';
import { setTestViewsInMetadataStore } from '~/testing/utils/setTestViewsInMetadataStore';

const PEOPLE_VIEW_ID = 'people-view-id';

const WORKFLOWS_NATIVE_PAGE_ITEM: NavigationMenuItem = {
  id: 'workflows-native-page-item',
  type: NavigationMenuItemType.NATIVE_PAGE,
  nativePageKey: 'workflows',
  position: 0,
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

const PEOPLE_VIEW_ITEM: NavigationMenuItem = {
  id: 'people-view-item',
  type: NavigationMenuItemType.VIEW,
  viewId: PEOPLE_VIEW_ID,
  position: 1,
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

const WORKFLOWS_LINK_ITEM: NavigationMenuItem = {
  id: 'workflows-link-item',
  type: NavigationMenuItemType.LINK,
  link: '/workflows',
  position: 2,
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

const renderUseIdentifyActiveNavigationMenuItems = (pathname: string) => {
  jotaiStore.set(metadataStoreState.atomFamily('navigationMenuItems'), {
    current: [
      WORKFLOWS_NATIVE_PAGE_ITEM,
      PEOPLE_VIEW_ITEM,
      WORKFLOWS_LINK_ITEM,
    ],
    draft: [],
    status: 'up-to-date',
  });
  jotaiStore.set(
    contextStoreCurrentViewIdComponentState.atomFamily({
      instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
    }),
    PEOPLE_VIEW_ID,
  );

  const wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={jotaiStore}>
      <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
    </JotaiProvider>
  );

  return renderHook(() => useIdentifyActiveNavigationMenuItems(), { wrapper })
    .result.current.activeNavigationMenuItemIds;
};

describe('useIdentifyActiveNavigationMenuItems', () => {
  beforeEach(() => {
    jotaiStore.set(currentWorkspaceState.atom, null);
  });

  it('highlights the native page and links to it, not the view left in the context store', () => {
    expect(renderUseIdentifyActiveNavigationMenuItems('/workflows')).toEqual([
      WORKFLOWS_NATIVE_PAGE_ITEM.id,
      WORKFLOWS_LINK_ITEM.id,
    ]);
  });

  it('highlights the view off native pages', () => {
    expect(
      renderUseIdentifyActiveNavigationMenuItems('/objects/people'),
    ).toEqual([PEOPLE_VIEW_ITEM.id]);
  });

  it.each([
    ['the sidebar', '&singleView=true', [PEOPLE_VIEW_ITEM.id]],
    ['its object page', '', []],
  ])(
    'with All views on, handles a view opened from %s',
    (_, singleViewParameter, expectedItemIds) => {
      jotaiStore.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [
          { key: FeatureFlagKey.IS_ALL_VIEWS_ENABLED, value: true },
        ],
      });

      expect(
        renderUseIdentifyActiveNavigationMenuItems(
          `/objects/people?viewId=${PEOPLE_VIEW_ID}${singleViewParameter}`,
        ),
      ).toEqual(expectedItemIds);
    },
  );

  it.each([
    ['the view', true, PEOPLE_VIEW_ITEM.id],
    ['the object', false, 'people-object-item'],
  ])(
    'highlights %s on a record page when its view was opened alone: %s',
    (_, isParentSingleView, expectedItemId) => {
      const store = createStore();
      const personObjectMetadataItem =
        getMockObjectMetadataItemOrThrow('person');

      setTestObjectMetadataItemsInMetadataStore(store, [
        personObjectMetadataItem,
      ]);
      setTestViewsInMetadataStore(store, [
        {
          ...mockedViews[0],
          id: PEOPLE_VIEW_ID,
          objectMetadataId: personObjectMetadataItem.id,
        },
      ]);
      store.set(metadataStoreState.atomFamily('navigationMenuItems'), {
        current: [
          PEOPLE_VIEW_ITEM,
          {
            ...PEOPLE_VIEW_ITEM,
            id: 'people-object-item',
            type: NavigationMenuItemType.OBJECT,
            viewId: null,
            targetObjectMetadataId: personObjectMetadataItem.id,
          },
        ],
        draft: [],
        status: 'up-to-date',
      });
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [
          { key: FeatureFlagKey.IS_ALL_VIEWS_ENABLED, value: true },
        ],
      });
      store.set(lastClickedNavigationMenuItemIdState.atom, PEOPLE_VIEW_ITEM.id);
      store.set(
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
        }),
        {
          parentViewId: PEOPLE_VIEW_ID,
          isParentSingleView,
          parentViewComponentId: 'record-index',
          parentViewObjectNameSingular: 'person',
          parentViewFilterGroups: [],
          parentViewFilters: [],
          parentViewSorts: [],
        },
      );

      const { result } = renderHook(
        () => useIdentifyActiveNavigationMenuItems(),
        {
          wrapper: ({ children }: { children: ReactNode }) => (
            <JotaiProvider store={store}>
              <MemoryRouter initialEntries={['/object/person/record']}>
                <WorkspaceRouteObjectsContext.Provider
                  value={[
                    {
                      path: AppPath.RecordShowPage,
                      element: null,
                      handle: { workspaceSurfaces: ['main'] },
                    },
                  ]}
                >
                  {children}
                </WorkspaceRouteObjectsContext.Provider>
              </MemoryRouter>
            </JotaiProvider>
          ),
        },
      );

      expect(result.current.activeNavigationMenuItemIds).toEqual([
        expectedItemId,
      ]);
    },
  );
});
