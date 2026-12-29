import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import {
  AppPath,
  FeatureFlagKey,
  NavigationMenuItemType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { useIdentifyActiveNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useIdentifyActiveNavigationMenuItems';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  type NavigationMenuItem,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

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

const INBOX_ITEM: NavigationMenuItem = {
  id: 'inbox-item',
  type: NavigationMenuItemType.SECTION,
  builtInSectionKey: 'aiChatInbox',
  position: 3,
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

const INBOX_THREAD_OBJECT_METADATA_ITEM = {
  ...getMockObjectMetadataItemOrThrow('person'),
  nameSingular: StandardObjectNameSingular.InboxThread,
  namePlural: 'inboxThreads',
};

const renderUseIdentifyActiveNavigationMenuItems = ({
  pathname,
  navigationMenuItems = [
    WORKFLOWS_NATIVE_PAGE_ITEM,
    PEOPLE_VIEW_ITEM,
    WORKFLOWS_LINK_ITEM,
  ],
}: {
  pathname: string;
  navigationMenuItems?: NavigationMenuItem[];
}) => {
  jotaiStore.set(metadataStoreState.atomFamily('navigationMenuItems'), {
    current: navigationMenuItems,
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
      <WorkspaceRouteObjectsContext.Provider
        value={[{ path: AppPath.RecordIndexPage }]}
      >
        <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
      </WorkspaceRouteObjectsContext.Provider>
    </JotaiProvider>
  );

  return renderHook(() => useIdentifyActiveNavigationMenuItems(), { wrapper })
    .result.current;
};

describe('useIdentifyActiveNavigationMenuItems', () => {
  beforeEach(() => {
    jotaiStore.set(currentWorkspaceState.atom, null);
  });

  it('highlights the native page and links to it, not the view left in the context store', () => {
    expect(
      renderUseIdentifyActiveNavigationMenuItems({ pathname: '/workflows' })
        .activeNavigationMenuItemIds,
    ).toEqual([WORKFLOWS_NATIVE_PAGE_ITEM.id, WORKFLOWS_LINK_ITEM.id]);
  });

  it('highlights the view off native pages', () => {
    expect(
      renderUseIdentifyActiveNavigationMenuItems({
        pathname: '/objects/people',
      }).activeNavigationMenuItemIds,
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
        renderUseIdentifyActiveNavigationMenuItems({
          pathname: `/objects/people?viewId=${PEOPLE_VIEW_ID}${singleViewParameter}`,
        }).activeNavigationMenuItemIds,
      ).toEqual(expectedItemIds);
    },
  );

  it.each([
    ['skips the Opened section when Inbox is', [INBOX_ITEM], null],
    [
      'opens the object when Inbox is not',
      [],
      INBOX_THREAD_OBJECT_METADATA_ITEM.id,
    ],
  ])(
    'on an inbox thread page, %s in the menu',
    (_, navigationMenuItems, expectedObjectMetadataId) => {
      jotaiStore.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [
          { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: true },
        ],
      });
      jotaiStore.set(currentUserWorkspaceState.atom, {
        ...mockedUserData.currentUserWorkspace,
        permissionFlags: [PermissionFlagType.AI],
      });
      setTestObjectMetadataItemsInMetadataStore(jotaiStore, [
        INBOX_THREAD_OBJECT_METADATA_ITEM,
      ]);

      expect(
        renderUseIdentifyActiveNavigationMenuItems({
          pathname: '/objects/inboxThreads',
          navigationMenuItems,
        }).objectMetadataIdForOpenedSection,
      ).toBe(expectedObjectMetadataId);
    },
  );
});
