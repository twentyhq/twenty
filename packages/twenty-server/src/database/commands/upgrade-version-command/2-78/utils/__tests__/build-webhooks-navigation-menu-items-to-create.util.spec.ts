import { NavigationMenuItemType } from 'twenty-shared/types';

import { AUTOMATIONS_NAVIGATION_MENU_ITEMS } from 'src/database/commands/upgrade-version-command/2-77/constants/automations-navigation-menu-items.constant';
import { buildWebhooksNavigationMenuItemsToCreate } from 'src/database/commands/upgrade-version-command/2-78/utils/build-webhooks-navigation-menu-items-to-create.util';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';

const buildItem = (
  item: Partial<FlatNavigationMenuItem> & { id: string },
): FlatNavigationMenuItem => ({
  universalIdentifier: item.id,
  type: NavigationMenuItemType.OBJECT,
  nativePageKey: null,
  parentId: null,
  parentUniversalIdentifier: null,
  position: 0,
  name: null,
  icon: null,
  color: null,
  link: null,
  builtInSectionKey: null,
  visibleItemLimit: null,
  conditionalAvailability: null,
  isActive: true,
  overrides: null,
  userWorkspaceId: null,
  targetRecordId: null,
  targetObjectMetadataId: null,
  targetObjectMetadataUniversalIdentifier: null,
  viewId: null,
  viewUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  agentChatChannelId: null,
  agentChatChannelUniversalIdentifier: null,
  workflowId: null,
  workflowUniversalIdentifier: null,
  agentId: null,
  agentUniversalIdentifier: null,
  workspaceId: 'workspace',
  applicationId: 'custom-app',
  applicationUniversalIdentifier: 'custom-app-uid',
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
  ...item,
});

const section = buildItem({
  id: 'section',
  universalIdentifier:
    AUTOMATIONS_NAVIGATION_MENU_ITEMS.workspaceSectionUniversalIdentifier,
  type: NavigationMenuItemType.SECTION,
});

const folder = buildItem({
  id: 'folder',
  universalIdentifier:
    AUTOMATIONS_NAVIGATION_MENU_ITEMS.folder.universalIdentifier,
  type: NavigationMenuItemType.FOLDER,
  name: 'Automations',
  parentId: 'section',
  position: 6,
});

const functions = buildItem({
  id: 'functions',
  type: NavigationMenuItemType.NATIVE_PAGE,
  nativePageKey: 'functions',
  parentId: 'folder',
  position: 2,
});

const build = (navigationMenuItems: FlatNavigationMenuItem[]) =>
  buildWebhooksNavigationMenuItemsToCreate({
    navigationMenuItems,
    webhooksNavigationMenuItemId: 'webhooks',
    ownerApplication: {
      id: 'standard-app',
      universalIdentifier: 'standard-app-uid',
    },
    workspaceId: 'workspace',
    now: '2026-12-30T00:00:00.000Z',
  });

describe('buildWebhooksNavigationMenuItemsToCreate', () => {
  it('should add Webhooks at the end of the Automations folder', () => {
    expect(build([section, folder, functions])).toMatchObject([
      {
        type: NavigationMenuItemType.NATIVE_PAGE,
        nativePageKey: 'webhooks',
        parentId: 'folder',
        position: 3,
        applicationId: 'standard-app',
      },
    ]);
  });

  it('should add Webhooks at the end of the workspace section without a folder', () => {
    expect(
      build([
        section,
        buildItem({ id: 'people', parentId: 'section', position: 4 }),
      ]),
    ).toMatchObject([{ parentId: 'section', position: 5 }]);
  });

  it('should add Webhooks to the workspace section when Automations is a page', () => {
    expect(
      build([
        section,
        {
          ...folder,
          type: NavigationMenuItemType.NATIVE_PAGE,
          nativePageKey: 'workflows',
        },
      ]),
    ).toMatchObject([{ parentId: 'section', position: 7 }]);
  });

  it('should change nothing when the workspace already has Webhooks', () => {
    expect(
      build([
        section,
        folder,
        buildItem({ id: 'pinned-webhooks', nativePageKey: 'webhooks' }),
      ]),
    ).toEqual([]);
  });

  it('should ignore personal items', () => {
    expect(
      build([
        section,
        folder,
        buildItem({
          id: 'favorite-webhooks',
          nativePageKey: 'webhooks',
          userWorkspaceId: 'member',
        }),
      ]),
    ).toHaveLength(1);
  });
});
